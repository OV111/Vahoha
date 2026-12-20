/**
 * Credentials learners paste by accident (a .env, a connection string, a key in
 * code). They must never reach the model provider. Kept to formats with a
 * distinctive shape, so ordinary code is not mangled.
 */
interface SecretPattern {
  kind: string;
  pattern: RegExp;
  /** Default: the whole match becomes the marker. */
  replace?: (match: string, ...groups: string[]) => string;
}

export const SECRET_MARKER = "[secret removed]";

const PATTERNS: readonly SecretPattern[] = [
  { kind: "private_key", pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g },
  { kind: "aws_key", pattern: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g },
  { kind: "github_token", pattern: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{60,})\b/g },
  { kind: "groq_key", pattern: /\bgsk_[A-Za-z0-9]{40,}\b/g },
  { kind: "anthropic_key", pattern: /\bsk-ant-[A-Za-z0-9_-]{30,}\b/g },
  { kind: "openai_key", pattern: /\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{32,}\b/g },
  { kind: "stripe_key", pattern: /\b(?:sk|rk)_live_[A-Za-z0-9]{20,}\b/g },
  { kind: "slack_token", pattern: /\bxox[abposr]-[A-Za-z0-9-]{10,}\b/g },
  { kind: "google_key", pattern: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { kind: "jwt", pattern: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g },
  {
    // Only the password goes: the rest of the URL is often what the question is about.
    kind: "db_url_password",
    pattern: /\b((?:mongodb(?:\+srv)?|postgres(?:ql)?|mysql|mariadb|redis|rediss|amqps?):\/\/[^\s:/@]+:)([^\s@/]+)(@)/gi,
    replace: (_match, before, _password, at) => `${before}${SECRET_MARKER}${at}`,
  },
  {
    // A quoted literal assigned to a secret-looking name; short values are usually placeholders.
    kind: "assigned_secret",
    pattern: /\b((?:api[_-]?key|secret(?:[_-]?key)?|access[_-]?token|auth[_-]?token|client[_-]?secret|password|passwd)\s*[:=]\s*)(["'`])([^"'`\s]{12,})\2/gi,
    replace: (_match, before, quote) => `${before}${quote}${SECRET_MARKER}${quote}`,
  },
];

export interface Redaction {
  text: string;
  /** Kinds found, one entry per match. Never the secret itself. */
  found: string[];
}

export function redactSecrets(text: string): Redaction {
  const found: string[] = [];
  let out = text;
  for (const { kind, pattern, replace } of PATTERNS) {
    out = out.replace(pattern, (match: string, ...rest: unknown[]) => {
      found.push(kind);
      // The callback gets the groups, then the offset and the whole input.
      const groups = rest.slice(0, -2).map((part) => (typeof part === "string" ? part : ""));
      return replace ? replace(match, ...groups) : SECRET_MARKER;
    });
  }
  return { text: out, found };
}
