export interface Budget {
  maxInputTokens: number;
  maxOutputTokens: number;
  maxCostUsd: number;
  maxDurationMs: number;
  maxIterations: number;
  deadlineAt?: string;
}
