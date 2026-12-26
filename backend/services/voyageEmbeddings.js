/**
 * Text embeddings from Voyage AI, through MongoDB's endpoint: it takes model API
 * keys created in Atlas. VOYAGE_API_KEY is read per call, so a script can load .env first.
 */
import process from "node:process";

const ENDPOINT = "https://ai.mongodb.com/v1/embeddings";

export const EMBEDDING_MODEL = "voyage-4";
// Must match numDimensions in the Atlas vector index.
export const EMBEDDING_DIMENSIONS = 1024;

export class EmbeddingError extends Error {
  constructor(message, status = null) {
    super(message);
    this.name = "EmbeddingError";
    this.status = status;
  }
}

/**
 * @param {string[]} texts
 * @param {{ inputType: "document" | "query", timeoutMs?: number }} options  stored text is a
 *   "document", a search is a "query"; mixing them up makes matches worse
 * @returns {Promise<{ vectors: number[][], tokens: number }>} vectors in the order of `texts`
 */
export const embedTexts = async (texts, { inputType, timeoutMs = 30_000 }) => {
  const key = process.env.VOYAGE_API_KEY?.trim();
  if (!key) throw new EmbeddingError("VOYAGE_API_KEY is missing");

  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      input: texts,
      model: EMBEDDING_MODEL,
      input_type: inputType,
      output_dimension: EMBEDDING_DIMENSIONS,
      // A text cut short would get a vector for only part of it, without a word.
      truncation: false,
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) {
    const detail = (await response.text().catch(() => "")).slice(0, 300);
    throw new EmbeddingError(`Voyage answered ${response.status}: ${detail}`, response.status);
  }

  const { data, usage } = await response.json();
  const vectors = [...data].sort((a, b) => a.index - b.index).map((d) => d.embedding);
  if (vectors.length !== texts.length || vectors.some((v) => v.length !== EMBEDDING_DIMENSIONS)) {
    throw new EmbeddingError("Voyage returned vectors of the wrong count or size");
  }
  return { vectors, tokens: usage?.total_tokens ?? 0 };
};
