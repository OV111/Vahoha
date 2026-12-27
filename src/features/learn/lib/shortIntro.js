const MAX = 140;

/**
 * A layer description cut to an intro: no bracketed asides, and only as many
 * whole sentences as fit. The first always stays, so it never ends mid-thought.
 */
export const shortIntro = (text = "") => {
  const [first = "", ...rest] = text.replace(/\s*\([^)]*\)/g, "").split(/(?<=[.!?])\s+(?=[A-Z])/);
  let intro = first;
  for (const sentence of rest) {
    if (intro.length + sentence.length >= MAX) break;
    intro += ` ${sentence}`;
  }
  return intro;
};
