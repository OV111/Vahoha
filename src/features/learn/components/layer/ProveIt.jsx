import { Link } from "react-router-dom";
import { Mic, ShieldCheck } from "lucide-react";
import { EXAM_RULES } from "@shared/exam";
import { DEVELOPER_SIGNUP_PATH } from "@/constants/site";
import ViewOnlyNotice from "@/features/hiring/components/ViewOnlyNotice";

const BUTTON =
  "grid min-h-11 place-items-center rounded-xl border border-neutral-700 px-4 text-[13px] font-medium text-neutral-100 transition-colors hover:border-purple-500";
const PRIMARY =
  "grid min-h-11 place-items-center rounded-xl bg-purple-600 px-4 text-[13px] font-semibold text-white transition-colors hover:bg-purple-500";

function Proof({ Icon, title, badge, body, children }) {
  return (
    <li className="grid gap-3 py-5 first:pt-0 last:pb-0">
      <div className="grid grid-cols-[20px_minmax(0,1fr)] gap-x-3 gap-y-1">
        <Icon size={18} className="mt-0.5 text-neutral-400" aria-hidden="true" />
        <h3 className="text-sm font-semibold text-white">
          {title}
          {badge && <span className="ml-2 text-xs font-normal text-emerald-300">{badge}</span>}
        </h3>
        <p className="col-start-2 text-[13px] leading-relaxed text-neutral-400">{body}</p>
      </div>
      {children}
    </li>
  );
}

function TestAction({ test, testHref, topicsDone, nextLayerHref, onStart }) {
  const button = topicsDone ? PRIMARY : BUTTON;
  if (test === "view-only") return <ViewOnlyNotice>Developers take this test to unlock the next layer.</ViewOnlyNotice>;
  if (test === "locked") return <p className="text-[13px] text-neutral-400">Opens when you pass the layers before it.</p>;
  if (test === "guest") return <Link to={DEVELOPER_SIGNUP_PATH} className={button}>Sign up to take the test</Link>;
  if (test === "passed" && nextLayerHref) return <Link to={nextLayerHref} className={button}>Go to the next layer</Link>;
  if (test === "passed") return null;
  return <Link to={testHref} onClick={onStart} className={button}>Take the test</Link>;
}

function VoiceAction({ test, voiceHref }) {
  if (!voiceHref)
    return (
      <p className="grid min-h-11 place-items-center rounded-xl border border-dashed border-neutral-800 px-4 text-[13px] text-neutral-400">
        Coming soon
      </p>
    );
  if (test === "view-only") return null;
  return <Link to={voiceHref} className={BUTTON}>Start voice exam</Link>;
}

/** How the layer is proved: the test that unlocks the next one, and the optional voice exam. */
export default function ProveIt({ test, testHref, voiceHref, verified, topicsDone, nextLayerHref, onStart }) {
  return (
    <section aria-labelledby="prove-title" className="grid content-start gap-4 rounded-2xl border border-neutral-800 bg-neutral-950 p-5">
      <h2 id="prove-title" className="text-base font-semibold text-white">Prove it</h2>
      <ul className="grid divide-y divide-neutral-800">
        <Proof
          Icon={ShieldCheck}
          title="Test"
          badge={test === "passed" ? "Passed" : null}
          body={
            test === "passed"
              ? "You proved this layer."
              : `${EXAM_RULES.questionsPerExam} questions, ${EXAM_RULES.passThreshold}% to pass and unlock the next layer.${test === "open" && !topicsDone ? " Know this already? Take it now." : ""}`
          }
        >
          <TestAction test={test} testHref={testHref} topicsDone={topicsDone} nextLayerHref={nextLayerHref} onStart={onStart} />
        </Proof>
        <Proof
          Icon={Mic}
          title="Voice exam"
          badge={verified ? "Verified" : null}
          body="Optional. Explain part of this layer out loud and earn a Verified badge."
        >
          <VoiceAction test={test} voiceHref={voiceHref} />
        </Proof>
      </ul>
    </section>
  );
}
