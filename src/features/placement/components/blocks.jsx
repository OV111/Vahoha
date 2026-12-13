import { PLACEMENT_STEPS } from "@/constants/placement";

export const BLOCK = "rounded-2xl border border-neutral-800 bg-neutral-950 p-5";
export const PRIMARY = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-purple-600 px-5 text-[13px] font-semibold text-white transition-colors hover:bg-purple-500 disabled:opacity-40";

/** Where the learner is in the run: Explain, Your repo, Judgment, Result. */
export function StepRail({ current, explainDone, explainTotal }) {
  const at = PLACEMENT_STEPS.findIndex((s) => s.id === current);
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Placement steps">
      {PLACEMENT_STEPS.map((step, i) => (
        <li key={step.id} className="grid gap-1.5">
          <span className={`h-1 rounded-full ${i < at ? "bg-purple-500" : i === at ? "bg-purple-300" : "bg-neutral-800"}`} />
          <span className={`text-[11px] ${i === at ? "text-white" : "text-neutral-500"}`}>
            {step.label}
            {step.id === "explain" && ` ${Math.min(explainDone, explainTotal)}/${explainTotal}`}
          </span>
        </li>
      ))}
    </ol>
  );
}
