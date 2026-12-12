export const CASE_PRINCIPLES = Object.freeze({
  "observe-first": {
    title: "Look before you act",
    text: "Find which part is actually failing, using alerts, logs and numbers, before you change anything. Fixing the symptom wastes the minutes that matter.",
  },
  "test-recovery": {
    title: "Untested recovery is a hope",
    text: "A backup you've never restored, a failover you've never run and a rollback you've never tried are guesses. Practise them while nothing is on fire.",
  },
  "least-privilege": {
    title: "Least privilege",
    text: "Give each part and each person only the access it needs. Then one leak or one mistake stays small.",
  },
  "safe-to-repeat": {
    title: "Safe to run twice",
    text: "Retries, reruns and duplicate messages will happen. Design every job and payment so running it twice has the same effect as running it once.",
  },
  "measure-honestly": {
    title: "Distrust a great number",
    text: "A score that looks too good usually measures the wrong thing. Check how it was measured before you believe it or ship it.",
  },
});
