import type { EvalOptions } from "@/evaluation/types/index.js";

export function parseArgs(argv: string[]): EvalOptions {
  const flag = (name: string) => argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? null;
  return {
    mode: argv.includes("--live") ? "live" : "fake",
    capability: argv.find((a) => !a.startsWith("--")) ?? null,
    tag: flag("tag"),
    verbose: argv.includes("--verbose"),
  };
}
