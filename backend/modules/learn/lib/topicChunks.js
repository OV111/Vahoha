/**
 * Splits a learn topic into searchable chunks, one per section. Pure.
 *
 * Answers never leave through a chunk: a question's prompt helps to find the
 * section, but no part of a question is in the readable text, and its options,
 * answer and explanation are not indexed either.
 */

const code = (source, lang) => `\`\`\`${lang ?? ""}\n${source}\n\`\`\``;

const RENDER = {
  text: (b) => b.body,
  code: (b, lang) => [code(b.source, b.lang ?? lang), b.output && `Prints:\n${b.output.join("\n")}`, b.caption],
  realCase: (b, lang) => [
    `Real case: ${b.title}`,
    b.situation,
    `Problem: ${b.problem}`,
    `Cause: ${b.cause}`,
    `Fix: ${b.fix}`,
    b.code && code(b.code, lang),
  ],
  compare: (b, lang) => [`Wrong:\n${code(b.wrong, lang)}`, `Right:\n${code(b.right, lang)}`, b.why],
  terminal: (b) => [b.title, b.steps.join("\n"), b.command && code(b.command), `Expect: ${b.expect}`],
};

const readable = (section, lang) =>
  section.blocks
    .flatMap((block) => RENDER[block.type]?.(block, lang) ?? [])
    .filter(Boolean)
    .join("\n\n");

const TITLE_WEIGHT = 3;

const searchable = (topic, section, text) =>
  [
    // The id names the subject when the title doesn't: "JOINs" is sql-joins.
    `${topic.topicId.replaceAll("-", " ")} ${topic.title} ${section.title} `.repeat(TITLE_WEIGHT),
    topic.shortAnswer,
    topic.mystery,
    ...topic.ideas.map((idea) => idea.text),
    ...topic.misconceptions.map((m) => m.belief),
    section.simpler,
    text,
    ...section.blocks.filter((b) => b.type === "question").map((b) => b.prompt),
  ].join(" ");

/** What a section's vector is made from. Each part once: repeating a title only helps word matching. */
const embeddable = (topic, section, text) =>
  [
    `${topic.title}: ${section.title}`,
    section.simpler,
    text,
    topic.misconceptions.length && `Common misconceptions: ${topic.misconceptions.map((m) => m.belief).join(" ")}`,
  ]
    .filter(Boolean)
    .join("\n\n");

/**
 * The programming language a topic teaches, or null for a topic every learner may
 * need. General topics (HTTP, SQL, auth) write their examples in JavaScript, so
 * `lang: "js"` alone does not make one a JavaScript lesson; its id does.
 */
export const languageOf = (topic) => {
  if (["js", "jsx", "tsx", "css", "html", null].includes(topic.lang)) return topic.topicId.startsWith("js-") ? "js" : null;
  return topic.lang;
};

/** @returns {{ chunk: object, searchText: string, embedText: string }[]} */
export const chunksOf = (topic) =>
  topic.sections.map((section) => {
    const text = readable(section, topic.lang);
    return {
      chunk: {
        id: `${topic.topicId}#${section.id}`,
        topicId: topic.topicId,
        topic: topic.title,
        section: section.title,
        language: languageOf(topic),
        requires: topic.requires,
        sources: topic.sources,
        version: topic.version,
        text,
        simpler: section.simpler,
      },
      searchText: searchable(topic, section, text),
      embedText: embeddable(topic, section, text),
    };
  });
