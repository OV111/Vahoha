const TITLE_WAIT_MS = 1500;

/** Only a new chat gets a title, and never over a name the learner chose. */
export const needsTitle = (session) => !session.messages?.length && !session.titleLocked;

/** The title, or null if it is slow: the learner can't send the next message until the stream ends. */
export const titleInTime = (titlePromise) =>
  Promise.race([titlePromise, new Promise((resolve) => setTimeout(() => resolve(null), TITLE_WAIT_MS))]);
