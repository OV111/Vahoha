import { hasLiveDefense } from "../../../capstone/index.js";
import { hasLiveExam } from "../../../exams/index.js";
import { hasLiveVoiceExam } from "../../../voice-exam/index.js";

// While one of these is live the mentor is off, or it could be asked the answers.
const PAUSES = [
  {
    isLive: hasLiveDefense,
    code: "defense_in_progress",
    message: "Your mentor is paused while a capstone defense question is on the clock. It will be back as soon as you answer.",
  },
  {
    isLive: hasLiveExam,
    code: "exam_in_progress",
    message: "Your mentor is paused while a layer test is in progress. It will be back as soon as the test ends.",
  },
  {
    isLive: hasLiveVoiceExam,
    code: "voice_exam_in_progress",
    message: "Your mentor is paused while a voice exam is in progress. It will be back as soon as you finish or leave the exam.",
  },
];

/** Why the mentor is paused for this learner right now ({ code, message }), or null. */
export const findMentorPause = async (db, userId) => {
  const live = await Promise.all(PAUSES.map((pause) => pause.isLive(db, userId)));
  const pause = PAUSES[live.indexOf(true)];
  return pause ? { message: pause.message, code: pause.code } : null;
};
