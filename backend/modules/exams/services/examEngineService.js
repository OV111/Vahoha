import process from "process";
import { ObjectId } from "mongodb";
import { saveExamResult } from "../../../services/progress/examHistoryService.js";
import { addWeakSpot, resolveWeakSpot } from "../../../services/mastery/weakSpotService.js";
import { getUserProgress, markLayerDone } from "../../../services/progress/userProgressService.js";
import { doneLayerIds } from "../../../services/progress/layerProgress.js";
import { prerequisiteIds, missingPrerequisites } from "../../../services/progress/layerUnlock.js";
import { getRubric, listRubricsForLayer } from "../../../services/mastery/rubricService.js";
import {
  evaluateTeachBack,
  evaluateViaAiService,
  fallbackFollowUp,
  generateFollowUp,
} from "./teachBackEvaluatorService.js";
import { aiServiceServes } from "../../../services/ai/aiServiceClient.js";
import { toTopicSlug } from "../../../utils/topicKey.js";
import { EXAM_RULES } from "#shared/exam.js";
import { recomputeMastery } from "../../../services/mastery/learnerMasteryService.js";
import { trackEvent } from "../../../services/activity/eventService.js";
import { awardXp, examXp } from "../../../services/progress/xpService.js";

/**
 * Refresh the Adaptive Engine's view of this learner after new evidence lands.
 *
 * Deliberately swallows its own errors: mastery is derived data that the next
 * write will recompute anyway, so a hiccup here must never fail the submission
 * the learner just made. Awaited rather than fired-and-forgotten so the response
 * cannot race the recompute — a learner who submits an exam and is immediately
 * shown their next step must not see the pre-submission answer.
 */
const refreshMastery = async (db, userId) => {
  try {
    await recomputeMastery(db, userId);
  } catch (err) {
    console.error("mastery recompute failed (derived data, will self-heal):", err);
  }
};

const QUESTION_MS = EXAM_RULES.secondsPerQuestion * 1000;
// Network latency must not turn an answer given on the last second into a skip.
const ANSWER_GRACE_MS = 5 * 1000;
const MAX_TAB_LEAVES = EXAM_RULES.maxTabLeaves;
const QUESTIONS_PER_EXAM = EXAM_RULES.questionsPerExam; // served per attempt, sampled from a bank of QUESTIONS_PER_LAYER (examSeeder.js)
const MAX_ATTEMPTS_PER_DAY = EXAM_RULES.maxAttemptsPerDay;
const COOLDOWN_AFTER_FAIL_MINS = EXAM_RULES.cooldownAfterFailMins;
const COOLDOWN_ENABLED = true;
const PASS_THRESHOLD = EXAM_RULES.passThreshold;

// ── Question bank ─────────────────────────────────────────────

// A bank only changes when someone imports or edits it, yet every exam start
// reads it, so keep recently used banks in memory. Callers never mutate a bank
// (pickQuestions filters it, shuffleChoices copies each question), so the same
// object can be shared. Other processes, such as the importer, are covered by
// the TTL. Disabled under test so tests that write banks directly see them.
const BANK_CACHE_TTL_MS = process.env.NODE_ENV === "test" ? 0 : 10 * 60 * 1000;
const bankCache = new Map();
const bankKey = (path, layer) => `${path}|${layer}`;
export const clearQuestionBankCache = () => bankCache.clear();

// Banks are looked up by { path, layer } on every exam start; without an index
// that is a collection scan. Created once per db handle; a failure (for example
// duplicate documents) must not stop exams from being served.
const bankIndexReady = new WeakMap();
const ensureBankIndex = (db) => {
  if (!bankIndexReady.has(db)) {
    bankIndexReady.set(
      db,
      db
        .collection("exam_question_banks")
        .createIndex({ path: 1, layer: 1 }, { unique: true })
        .catch((err) => console.error("exam_question_banks index not created:", err.message)),
    );
  }
  return bankIndexReady.get(db);
};

export const getQuestionBank = async (db, path, layer) => {
  const key = bankKey(path, layer);
  const hit = bankCache.get(key);
  if (hit && hit.expires > Date.now()) return hit.bank;

  await ensureBankIndex(db);
  const bank = await db.collection("exam_question_banks").findOne({ path, layer });
  if (bank && BANK_CACHE_TTL_MS > 0) bankCache.set(key, { bank, expires: Date.now() + BANK_CACHE_TTL_MS });
  return bank;
};

