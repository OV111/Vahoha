import { ObjectId } from "mongodb";
import { PRINCIPLES } from "../../judgment/index.js";
import { CASES, CASE_PRINCIPLES } from "../content/cases/index.js";
import { OKAY, STRONG, WEAK } from "../content/cases/constants.js";
import { applyChoice, bindRoles, currentEvent, fill, highlightFor, optionsFor, shuffle } from "../lib/caseEngine.js";
import { resolveLens } from "../lib/understandingPrompt.js";
import { upcastGraph } from "../lib/graphVersions.js";
import { fail } from "../../../utils/httpErrors.js";
import { CASE_RUNS, MAPS } from "./systemMapData.js";

const ALL_PRINCIPLES = { ...PRINCIPLES, ...CASE_PRINCIPLES };
const QUALITY_LABEL = { [STRONG]: "strong", [OKAY]: "okay", [WEAK]: "weak" };

const caseById = (id) => CASES.find((c) => c.id === id);

async function loadGraph(db, mapId, userId) {
  const map = await db.collection(MAPS).findOne({ _id: new ObjectId(mapId), userId }, { projection: { graph: 1 } });
  if (!map) fail(404, "Map not found");
  const graph = upcastGraph(map.graph);
  return { mapId: map._id, graph: { ...graph, lens: resolveLens(graph.lens) } };
}

function stepView(caseDef, run) {
  const event = currentEvent(caseDef, run);
  return {
    title: fill(event.title, run.binding),
    body: fill(event.body, run.binding),
    highlight: highlightFor(event, run.binding),
    options: shuffle(optionsFor(event, run.binding)).map((o) => ({ id: o.id, label: fill(o.label, run.binding) })),
  };
}

function debrief(caseDef, run) {
  const steps = run.decisions.map((d, i) => {
    const event = caseDef.steps[i].events.find((e) => e.id === d.eventId);
    const option = event.options.find((o) => o.id === d.optionId);
    const best = optionsFor(event, run.binding).filter((o) => o.quality === STRONG).map((o) => fill(o.label, run.binding));
    const principle = ALL_PRINCIPLES[option.principle];
    return {
      title: fill(event.title, run.binding),
      chose: fill(option.label, run.binding),
      quality: QUALITY_LABEL[option.quality],
      senior: fill(option.senior, run.binding),
      best: option.quality === STRONG ? [] : best,
      principle: { title: principle.title, text: principle.text },
    };
  });
  const strong = run.decisions.filter((d) => d.quality === STRONG).length;
  return { strong, total: run.decisions.length, steps };
}

function runView(caseDef, run) {
  const finished = run.step >= caseDef.steps.length;
  const last = run.decisions.at(-1);
  return {
    runId: run._id.toString(),
    caseId: caseDef.id,
    title: caseDef.title,
    step: Math.min(run.step + 1, caseDef.steps.length),
    steps: caseDef.steps.length,
    outcome: last ? fill(last.outcome, run.binding) : null,
    current: finished ? null : stepView(caseDef, run),
    debrief: finished ? debrief(caseDef, run) : null,
  };
}

/** The cases this map's parts can play, with whether the learner has finished each one on it. */
export async function listCasesService(db, mapId, userId) {
  const { mapId: _id, graph } = await loadGraph(db, mapId, userId);
  const finished = await db.collection(CASE_RUNS).distinct("caseId", { mapId: _id, userId, finishedAt: { $ne: null } });
  const cases = CASES.filter((c) => bindRoles(c, graph)).map((c) => ({ id: c.id, title: c.title, done: finished.includes(c.id) }));
  return { cases };
}

/** Starts the named case, or one the learner hasn't finished on this map yet. */
export async function startCaseService(db, mapId, userId, caseId) {
  const { mapId: _id, graph } = await loadGraph(db, mapId, userId);
  const playable = CASES.map((c) => ({ caseDef: c, binding: bindRoles(c, graph) })).filter((p) => p.binding);
  if (playable.length === 0) fail(422, "Add a few more parts and wires first. Cases need parts like a server and a database, connected.");

  let pick = playable.find((p) => p.caseDef.id === caseId);
  if (caseId && !pick) fail(422, "This case doesn't fit your map's parts.");
  if (!pick) {
    const finished = await db.collection(CASE_RUNS).distinct("caseId", { mapId: _id, userId, finishedAt: { $ne: null } });
    const fresh = playable.filter((p) => !finished.includes(p.caseDef.id));
    pick = shuffle(fresh.length ? fresh : playable)[0];
  }

  const run = { mapId: _id, userId, caseId: pick.caseDef.id, binding: pick.binding, step: 0, flags: [], decisions: [], createdAt: new Date(), finishedAt: null };
  const { insertedId } = await db.collection(CASE_RUNS).insertOne(run);
  return runView(pick.caseDef, { ...run, _id: insertedId });
}

/** Records one choice and moves the case to its next step. */
export async function chooseService(db, runId, userId, optionId) {
  const runs = db.collection(CASE_RUNS);
  const run = await runs.findOne({ _id: new ObjectId(runId), userId });
  if (!run) fail(404, "Case not found");
  const caseDef = caseById(run.caseId);
  if (!caseDef) fail(410, "This case is no longer available. Start a new one.");
  if (run.finishedAt) fail(409, "This case is already finished.");

  const event = currentEvent(caseDef, run);
  const option = optionsFor(event, run.binding).find((o) => o.id === optionId);
  if (!option) fail(400, "That choice isn't part of this step.");

  const next = applyChoice(run, option);
  const decision = { eventId: event.id, optionId: option.id, quality: option.quality, outcome: option.outcome };
  const finishedAt = next.step >= caseDef.steps.length ? new Date() : null;
  const updated = await runs.findOneAndUpdate(
    { _id: run._id, step: run.step },
    { $set: { step: next.step, flags: next.flags, finishedAt }, $push: { decisions: decision } },
    { returnDocument: "after" },
  );
  if (!updated) fail(409, "This step was already answered. Reload the case.");
  return runView(caseDef, updated);
}
