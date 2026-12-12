// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model text search in JS; SQL
// is shown as plain code.
export default {
  topicId: "pg-fulltext-search",
  title: "Full-text search with tsvector and tsquery",
  mystery:
    "A search for 'running shoes' returned nothing, though the catalogue had hundreds of them. The column said 'run', and a substring match did not know the two words were the same.",

  minutes: 35,
  lang: "js",
  requires: ["pg-extensions"],

  shortAnswer:
    "A tsvector is the searchable form of a document: stemmed lexemes with positions. A tsquery is the parsed search, and @@ tests whether a document matches. Build the tsvector once into a generated column or a trigger, index it with GIN, and query it with websearch_to_tsquery so user input cannot break the parser. ts_rank scores results, and setweight lets a title count more than the body. The text search configuration controls stemming and stopwords, so the index and the query must use the same one.",

  ideas: [
    { id: "lexemes", text: "to_tsvector reduces text to stemmed lexemes and drops stopwords, so 'running' matches 'run'" },
    { id: "match", text: "The @@ operator matches a tsvector against a tsquery built by plainto or websearch_to_tsquery" },
    { id: "gin", text: "A GIN index on a stored tsvector answers @@ quickly; a tsvector computed per query cannot use it" },
    { id: "rank", text: "ts_rank and setweight order results, so a title match can outrank a body mention" },
    { id: "config", text: "The text search configuration decides stemming and stopwords; index and query must share it" },
  ],

  misconceptions: [
    {
      id: "like-search",
      belief: "ILIKE '%word%' is full-text search",
      correction:
        "Substring matching has no stemming, no stopwords and no ranking, and a leading wildcard cannot use a B-tree. Full-text search compares lexemes and can rank the matches.",
    },
    {
      id: "string-tsquery",
      belief: "You can build a tsquery by pasting user input into to_tsquery",
      correction:
        "Raw input can contain syntax that to_tsquery rejects, turning a search into an error. Use websearch_to_tsquery or plainto_tsquery, which parse loose input safely.",
    },
    {
      id: "fresh-vector",
      belief: "The tsvector updates itself when the row changes",
      correction:
        "Only a generated column or a trigger keeps it current. A hand-maintained tsvector column goes stale, and search silently misses edited rows.",
    },
  ],

  sections: [
    {
      id: "lexemes",
      title: "Words, not characters",
      simpler:
        "A librarian files books by subject, not by the exact title text. 'Running', 'runs' and 'ran' all go under the same subject card.",
      blocks: [
        {
          id: "lexemes-1",
          type: "text",
          body: `Full-text search normalises text into **lexemes**: lowercased, stemmed words with stopwords removed.

\`\`\`sql
SELECT to_tsvector('english', 'The running shoes were running fast');
-- 'fast':6 'run':2,5 'shoe':3
\`\`\`

\`running\` becomes \`run\`, \`shoes\` becomes \`shoe\`, and \`the\` and \`were\` disappear because they carry no meaning. Positions are kept so phrase queries can work.

The query side is symmetric:

\`\`\`sql
SELECT to_tsvector('english', 'The running shoes')
    @@ websearch_to_tsquery('english', 'run shoe');
-- true
\`\`\`

\`@@\` is the match operator. The tsquery is a small tree of lexemes and operators: \`&\` for AND, \`|\` for OR, \`!\` for NOT, and \`<->\` for a phrase.

Build queries from user input with the safe parsers:

| Function | Input | On bad syntax |
| --- | --- | --- |
| \`plainto_tsquery\` | Words, all ANDed | Never errors |
| \`websearch_to_tsquery\` | Search-box syntax with quotes and \`or\` | Never errors |
| \`phraseto_tsquery\` | A phrase | Never errors |
| \`to_tsquery\` | Explicit operators | Errors on invalid input |

\`to_tsquery\` is for queries you wrote yourself. For a user's search box, use \`websearch_to_tsquery\`.

The configuration is part of the meaning. \`english\` stems and removes English stopwords; \`simple\` lowercases and does nothing else. A column of product codes or names may want \`simple\`, because stemming turns identifiers into the wrong thing.`,
        },
        {
          id: "lexemes-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Text reduced to lexemes, with stopwords dropped",
          source: `const stopwords = new Set(["the", "a", "of", "and", "were"]);
const stem = (word) =>
  ({ running: "run", runs: "run", ran: "run", shoes: "shoe", socks: "sock" })[word] ?? word;

const text = "The running shoes and running socks were fast";
const lexemes = text
  .toLowerCase()
  .split(/\\W+/)
  .filter((word) => word && !stopwords.has(word))
  .map(stem);

console.log("lexemes:", lexemes.join(" "));
console.log("count:", lexemes.length);
console.log("matches run:", lexemes.includes("run"));`,
          output: ["lexemes: run shoe run sock fast", "count: 5", "matches run: true"],
        },
        {
          id: "lexemes-compare",
          type: "compare",
          wrong: `SELECT id, title FROM articles
WHERE title ILIKE '%running shoes%'
ORDER BY id;`,
          right: `SELECT id, title FROM articles
WHERE search @@ websearch_to_tsquery('english', 'running shoes')
ORDER BY ts_rank_cd(search, websearch_to_tsquery('english', 'running shoes')) DESC;`,
          why: "The left compares characters, so it misses run and shoe and cannot rank. The right compares lexemes and orders by relevance.",
        },
        {
          id: "q-lexeme",
          type: "question",
          ideaId: "lexemes",
          kind: "choice",
          prompt: "Why does a search for `run` match a document that says `running`?",
          options: [
            { id: "stem", text: "Both are stemmed to the same lexeme" },
            { id: "case", text: "The comparison ignores case only" },
            { id: "wildcard", text: "The search adds a wildcard automatically" },
          ],
          answerId: "stem",
          why: "Stemming reduces inflected forms to a root. Case folding alone would not connect run and running.",
          difficulty: 1,
        },
        {
          id: "q-config",
          type: "question",
          ideaId: "config",
          kind: "choice",
          prompt: "Which configuration should a column of product codes use?",
          options: [
            { id: "simple", text: "simple, so codes are not stemmed or stripped" },
            { id: "english", text: "english, for the best stemming" },
            { id: "any", text: "Any; the configuration has no effect on matching" },
          ],
          answerId: "simple",
          why: "Stemming an identifier can change it. simple lowercases without altering the token.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "index",
      title: "Store the vector once and index it",
      simpler:
        "You do not re-read the whole book every time someone asks about a topic. You make an index once, then look things up in it.",
      blocks: [
        {
          id: "index-1",
          type: "text",
          body: `The tsvector must be stored to be indexed. A generated column keeps it current:

\`\`\`sql
ALTER TABLE articles
ADD COLUMN search tsvector
GENERATED ALWAYS AS (to_tsvector('english', title || ' ' || coalesce(body, ''))) STORED;

CREATE INDEX articles_search_idx ON articles USING GIN (search);
\`\`\`

\`coalesce(body, '')\` matters: concatenating NULL yields NULL, and a NULL tsvector matches nothing.

If the expression cannot be a generated column, use a trigger:

\`\`\`sql
CREATE FUNCTION articles_update_search() RETURNS trigger AS $$
BEGIN
  NEW.search := to_tsvector('english', NEW.title || ' ' || coalesce(NEW.body, ''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER articles_search_trigger
BEFORE INSERT OR UPDATE OF title, body ON articles
FOR EACH ROW
EXECUTE FUNCTION articles_update_search();
\`\`\`

Now the query uses the column, not a fresh expression:

\`\`\`sql
SELECT id, title
FROM articles
WHERE search @@ websearch_to_tsquery('english', 'postgres indexing')
ORDER BY ts_rank_cd(search, websearch_to_tsquery('english', 'postgres indexing')) DESC
LIMIT 20;
\`\`\`

The classic bug is an index on one expression and a query on another:

\`\`\`sql
CREATE INDEX bad_idx ON articles USING GIN (to_tsvector('english', body));
SELECT * FROM articles WHERE to_tsvector(body) @@ plainto_tsquery('postgres');
\`\`\`

The index uses \`english\` and the query uses the default configuration. If they differ, the index does not match the expression and the planner scans.

GIN is the right index here. It is larger and slower to write than a B-tree, but it answers "which documents contain these lexemes" without reading each document.`,
        },
        {
          id: "index-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A stored index answers the query; recomputing it per row does not",
          source: `const documents = [
  { id: 1, text: "postgres indexing with gin" },
  { id: 2, text: "mysql indexing basics" },
  { id: 3, text: "postgres full text search" },
];

const stored = new Map(
  documents.map((doc) => [doc.id, new Set(doc.text.split(" "))]),
);
const query = ["postgres", "indexing"];
const hits = [];

for (const [id, lexemes] of stored) {
  if (query.every((word) => lexemes.has(word))) hits.push(id);
}

console.log("documents indexed:", stored.size);
console.log("matches:", hits.join(","));
console.log("documents scanned per query without an index:", documents.length);`,
          output: [
            "documents indexed: 3",
            "matches: 1",
            "documents scanned per query without an index: 3",
          ],
        },
        {
          id: "q-ai-vector",
          type: "question",
          ideaId: "gin",
          kind: "find-bug",
          prompt:
            "AI created this index, but the search still scans the table. What is the mismatch?",
          code: `CREATE INDEX articles_search_idx
ON articles USING GIN (to_tsvector('english', body));

SELECT * FROM articles
WHERE to_tsvector(body) @@ plainto_tsquery('postgres');`,
          options: [
            { id: "config", text: "The index uses the english configuration; the query uses the default" },
            { id: "gin", text: "GIN cannot index a tsvector" },
            { id: "body", text: "The body column must be the first column" },
          ],
          answerId: "config",
          why: "An expression index only matches the exact expression. The two to_tsvector calls have different configurations, so they are different expressions.",
          difficulty: 2,
        },
        {
          id: "q-generated",
          type: "question",
          ideaId: "gin",
          kind: "choice",
          prompt: "Why does `coalesce(body, '')` appear in the generated tsvector expression?",
          options: [
            { id: "null", text: "Concatenating NULL makes the whole tsvector NULL, which matches nothing" },
            { id: "speed", text: "It makes to_tsvector faster" },
            { id: "index", text: "GIN requires a non-null expression to build" },
          ],
          answerId: "null",
          why: "NULL propagates through string concatenation. An empty string keeps the title searchable when the body is missing.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "rank",
      title: "Order by relevance, not row order",
      simpler:
        "Two books mention the same topic. The one with it in the title is more likely what you want than the one with a single mention on page 300.",
      blocks: [
        {
          id: "rank-1",
          type: "text",
          body: `Matching finds rows. Ranking decides which rows appear first.

\`ts_rank\` scores a tsvector against a tsquery. \`ts_rank_cd\` adds cover density, which rewards lexemes that appear close together:

\`\`\`sql
SELECT id, title,
       ts_rank_cd(search, query) AS score
FROM articles, websearch_to_tsquery('english', 'postgres index') AS query
WHERE search @@ query
ORDER BY score DESC
LIMIT 20;
\`\`\`

Weights make a title count more than the body:

\`\`\`sql
UPDATE articles
SET search =
  setweight(to_tsvector('english', title), 'A') ||
  setweight(to_tsvector('english', coalesce(body, '')), 'B');
\`\`\`

Weights are \`A\` to \`D\`, with \`A\` highest. Ranking then prefers a title match. \`ts_rank\` accepts a weight array if you want to tune how much each label matters.

Two practical notes:

- **Score is not comparable across queries.** It orders the rows of one search. Do not store it as a quality metric or compare scores from different search terms.
- **Rank after filtering.** The \`WHERE search @@ query\` clause is what the GIN index answers. Sorting before filtering would score the whole table.

\`ts_headline\` produces a snippet with the matched words highlighted:

\`\`\`sql
SELECT ts_headline('english', body, query, 'MaxWords=30, MinWords=10')
FROM articles, websearch_to_tsquery('english', 'index') AS query
WHERE search @@ query;
\`\`\`

It is useful for a results page, but it processes text per row, so request it only for the rows you display.`,
        },
        {
          id: "rank-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A title match outranks a body mention",
          source: `const results = [
  { id: 1, titleMatch: true, bodyMatches: 1 },
  { id: 2, titleMatch: false, bodyMatches: 5 },
  { id: 3, titleMatch: false, bodyMatches: 2 },
];

const score = (row) => (row.titleMatch ? 3 : 0) + row.bodyMatches * 0.5;
const ranked = [...results].sort((a, b) => score(b) - score(a));

console.log("ranking:", ranked.map((row) => row.id).join(","));
console.log("top score:", score(ranked[0]).toFixed(1));
console.log("weighted title beats repeated body:", ranked[0].titleMatch);`,
          output: ["ranking: 1,2,3", "top score: 3.5", "weighted title beats repeated body: true"],
        },
        {
          id: "q-rank",
          type: "question",
          ideaId: "rank",
          kind: "choice",
          prompt: "What does `setweight(..., 'A')` on the title change?",
          options: [
            { id: "score", text: "How much a title match contributes to the rank" },
            { id: "match", text: "Whether the title can match at all" },
            { id: "index", text: "The index type used for the title" },
          ],
          answerId: "score",
          why: "Weights affect ranking, not matching. A lower-weight match still appears, just further down.",
          difficulty: 2,
        },
        {
          id: "q-score",
          type: "question",
          ideaId: "rank",
          kind: "choice",
          prompt: "Can you compare a ts_rank score from one search term with a score from another?",
          options: [
            { id: "no", text: "No, the score orders the rows of one query" },
            { id: "yes", text: "Yes, scores are absolute quality values" },
            { id: "sometimes", text: "Only when both queries return the same number of rows" },
          ],
          answerId: "no",
          why: "The score depends on the query and its lexemes. It is meaningful only as an ordering within one search.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "operate",
      title: "Keep it fast and current",
      simpler:
        "A shop window is only useful if the display matches the stock. A search index that misses new products is a window full of sold-out items.",
      blocks: [
        {
          id: "operate-1",
          type: "text",
          body: `Full-text search in PostgreSQL is good enough for many products, and it keeps the data in one place. The operational questions are freshness, size and language.

**Freshness.** A generated column updates in the same statement as the row, so the index is current within the transaction. A trigger does the same when it is attached to every relevant column. A scheduled rebuild leaves a window where new rows are missing. Choose the model that matches how much staleness the product can tolerate.

**Index size and writes.** A GIN index over long text is large. Watch disk and write latency after adding it, and use \`fastupdate\` (on by default) with the pending list if write bursts matter; the cost moves to reads until the pending list is merged.

**Language.** \`to_tsvector('english', ...)\` stems English. A multilingual catalogue should store a language per row and use the matching configuration, or use \`simple\`. Mixing languages in one column produces poor lexemes for at least one of them.

**Hybrid search.** Full-text search matches whole lexemes. A user typing a partial word, such as \`postgre\`, needs a prefix query (\`to_tsquery('postgre:*')\`) or a trigram index. Combining both is common: trigram for suggestions and short terms, tsvector for ranked phrase search.

**When it is not enough.** For typo tolerance, synonyms, faceting and relevance tuning across languages, a dedicated search engine is usually better. That is a separate service to run and synchronise, so choose it when search is a core feature rather than one box on a page.`,
        },
        {
          id: "operate-case",
          type: "realCase",
          title: "The catalogue that only matched exact words",
          situation:
            "A classifieds site searched listings with `title ILIKE '%' || term || '%'`. Searching 'running shoes' missed every listing titled 'run shoe sale', and ranking was the order rows happened to be in.",
          problem:
            "The results looked broken to users. Common words slowed the scan, spelling variants returned nothing, and there was no way to put the best match first.",
          cause:
            "Substring matching compares characters, not words. It has no stemming, no stopword list and no score, and a leading wildcard prevents a normal index from helping.",
          fix:
            "The team added a stored tsvector generated from the title and description, a GIN index, and a websearch_to_tsquery match. Titles got weight A and descriptions weight B, results were ordered by ts_rank_cd, and short prefixes fell back to a trigram index.",
        },
        {
          id: "q-fresh",
          type: "question",
          ideaId: "gin",
          kind: "choice",
          prompt: "Which approach keeps a tsvector column current within the same transaction?",
          options: [
            { id: "generated", text: "A generated column, or a BEFORE trigger on the relevant columns" },
            { id: "nightly", text: "A nightly rebuild of the whole table" },
            { id: "manual", text: "Updating it from the application after the insert commits" },
          ],
          answerId: "generated",
          why: "A generated column or trigger runs with the write. A nightly job and an after-commit update both leave a stale window.",
          difficulty: 2,
        },
        {
          id: "q-hybrid",
          type: "question",
          ideaId: "config",
          kind: "choice",
          prompt: "A user types `postgre` and expects results. What does full-text search need here?",
          options: [
            { id: "prefix", text: "A prefix query such as postgre:*, or a trigram fallback" },
            { id: "stem", text: "Nothing; stemming matches partial words automatically" },
            { id: "english", text: "The english configuration alone" },
          ],
          answerId: "prefix",
          why: "Lexemes are whole tokens. A partial token needs an explicit prefix or a character-based index.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Search over article, product or listing text where whole words matter",
      "A stored tsvector with a GIN index and a safe query parser",
      "Ranking with weights so titles outrank body text",
      "A trigram fallback for prefixes and typos",
    ],
    avoid: [
      "Using ILIKE with leading wildcards as the search engine",
      "Building a tsquery by concatenating raw user input into to_tsquery",
      "Leaving a hand-maintained tsvector stale after edits",
    ],
  },

  explain: {
    prompt:
      "Search for 'running shoes' misses a listing titled 'run shoe sale', and another search takes seconds. Explain what full-text search changes and how you would set it up.",
    modelAnswer:
      "ILIKE compares characters, so 'running' does not contain 'run' and 'shoes' is not 'shoe'. Full-text search converts text to lexemes with to_tsvector, applying stemming and stopwords, so both forms reduce to run and shoe. I would store that tsvector in a generated column or a trigger so it stays current, build a GIN index on it, and match with websearch_to_tsquery so user input is parsed safely. Ranking with ts_rank_cd and setweight on the title puts the best matches first. The slow search is the leading-wildcard scan; the GIN index removes it for whole words, and I would add a trigram index or a prefix query for partial input.",
  },

  reviewQuestions: [
    {
      id: "r-vector",
      ideaId: "lexemes",
      kind: "choice",
      prompt: "What does `to_tsvector` do to the word `running`?",
      options: [
        { id: "stem", text: "Reduces it to the lexeme run" },
        { id: "keep", text: "Keeps it exactly as written" },
        { id: "drop", text: "Removes it as a stopword" },
      ],
      answerId: "stem",
      why: "English stemming reduces inflected forms. running and run then match each other.",
      difficulty: 1,
    },
    {
      id: "r-query",
      ideaId: "match",
      kind: "choice",
      prompt: "Which function should parse a user's search box text?",
      options: [
        { id: "websearch", text: "websearch_to_tsquery" },
        { id: "to", text: "to_tsquery" },
        { id: "cast", text: "A direct cast to tsquery" },
      ],
      answerId: "websearch",
      why: "It accepts loose input and never raises a syntax error. to_tsquery expects valid operator syntax.",
      difficulty: 2,
    },
    {
      id: "r-index",
      ideaId: "gin",
      kind: "choice",
      prompt: "What does a GIN index on a stored tsvector make fast?",
      options: [
        { id: "match", text: "The `search @@ query` filter" },
        { id: "rank", text: "The ts_rank calculation" },
        { id: "headline", text: "The ts_headline snippet" },
      ],
      answerId: "match",
      why: "GIN finds documents containing the query lexemes. Ranking and headline still run on the matched rows.",
      difficulty: 2,
    },
    {
      id: "r-rank",
      ideaId: "rank",
      kind: "choice",
      prompt: "What do weights A to D control?",
      options: [
        { id: "score", text: "How much a match in that field contributes to the rank" },
        { id: "language", text: "The stemming language" },
        { id: "limit", text: "The maximum number of results" },
      ],
      answerId: "score",
      why: "Weights change ranking, so an A match in the title counts more than a B match in the body.",
      difficulty: 2,
    },
  ],

  summary: [
    "Full-text search compares stemmed lexemes, not raw substrings",
    "Store the tsvector in a generated column or trigger and index it with GIN",
    "Use websearch_to_tsquery for user input; to_tsquery is for queries you wrote",
    "ts_rank and setweight order results so important fields win",
    "Index and query must share the same text search configuration",
  ],

  sources: [
    { label: "PostgreSQL: Text Search Types", url: "https://www.postgresql.org/docs/current/datatype-textsearch.html" },
    { label: "PostgreSQL: Text Search Functions", url: "https://www.postgresql.org/docs/current/functions-textsearch.html" },
    { label: "PostgreSQL: Preferred Index Types for Text Search", url: "https://www.postgresql.org/docs/current/textsearch-indexes.html" },
    { label: "PostgreSQL: Controlling Text Search", url: "https://www.postgresql.org/docs/current/textsearch-controls.html" },
  ],
};
