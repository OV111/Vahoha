/**
 * Contact details a capability does not need, replaced before the text leaves
 * for the model provider. Not a general PII scrubber: names and employers stay,
 * because the jobs here (CV facts, grading) need them or are harmless with them.
 */
const EMAIL = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
// International format only (+ and 8-15 digits): bare digit runs are too often years or ids.
const PHONE = /\+\d[\d\s().-]{6,18}\d/g;

export function redactContactDetails(text: string): string {
  return text.replace(EMAIL, "[email]").replace(PHONE, "[phone]");
}
