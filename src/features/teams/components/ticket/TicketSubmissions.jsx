import { useState } from "react";
import { CircleCheck, CircleX, Crown, ExternalLink, GitBranch, GitFork, GitPullRequest } from "lucide-react";

const PR_URL = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+$/;

// A ticket open to learners: the lead compares every learner's PR and picks one;
// a learner reads the steps and submits their own. UI preview: nothing is sent.
export default function TicketSubmissions({ ticket, team, asLead }) {
  return asLead ? <LeadReview ticket={ticket} /> : <TakeIt ticket={ticket} team={team} />;
}

function LeadReview({ ticket }) {
  const [picked, setPicked] = useState(null);

  if (!ticket.submissions.length) {
    return <p className="t-caption">No submissions yet. Learners who passed {ticket.skills.join(", ")} see this ticket in Labs.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {picked && <p className="t-caption text-[var(--t-green)]" role="status">Picked. Merge it on GitHub; the others get your note.</p>}
      <ul className="flex flex-col gap-2">
        {ticket.submissions.map((s) => {
          const isPicked = picked === s.id;
          const passing = s.checks === "passing";
          return (
            <li key={s.id} className="t-card-subtle flex flex-col gap-2" style={isPicked ? { boxShadow: "inset 0 0 0 1px var(--t-green)" } : undefined}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <span className="text-sm font-medium text-[var(--t-paper)]">@{s.user}</span>
                <span className="t-caption">passed {s.passed}</span>
                <span className="t-mono inline-flex items-center gap-1 text-[var(--t-fog)]">
                  <GitPullRequest size={12} aria-hidden="true" /> #{s.pr}
                </span>
                <span className="t-mono text-[var(--t-ash)]">{s.diff}</span>
                <span className={`inline-flex items-center gap-1 ${passing ? "text-[var(--t-green)]" : "text-[var(--t-red)]"}`}>
                  {passing ? <CircleCheck size={12} aria-hidden="true" /> : <CircleX size={12} aria-hidden="true" />} checks {s.checks}
                </span>
              </div>
              <p className="text-sm text-[var(--t-mist)]">{s.note}</p>
              {picked && !isPicked ? (
                <input className="t-input" placeholder={`Why not this one? @${s.user} sees your note.`} aria-label={`Feedback for ${s.user}`} />
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="t-btn t-btn-primary t-btn-sm inline-flex items-center gap-1.5"
                    disabled={!passing || Boolean(picked)}
                    onClick={() => setPicked(s.id)}
                  >
                    <Crown size={13} aria-hidden="true" /> {isPicked ? "Picked" : "Pick this one"}
                  </button>
                  <span className="t-btn t-btn-ghost t-btn-sm inline-flex items-center gap-1.5">
                    <ExternalLink size={13} aria-hidden="true" /> Open the diff
                  </span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function TakeIt({ ticket, team }) {
  const [url, setUrl] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const valid = PR_URL.test(url.trim());

  if (submitted) {
    return (
      <ol className="flex flex-col gap-3">
        {[
          ["Submitted", "Your PR is linked to the ticket.", true],
          ["Checks", "The team's CI runs on your PR.", true],
          [`Review by ${team.lead ?? "the lead"}`, "The lead compares every submission.", false],
          ["Merged or feedback", "If yours is picked it's merged. If not, you get a note on why.", false],
        ].map(([title, detail, reached], i) => (
          <li key={title} className="flex gap-3">
            <span
              className="t-mono flex size-6 shrink-0 items-center justify-center rounded-full text-[11px]"
              style={{ background: reached ? "var(--t-accent)" : "var(--t-slate)", color: reached ? "#fff" : "var(--t-fog)" }}
            >
              {reached ? "✓" : i + 1}
            </span>
            <span>
              <span className={`block text-sm ${reached ? "text-[var(--t-paper)]" : "text-[var(--t-fog)]"}`}>{title}</span>
              <span className="t-caption block">{detail}</span>
            </span>
          </li>
        ))}
      </ol>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col gap-2 text-sm text-[var(--t-mist)]">
        <Step n={1} Icon={GitFork}>
          Fork <span className="t-mono">{team.repo?.fullName}</span>
        </Step>
        <Step n={2} Icon={GitBranch}>
          Work on a branch named <code className="t-code">{ticket.ref.toLowerCase()}-your-fix</code>
        </Step>
        <Step n={3} Icon={GitPullRequest}>
          Open a PR whose title starts with <code className="t-code">{ticket.ref}</code> and paste its link
        </Step>
      </ol>
      <div className="flex flex-wrap gap-2">
        <input
          className="t-input t-mono flex-1"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://github.com/you/repo/pull/12"
          aria-label="Pull request link"
        />
        <button type="button" className="t-btn t-btn-primary" disabled={!valid} onClick={() => setSubmitted(true)}>
          Submit
        </button>
      </div>
      <p className="t-caption">One submission per learner. Your GitHub account must be linked to Vahoha.</p>
    </div>
  );
}

const Step = ({ n, Icon, children }) => (
  <li className="flex items-start gap-3">
    <span className="t-mono flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--t-slate)] text-[11px] text-[var(--t-mist)]">{n}</span>
    <Icon size={15} className="mt-0.5 shrink-0 text-[var(--t-ash)]" aria-hidden="true" />
    <span>{children}</span>
  </li>
);