export const upsertQuestionBank = async (db, path, layer, questions) => {
  bankCache.delete(bankKey(path, layer));
  const collection = db.collection("exam_question_banks");
  return collection.findOneAndUpdate(
    { path, layer },
    { $set: { path, layer, questions, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
    { upsert: true, returnDocument: "after" },
  );
};

// ── Attempt limits ────────────────────────────────────────────

const checkAttemptLimits = async (db, userId, path, layer) => {
  const collection = db.collection("exam_attempts");

  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);

  const todayAttempts = await collection.countDocuments({
    userId: new ObjectId(userId),
    path,
    layer,
    startedAt: { $gte: dayStart },
    submitted: true,
  });

  if (todayAttempts >= MAX_ATTEMPTS_PER_DAY) {
    return { allowed: false, reason: `Daily limit reached (${MAX_ATTEMPTS_PER_DAY} attempts per day). Try again tomorrow.` };
  }

  if (!COOLDOWN_ENABLED) return { allowed: true };

  const cooldownCutoff = new Date(Date.now() - COOLDOWN_AFTER_FAIL_MINS * 60 * 1000);
  const recentFail = await collection.findOne(
    {
      userId: new ObjectId(userId),
      path,
      layer,
      submitted: true,
      passed: false,
      submittedAt: { $gte: cooldownCutoff },
    },
    { sort: { submittedAt: -1 } },
  );

  if (recentFail) {
    const retryAt = new Date(recentFail.submittedAt.getTime() + COOLDOWN_AFTER_FAIL_MINS * 60 * 1000);
    const minsLeft = Math.ceil((retryAt - Date.now()) / 60000);
    return { allowed: false, reason: `Cooldown active. Retry in ${minsLeft} minute${minsLeft !== 1 ? "s" : ""}.` };
  }

  return { allowed: true };
};

// ── Generate attempt ──────────────────────────────────────────

// Fisher–Yates. `sort(() => Math.random() - 0.5)` is not uniform: the comparator
// is inconsistent, so engines produce biased orderings.
export const shuffle = (items) => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

export const shuffleChoices = (question) => {
  const order = shuffle(question.choices.map((_, i) => i));
  return {
    ...question,
    choices: order.map((i) => question.choices[i]),
    answerIdx: order.indexOf(question.answerIdx),
  };
};

// Unseen questions first, then fill from seen ones if the bank runs short.
// Pure (no db) so it can be unit-tested like shuffle. Each group is shuffled
// on its own so "unseen first" never turns into "always the same unseen ones".
export const pickQuestions = (bankQuestions, seenIds, n) => {
  const unseen = bankQuestions.filter((q) => !seenIds.has(q.id));
  const seen = bankQuestions.filter((q) => seenIds.has(q.id));
  return [...shuffle(unseen), ...shuffle(seen)].slice(0, n);
};

// Every question this user was ever served for this layer — abandoned and
// timed-out attempts included, since they saw those questions too.
const getSeenQuestionIds = async (db, userId, path, layer) => {
  const attempts = await db
    .collection("exam_attempts")
    .find({ userId: new ObjectId(userId), path, layer }, { projection: { "questions.id": 1 } })
    .toArray();
  return new Set(attempts.flatMap((a) => (a.questions ?? []).map((q) => q.id)));
};

// The roadmap page greys out locked layers, but the page is only a view: without
// this check anyone can call the exam API for Layer 5 first. Fails OPEN when the
// layer is not in roadmap_layers (track not seeded yet), so it can only block a
// layer the roadmap actually knows about.
const assertLayerUnlocked = async (db, userId, layer) => {
  const layers = db.collection("roadmap_layers");
  const layerDoc = await layers.findOne({ layerId: layer });
  if (!layerDoc) return;

  const previousLayerDoc =
    Array.isArray(layerDoc.requires) || !(layerDoc.order > 1)
      ? null
      : await layers.findOne({ trackId: layerDoc.trackId, order: layerDoc.order - 1 });

  const requiredIds = prerequisiteIds(layerDoc, previousLayerDoc);
  if (requiredIds.length === 0) return;

  const progress = await getUserProgress(db, userId);
  const missing = missingPrerequisites(requiredIds, doneLayerIds(progress));
  if (missing.length === 0) return;

  const titles = await layers
    .find({ layerId: { $in: missing } }, { projection: { title: 1, _id: 0 } })
    .toArray();
  const err = new Error(
    `This layer is locked. Pass ${titles.map((t) => `"${t.title}"`).join(", ") || missing.join(", ")} first.`,
  );
  err.status = 403;
  throw err;
};

export const generateAttempt = async (db, userId, path, layer) => {
  await assertLayerUnlocked(db, userId, layer);

  const limits = await checkAttemptLimits(db, userId, path, layer);
  if (!limits.allowed) {
    const err = new Error(limits.reason);
    err.status = 429;
    throw err;
  }

  const bank = await getQuestionBank(db, path, layer);
  if (!bank || !bank.questions?.length) {
    const err = new Error("No question bank found for this layer. Please check back soon.");
    err.status = 404;
    throw err;
  }

  // Sample questions (unseen first, so retries can't be passed by memorising),
  // then shuffle each one's choices so the correct answer's position is
  // uniform no matter how the bank was authored (LLM-generated banks skew
  // heavily toward "A"). answerIdx is remapped to the new order; the attempt
  // stores this shuffled copy, so grading stays consistent.
  const seenIds = await getSeenQuestionIds(db, userId, path, layer);
  const selected = pickQuestions(bank.questions, seenIds, QUESTIONS_PER_EXAM).map(shuffleChoices);

  const now = new Date();
  const attempt = {
    userId: new ObjectId(userId),
    path,
    layer,
    questions: selected, // stored WITH answerIdx server-side
    // Questions are served one at a time: only questions[currentIndex] has
    // been shown, and `askedAt` is when its clock started.
    currentIndex: 0,
    askedAt: now,
    given: [],
    tabLeaves: 0,
    startedAt: now,
    submitted: false,
    submittedAt: null,
    passed: null,
  };

  const collection = db.collection("exam_attempts");
  const result = await collection.insertOne(attempt);
  const attemptId = result.insertedId.toString();
  await trackEvent(db, userId, "exam_started", { path, layer, attemptId });

  return {
    attemptId,
    passThreshold: PASS_THRESHOLD,
    total: selected.length,
    secondsPerQuestion: EXAM_RULES.secondsPerQuestion,
    question: toClientQuestion(selected[0]),
  };
};

// ── Answer one question ───────────────────────────────────────

const toClientQuestion = ({ answerIdx: _A, reviewed: _R, ...rest }) => rest;

const fail = (status, message) => {
  const err = new Error(message);
  err.status = status;
  throw err;
};

const attemptFilter = (userId, attemptId) => {
  if (!ObjectId.isValid(attemptId)) fail(404, "Attempt not found.");
  return { _id: new ObjectId(attemptId), userId: new ObjectId(userId) };
};

/**
 * Is an exam question on the clock RIGHT NOW? The mentor is paused while one
 * is, otherwise it could be asked the answer. Only the open question's own
 * timer counts, so an abandoned attempt blocks the mentor for under a minute.
 */
export const hasLiveExam = async (db, userId, now = new Date()) =>
  Boolean(
    await db.collection("exam_attempts").findOne(
      {
        userId: new ObjectId(userId),
        submitted: false,
        askedAt: { $gte: new Date(now.getTime() - QUESTION_MS - ANSWER_GRACE_MS) },
      },
      { projection: { _id: 1 } },
    ),
  );

/**
 * Answer the open question and get the next one, or the result after the last.
 * A late or invalid choice is stored as a skip (null). The filter on
 * `currentIndex` makes a double-click answer one question, not two.
 */
export const answerQuestion = async (db, userId, attemptId, questionId, choice) => {
  const collection = db.collection("exam_attempts");
  const filter = attemptFilter(userId, attemptId);

  const attempt = await collection.findOne(filter);
  if (!attempt) fail(404, "Attempt not found.");
  if (attempt.submitted) fail(409, "This attempt has already ended.");

  const i = attempt.currentIndex;
  const q = attempt.questions[i];
  if (!q || q.id !== questionId) fail(409, "That question is no longer open.");

  const now = new Date();
  const onTime = now.getTime() - attempt.askedAt.getTime() <= QUESTION_MS + ANSWER_GRACE_MS;
  const valid = Number.isInteger(choice) && choice >= 0 && choice < q.choices.length;

  const updated = await collection.findOneAndUpdate(
    { ...filter, submitted: false, currentIndex: i },
    { $set: { [`given.${i}`]: onTime && valid ? choice : null, currentIndex: i + 1, askedAt: now } },
    { returnDocument: "after" },
  );
  if (!updated) fail(409, "That question is no longer open.");

  const next = updated.questions[i + 1];
  if (next) return { done: false, number: i + 2, question: toClientQuestion(next) };
  return { done: true, result: await finishAttempt(db, userId, updated) };
};

/**
 * The learner left the exam tab. Earlier leaves only warn; the one that
 * reaches the limit ends the attempt as a fail, so the cooldown and the daily
 * limit apply. Nothing is written to exam history, weak spots or mastery:
 * a voided attempt measured nothing.
 *
 * Client-reported, so a modified client can stay silent. It stops the easy
 * path (switch to another tab and ask an AI), not a second device.
 */
export const recordTabLeave = async (db, userId, attemptId) => {
  const collection = db.collection("exam_attempts");
  const filter = { ...attemptFilter(userId, attemptId), submitted: false };

  const attempt = await collection.findOneAndUpdate(filter, { $inc: { tabLeaves: 1 } }, { returnDocument: "after" });
  if (!attempt) fail(409, "This attempt has already ended.");

  const leaves = attempt.tabLeaves;
  if (leaves < MAX_TAB_LEAVES) return { voided: false, leaves, maxLeaves: MAX_TAB_LEAVES };

  await collection.updateOne(filter, {
    $set: { submitted: true, submittedAt: new Date(), score: 0, passed: false, voided: true },
  });
  await trackEvent(db, userId, "exam_voided", { path: attempt.path, layer: attempt.layer, attemptId });
  return { voided: true, leaves, maxLeaves: MAX_TAB_LEAVES };
};

// ── Grade a finished attempt ──────────────────────────────────

const finishAttempt = async (db, userId, attempt) => {
  const collection = db.collection("exam_attempts");
  const attemptId = attempt._id.toString();

  // grade server-side
  const results = attempt.questions.map((q, i) => {
    const given = attempt.given?.[i] ?? null;
    const correct = given === q.answerIdx;
    return {
      id: q.id,
      topic: q.topic,
      stem: q.stem,
      correct,
      yourAnswer: given != null ? q.choices[given] : "skipped",
      correctAnswer: q.choices[q.answerIdx],
    };
  });

  const correctCount = results.filter((r) => r.correct).length;
  const score = Math.round((correctCount / attempt.questions.length) * 100);
  const passed = score >= PASS_THRESHOLD;
  const missedTopics = results.filter((r) => !r.correct).map((r) => r.topic);
  const timeTakenSecs = Math.round((Date.now() - attempt.startedAt.getTime()) / 1000);

  // Claim the attempt: a tab leave that voided it in the meantime wins, and
  // the result is never saved twice.
  const claimed = await collection.updateOne(
    { _id: attempt._id, submitted: false },
    { $set: { submitted: true, submittedAt: new Date(), score, passed } },
  );
  if (claimed.modifiedCount === 0) fail(409, "This attempt has already ended.");

  // save to exam history
  await saveExamResult(db, userId, {
    path: attempt.path,
    layer: attempt.layer,
    score,
    passed,
    totalQuestions: attempt.questions.length,
    correctAnswers: correctCount,
    missedTopics,
    timeTakenSecs,
  });

  // save weak spots for missed topics — dedupe first: addWeakSpot's own
  // existing-doc check is a separate findOne + insert/update, not atomic, so
  // firing it twice for the same topic in one Promise.all (e.g. two missed
  // questions sharing a topic) is a real race — both calls see "no existing
  // doc" and both insert, leaving duplicate weakSpots rows for one topic.
  const uniqueMissedTopics = [...new Set(missedTopics)];
  if (uniqueMissedTopics.length > 0) {
    await Promise.all(
      uniqueMissedTopics.map((topic) =>
        addWeakSpot(db, userId, { topic, path: attempt.path, layer: attempt.layer, source: "exam" }),
      ),
    );
  }

  // unlock next layer if passed
  let xpEarned = 0;
  if (passed) {
    await markLayerDone(db, userId, attempt.layer);
    // First pass of this layer only (retries award nothing). Derived reward:
    // never fail the learner's result over it.
    try {
      // saveExamResult already wrote THIS pass, so more than one passed row means
      // the layer was passed before (possibly before XP existed): no XP for a retake.
      const passedBefore =
        (await db.collection("examHistory").countDocuments({
          userId: new ObjectId(userId),
          path: attempt.path,
          layer: attempt.layer,
          passed: true,
        })) > 1;
      const award = passedBefore
        ? { amount: 0 }
        : await awardXp(db, userId, {
            kind: "exam",
            sourceId: `${attempt.path}:${attempt.layer}`,
            amount: examXp(score),
            meta: { path: attempt.path, layer: attempt.layer, score },
          });
      xpEarned = award.amount;
    } catch (err) {
      console.error("test XP award failed (result already saved):", err);
    }
  }

  // Must run after saveExamResult and addWeakSpot — it reads what they wrote.
  await refreshMastery(db, userId);

  await trackEvent(db, userId, "exam_submitted", {
    path: attempt.path,
    layer: attempt.layer,
    attemptId,
    score,
    passed,
  });

  // One query for the whole layer rather than a getRubric() per missed topic —
  // rubric coverage is still thin (hand-authored, see teachBackRubricSeeder.js),
  // so the client needs to know which "Teach it back" buttons will actually
  // work instead of showing one for every miss and failing silently on submit.
  const layerRubrics = await listRubricsForLayer(db, attempt.path, attempt.layer);
  const rubricTopics = new Set(layerRubrics.map((r) => r.topic));
  const missedResults = results
    .filter((r) => !r.correct)
    .map((r) => ({ ...r, hasRubric: rubricTopics.has(r.topic) }));

  return { score, passed, correctCount, total: attempt.questions.length, missedResults, xpEarned };
};

// ── Teach-Back (rubric-based, free-form explanation) ────────────

const TEACH_BACK_PASS_RATIO = 0.7;

export const submitTeachBack = async (db, userId, { path, layer, topic, answerText }) => {
  const rubric = await getRubric(db, path, layer, topic);
  if (!rubric) {
    const err = new Error("No rubric found for this topic.");
    err.status = 404;
    throw err;
  }

  const viaAi = aiServiceServes("teach-back");
  const { criteria, misconceptionsDetected, suggestedFollowUp } = viaAi
    ? await evaluateViaAiService(userId, rubric, answerText)
    : await evaluateTeachBack(rubric, answerText);

  const totalScore = criteria.reduce((sum, c) => sum + c.score, 0);
  const maxScore = criteria.reduce((sum, c) => sum + c.maxScore, 0);
  const score = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;
  const passed = maxScore > 0 && totalScore / maxScore >= TEACH_BACK_PASS_RATIO;
  const weakCriteria = criteria.filter((c) => c.score / c.maxScore < TEACH_BACK_PASS_RATIO);

  // Ask about the single weakest criterion only — a follow-up shouldn't
  // re-probe everything, just the one gap that most needs testing.
  let followUp = null;
  if (weakCriteria.length > 0) {
    const weakest = [...weakCriteria].sort((a, b) => a.score / a.maxScore - b.score / b.maxScore)[0];
    if (viaAi) {
      // The service already asked; its question is kept only if it probes a criterion that really is weak.
      const suggested = weakCriteria.some((c) => c.id === suggestedFollowUp?.criterionId) ? suggestedFollowUp : null;
      followUp = suggested ?? { criterionId: weakest.id, question: fallbackFollowUp(weakest.label) };
    } else {
      const question = await generateFollowUp(rubric, weakest, misconceptionsDetected, answerText);
      followUp = { criterionId: weakest.id, question };
    }
  }

  const session = {
    userId: new ObjectId(userId),
    path,
    layer,
    topic,
    // Canonical key — this is the field LearnerContext joins on to pair a
    // teach-back score with the exam score for the same topic, which is the
    // whole basis of the "passed the exam but can't explain it" signal.
    topicSlug: toTopicSlug(topic),
    rubricVersion: rubric.version,
    answerText,
    criteria,
    misconceptionsDetected,
    score,
    passed,
    pendingFollowUp: followUp,
    startedAt: new Date(),
  };
  const result = await db.collection("teach_back_sessions").insertOne(session);

  await saveExamResult(db, userId, {
    path,
    layer,
    score,
    passed,
    totalQuestions: criteria.length,
    correctAnswers: criteria.filter((c) => c.score === c.maxScore).length,
    missedTopics: weakCriteria.length > 0 ? [topic] : [],
    timeTakenSecs: null,
  });

  if (weakCriteria.length > 0) {
    await addWeakSpot(db, userId, { topic, path, layer, source: "teach_back" });
  } else if (passed) {
    await resolveWeakSpot(db, userId, topic);
  }

  // Teach-back is the strongest signal the engine has, so this is the recompute
  // that matters most — it is what flips a topic the learner "passed" to shaky.
  await refreshMastery(db, userId);

  return { sessionId: result.insertedId, score, passed, criteria, misconceptionsDetected, followUp };
};

// ── Teach-Back follow-up (re-scores one criterion only) ─────────

export const submitTeachBackFollowUp = async (db, userId, { sessionId, answerText }) => {
  const sessions = db.collection("teach_back_sessions");
  const session = await sessions.findOne({ _id: new ObjectId(sessionId), userId: new ObjectId(userId) });

  if (!session) {
    const err = new Error("Teach-back session not found.");
    err.status = 404;
    throw err;
  }
  if (!session.pendingFollowUp) {
    const err = new Error("No follow-up question pending for this session.");
    err.status = 409;
    throw err;
  }

  const rubric = await getRubric(db, session.path, session.layer, session.topic);
  if (!rubric) {
    const err = new Error("No rubric found for this topic.");
    err.status = 404;
    throw err;
  }

  const criterionId = session.pendingFollowUp.criterionId;
  const criterionDef = rubric.criteria.find((c) => c.id === criterionId);

  // Score only the targeted criterion — build a single-criterion rubric so
  // the evaluator can't drift into re-grading everything else.
  const miniRubric = { ...rubric, criteria: [criterionDef] };
  const { criteria: rescored, misconceptionsDetected: followUpMisconceptions } = aiServiceServes("teach-back")
    ? await evaluateViaAiService(userId, rubric, answerText, criterionId)
    : await evaluateTeachBack(miniRubric, answerText);
  const updatedCriterion = rescored.find((c) => c.id === criterionId);

  const mergedCriteria = session.criteria.map((c) => (c.id === criterionId ? updatedCriterion ?? c : c));
  const mergedMisconceptions = Array.from(
    new Set([...session.misconceptionsDetected, ...followUpMisconceptions]),
  );

  const totalScore = mergedCriteria.reduce((sum, c) => sum + c.score, 0);
  const maxScore = mergedCriteria.reduce((sum, c) => sum + c.maxScore, 0);
  const score = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;
  const passed = maxScore > 0 && totalScore / maxScore >= TEACH_BACK_PASS_RATIO;
  const stillWeak = mergedCriteria.filter((c) => c.score / c.maxScore < TEACH_BACK_PASS_RATIO);

  await sessions.updateOne(
    { _id: session._id },
    {
      $set: {
        criteria: mergedCriteria,
        misconceptionsDetected: mergedMisconceptions,
        score,
        passed,
        pendingFollowUp: null,
        followUpAnswerText: answerText,
      },
    },
  );

  await saveExamResult(db, userId, {
    path: session.path,
    layer: session.layer,
    score,
    passed,
    totalQuestions: mergedCriteria.length,
    correctAnswers: mergedCriteria.filter((c) => c.score === c.maxScore).length,
    missedTopics: stillWeak.length > 0 ? [session.topic] : [],
    timeTakenSecs: null,
  });

  if (stillWeak.length === 0 && passed) {
    await resolveWeakSpot(db, userId, session.topic);
  }

  // A follow-up re-scores the session in place, so mastery has to be refreshed
  // here too — otherwise a learner who cleared the gap on the second attempt
  // stays marked shaky until some unrelated exam triggers a recompute.
  await refreshMastery(db, userId);

  return { sessionId: session._id, score, passed, criteria: mergedCriteria, misconceptionsDetected: mergedMisconceptions };
};
