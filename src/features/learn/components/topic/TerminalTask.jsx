import { useEffect, useState } from "react";
import { Check, Copy, TerminalSquare } from "lucide-react";

const codeBox = "overflow-x-auto bg-(--lesson-code) p-4 font-mono text-[13px] leading-relaxed text-neutral-100";

function CopyButton({ text }) {
  const [status, setStatus] = useState("idle"); // idle | copied | failed

  useEffect(() => {
    if (status === "idle") return;
    const id = setTimeout(() => setStatus("idle"), 1600);
    return () => clearTimeout(id);
  }, [status]);

  // The Clipboard API needs a secure context and can be denied, so a failure is shown.
  const copy = () =>
    navigator.clipboard
      .writeText(text)
      .then(() => setStatus("copied"))
      .catch(() => setStatus("failed"));

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[13px] text-neutral-400 transition-colors hover:bg-white/5 hover:text-white"
    >
      {status === "copied" ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
      <span aria-live="polite">{status === "copied" ? "Copied" : status === "failed" ? "Copy failed" : "Copy"}</span>
    </button>
  );
}

/** A task the learner does in their own terminal; the page can only tell them what to expect. */
export default function TerminalTask({ block }) {
  return (
    <div className="my-7 rounded-2xl border border-(--lesson-line) p-5 sm:p-6">
      <p className="flex items-center gap-2 text-[13px] font-medium text-emerald-300">
        <TerminalSquare size={16} aria-hidden="true" /> Try it on your machine
      </p>
      <h3 className="mt-2 text-lg font-semibold leading-snug text-white">{block.title}</h3>

      <ol className="mt-4 list-decimal space-y-2 pl-5 text-base leading-relaxed text-neutral-200">
        {block.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>

      {block.command && (
        <div className="mt-5 overflow-hidden rounded-xl border border-(--lesson-line)">
          <div className="flex items-center justify-between border-b border-(--lesson-line) bg-(--lesson-code) pl-4 pr-1.5">
            <span className="font-mono text-[12px] text-neutral-500">terminal</span>
            <CopyButton text={block.command} />
          </div>
          <pre className={codeBox}>{block.command}</pre>
        </div>
      )}

      {block.windows && (
        <p className="mt-4 text-sm leading-relaxed text-neutral-300">
          <span className="font-medium text-white">On Windows: </span>
          {block.windows}
        </p>
      )}
      <p className="mt-3 rounded-xl bg-emerald-500/10 p-4 text-sm leading-relaxed text-neutral-100">
        <span className="font-medium text-emerald-300">What you should see: </span>
        {block.expect}
      </p>
    </div>
  );
}
