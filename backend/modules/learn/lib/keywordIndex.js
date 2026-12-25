/**
 * A small in-memory keyword index (BM25). Pure: no database, no topics.
 *
 * Enough for a library of a few thousand short sections, where it answers in
 * milliseconds. It matches words, not meaning.
 */

const TERM_SATURATION = 1.2;
const LENGTH_WEIGHT = 0.75;

const STOP_WORDS = new Set(
  "a an and are as at be between by can did do does for from how i if in is it its me my of on or that the to use was what when with work you".split(" "),
);

// Crude on purpose: the same rule runs on both sides, so "closures" meets "closure".
const stem = (word) => (word.length > 4 ? word.replace(/(ing|ed|es|s)$/, "").replace(/e$/, "") : word);

/** "Promise.all fails" -> ["promise.all", "promis", "all", "fail"] */
export const tokenize = (text) => {
  const words = text.toLowerCase().match(/[\p{L}\p{N}_.#]+/gu) ?? [];
  return words
    .map((word) => word.replace(/^\.+|\.+$/g, ""))
    .flatMap((word) => (word.includes(".") ? [word, ...word.split(".")] : [word]))
    .filter((word) => word && !STOP_WORDS.has(word))
    .map(stem);
};

export const createKeywordIndex = () => {
  const postings = new Map(); // term -> [entry number, count, entry number, count, ...]
  const lengths = [];
  let totalLength = 0;

  return {
    /** Entries are numbered from 0 in the order they are added. */
    add(text) {
      const entry = lengths.length;
      const counts = new Map();
      const terms = tokenize(text);
      for (const term of terms) counts.set(term, (counts.get(term) ?? 0) + 1);
      for (const [term, count] of counts) {
        const list = postings.get(term);
        if (list) list.push(entry, count);
        else postings.set(term, [entry, count]);
      }
      lengths.push(terms.length);
      totalLength += terms.length;
    },

    /**
     * Best first. `coverage` (0 to 1) is how much of the query the entry matched, with
     * rare words counting more: scores of two queries can't be compared, coverage can.
     * @param {string} query
     * @param {(entry: number) => boolean} [allowed]
     * @returns {{ entry: number, score: number, coverage: number }[]}
     */
    search(query, allowed = () => true) {
      const averageLength = totalLength / lengths.length || 1;
      const found = new Map();
      let queryWeight = 0;

      // Only in the query: code uses these in every lesson, so indexing them would drown the one about them.
      for (const term of new Set(tokenize(query.replace(/===?/g, " equality ")))) {
        const list = postings.get(term) ?? [];
        const entriesWithTerm = list.length / 2;
        const rarity = Math.log(1 + (lengths.length - entriesWithTerm + 0.5) / (entriesWithTerm + 0.5));
        queryWeight += rarity;

        for (let i = 0; i < list.length; i += 2) {
          const entry = list[i];
          if (!allowed(entry)) continue;
          const count = list[i + 1];
          const lengthFactor = 1 - LENGTH_WEIGHT + (LENGTH_WEIGHT * lengths[entry]) / averageLength;
          const hit = found.get(entry) ?? { entry, score: 0, matched: 0 };
          hit.score += (rarity * count * (TERM_SATURATION + 1)) / (count + TERM_SATURATION * lengthFactor);
          hit.matched += rarity;
          found.set(entry, hit);
        }
      }

      return [...found.values()]
        .map(({ entry, score, matched }) => ({ entry, score, coverage: matched / queryWeight }))
        .sort((a, b) => b.score - a.score);
    },
  };
};
