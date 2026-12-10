export interface PolicyDecision {
  allowed: boolean;
  applied: string[];
  reason?: string;
  redactions?: string[];
}
