import type { TextFilter } from "@/capabilities/capability.types.js";

/**
 * Last line of defence against the mentor writing a solution in challenge mode. Ported from
 * backend/modules/mentor/services/turn/solutionGuard.js; keep the two in step.
 *
 * The prompt asks the model never to, but a persistent user can talk a model out
 * of it. This guard does not depend on the model complying: it caps every fenced
 * code block at `maxLines`, so even a jailbroken model cannot hand over a working
 * function. It works line by line so it can sit on a token stream, where a fence
 * marker may be split across chunks. It only recognises ``` fences.
 */

export const MAX_CODE_LINES = 4;
export const OMITTED_NOTE = "// … rest omitted: the mentor coaches, it doesn't write the solution";

export class SolutionGuard implements TextFilter {
  private line = "";
  private emittedOfLine = 0;
  private inFence = false;
  private codeLines = 0;

  constructor(private readonly maxLines = MAX_CODE_LINES) {}

  /** Feed a chunk of model output; returns the text that is safe to send now. */
  push(chunk: string): string {
    let out = "";
    for (const ch of chunk) {
      if (ch === "\n") {
        out += this.finishLine(true);
      } else {
        this.line += ch;
        out += this.flushProse();
      }
    }
    return out;
  }

  /** Call once the model is done; releases a final line with no newline. */
  flush(): string {
    if (!this.line) return "";
    return this.finishLine(false);
  }

  // Prose streams char by char. A line that might still become a fence marker
  // (starts with a backtick) is held until complete, as is everything in a fence.
  private flushProse(): string {
    if (this.inFence) return "";
    if (this.line.trimStart().startsWith("`")) return "";
    const fresh = this.line.slice(this.emittedOfLine);
    this.emittedOfLine = this.line.length;
    return fresh;
  }

  private finishLine(withNewline: boolean): string {
    const line = this.line;
    const nl = withNewline ? "\n" : "";
    const alreadySent = this.emittedOfLine;
    this.line = "";
    this.emittedOfLine = 0;

    const isFence = line.trimStart().startsWith("```");

    if (this.inFence) {
      if (isFence) {
        this.inFence = false;
        this.codeLines = 0;
        return `${line}${nl}`;
      }
      this.codeLines += 1;
      if (this.codeLines <= this.maxLines) return `${line}${nl}`;
      if (this.codeLines === this.maxLines + 1) return `${OMITTED_NOTE}${nl}`;
      return "";
    }

    if (isFence) {
      this.inFence = true;
      this.codeLines = 0;
      return `${line}${nl}`;
    }

    return `${line.slice(alreadySent)}${nl}`;
  }
}
