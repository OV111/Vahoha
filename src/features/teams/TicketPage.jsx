import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, Bug, CalendarClock, CircleCheck, Circle, Flame, FlaskConical, GitPullRequest, Pencil, Sparkles, Wrench,
} from "lucide-react";
import LoadingSuspense from "@/components/feedback/LoadingSuspense";
import { BOARD_OPEN_STATUSES, TASK_STATUS_LABELS } from "@shared/teams";
import { PAGE } from "@/constants/layout";
import { roomOfTrack } from "@/features/labs/rooms";
import { teamsApi } from "./teamsApi";
import TaskDialog from "./components/board/TaskDialog";
import TicketSubmissions from "./components/ticket/TicketSubmissions";
import { TICKET_KINDS, demoTeam, demoTicket, ticketExtrasFor } from "./mocks/ticketMocks";
import "./teams-theme.css";

const KIND_ICON = { bug: Bug, feature: Sparkles, chore: Wrench };
const KIND_COLOR = { bug: "var(--t-red)", feature: "var(--t-accent)", chore: "var(--t-fog)" };
const STATUS_COLOR = { backlog: "var(--t-fog)", in_progress: "#4ea7fc", in_review: "var(--t-amber)", done: "var(--t-green)" };

const keyOf = (ref) => Number(String(ref).split("-").pop());
const labsHrefOf = (layerId) => {
  const trackId = layerId.split("-").slice(0, -1).join("-");
  return `/labs/${roomOfTrack(trackId)}?track=${trackId}&layer=${layerId}`;
};

/**
 * /team/:teamId/ticket/:ref — one ticket as a full page (Jira-style): the work
 * on the left, its fields on the right. Opened from a board card, or from the
 * Real tickets tab in Labs. "demo-*" team ids render mock tickets (UI preview).
 */
export default function TicketPage() {
  const { teamId, ref } = useParams();
  const isDemo = teamId.startsWith("demo-");
  const [state, setState] = useState({ status: "loading" });

  const load = useCallback(async () => {
    if (isDemo) {
      const team = demoTeam(teamId);
      const ticket = team && demoTicket(teamId, ref);
      return setState(ticket ? { status: "ready", team, ticket } : { status: "missing" });
    }
    try {
      const team = await teamsApi.get(teamId);
      const [task, sprints] = await Promise.all([teamsApi.task(team._id, keyOf(ref)), teamsApi.sprints(team._id)]);
      const members = team.members.filter((m) => m.status === "active");
      const loginOf = (id) => members.find((m) => m.userId === id)?.githubLogin ?? null;
      const ticket = {
        ...task,
        ...ticketExtrasFor(task, team.trackId),
        assignee: loginOf(task.assigneeId),
        reporter: loginOf(task.creatorId),
        sprint: sprints.find((s) => s._id === task.sprintId)?.name ?? null,
        activity: (task.comments ?? []).map((c) => ({ id: c._id, who: loginOf(c.authorId) ?? "former member", what: c.body, at: c.at, comment: true })),
      };
      setState({ status: "ready", team, ticket, sprints, members });
    } catch (err) {
      setState(err.status === 404 ? { status: "missing" } : { status: "error", message: err.message });
    }
  }, [isDemo, teamId, ref]);

  useEffect(() => {
    load();
  }, [load]);

  if (state.status === "loading") return <LoadingSuspense />;

  const shell = (children) => (
    <div className="teams-theme">
      <main className={`${PAGE.dashboard} flex flex-col gap-6 py-10`}>{children}</main>
    </div>
  );

  if (state.status !== "ready") {
    return shell(
      <div className="flex flex-col gap-3">
        <h1 className="t-h1">{state.status === "error" ? "This ticket didn't load" : "Ticket not found"}</h1>
        <p className="t-muted">{state.message ?? "It doesn't exist, or it isn't open to you."}</p>
        <Link to="/teams" className="t-btn t-btn-primary w-fit">All teams</Link>
      </div>,
    );
  }

  return shell(<Ticket {...state} isDemo={isDemo} reload={load} />);
}

function Ticket({ team, ticket, sprints = [], members = [], isDemo, reload }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(ticket.openToLearners);
  const [asLead, setAsLead] = useState(!isDemo);
  const [editing, setEditing] = useState(false);
  const KindIcon = KIND_ICON[ticket.kind];
  const boardHref = isDemo ? "/teams" : `/team/${team._id}`;
  const isLead = !isDemo && (team.leadId === team.viewerId || team.coLeadId === team.viewerId);
  const canWrite = !isDemo && BOARD_OPEN_STATUSES.includes(team.status) && members.some((m) => m.userId === team.viewerId);

  return (
    <>
      <header className="flex flex-col gap-3">
        <Link to={boardHref} className="t-back">
          <ArrowLeft size={12} aria-hidden="true" />
          {isDemo ? "All teams" : `${team.name} board`}
        </Link>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="inline-flex items-center gap-1.5" style={{ color: KIND_COLOR[ticket.kind] }}>
            <KindIcon size={15} aria-hidden="true" /> {TICKET_KINDS[ticket.kind]}
          </span>
          <span className="t-mono text-[var(--t-fog)]">{ticket.ref}</span>
          <span className="t-caption">· {team.name}</span>
          {open && (
            <span className="t-badge inline-flex items-center gap-1" style={{ color: "#fb923c" }}>
              <Flame size={11} aria-hidden="true" /> Open to learners
            </span>
          )}
          {isDemo && <span className="t-badge">Preview</span>}
        </div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="t-h1 max-w-3xl">{ticket.title}</h1>
          <div className="flex items-center gap-2">
            <span className="t-pill inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full" style={{ background: STATUS_COLOR[ticket.status] }} aria-hidden="true" />
              {TASK_STATUS_LABELS[ticket.status]}
            </span>
            {canWrite && (
              <button type="button" className="t-btn t-btn-ghost t-btn-sm inline-flex items-center gap-1.5" onClick={() => setEditing(true)}>
                <Pencil size={13} aria-hidden="true" /> Edit
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Block title="Description">
            {ticket.description ? (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--t-mist)]">{ticket.description}</p>
            ) : (
              <p className="t-caption">No description yet.</p>
            )}
          </Block>

          <Block title="Acceptance criteria">
            {ticket.acceptance.length ? (
              <ul className="flex flex-col gap-2">
                {ticket.acceptance.map((a) => (
                  <li key={a} className="flex items-start gap-2 text-sm text-[var(--t-mist)]">
                    {ticket.status === "done" ? (
                      <CircleCheck size={15} className="mt-0.5 shrink-0 text-[var(--t-green)]" aria-hidden="true" />
                    ) : (
                      <Circle size={15} className="mt-0.5 shrink-0 text-[var(--t-ash)]" aria-hidden="true" />
                    )}
                    {a}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="t-caption">None yet. A ticket without them can&apos;t be opened to learners.</p>
            )}
          </Block>

          <Block title="Pull request">
            {ticket.pr ? (
              <a className="t-link inline-flex items-center gap-1.5 text-sm" href={ticket.pr.url} target="_blank" rel="noopener noreferrer">
                <GitPullRequest size={14} aria-hidden="true" /> #{ticket.pr.number} · {ticket.pr.state}
              </a>
            ) : (
              <p className="t-caption">
                None linked. Mention <span className="t-mono">{ticket.ref}</span> in a PR title or branch to link it.
              </p>
            )}
          </Block>

          {open && (
            <Block
              title={`Learner submissions · ${ticket.submissions.length}`}
              aside={
                isDemo && (
                  <div className="t-seg" role="group" aria-label="Preview as">
                    <button type="button" aria-pressed={!asLead} onClick={() => setAsLead(false)}>Learner</button>
                    <button type="button" aria-pressed={asLead} onClick={() => setAsLead(true)}>Team lead</button>
                  </div>
                )
              }
            >
              <TicketSubmissions ticket={ticket} team={team} asLead={asLead} />
            </Block>
          )}

          <Block title="Activity">
            {ticket.activity.length ? (
              <ul className="flex flex-col gap-2">
                {ticket.activity.map((a) =>
                  a.comment ? (
                    <li key={a.id} className="t-card-subtle text-sm">
                      <span className="t-mono t-caption">@{a.who} · {new Date(a.at).toLocaleString()}</span>
                      <p className="mt-1 whitespace-pre-wrap text-[var(--t-mist)]">{a.what}</p>
                    </li>
                  ) : (
                    <li key={a.id} className="t-caption flex items-center gap-2">
                      <span className="size-1.5 rounded-full bg-[var(--t-ash)]" aria-hidden="true" />
                      <span className="t-mono text-[var(--t-mist)]">@{a.who}</span> {a.what} · {a.ago} ago
                    </li>
                  ),
                )}
              </ul>
            ) : (
              <p className="t-caption">No activity yet.</p>
            )}
          </Block>
        </div>

        <aside className="flex h-fit flex-col gap-4 lg:sticky lg:top-20">
          <div className="t-card flex flex-col gap-3 text-sm">
            <Field label="Assignee">{ticket.assignee ? <span className="t-mono">@{ticket.assignee}</span> : <span className="t-caption">Unassigned</span>}</Field>
            <Field label="Reporter">{ticket.reporter ? <span className="t-mono">@{ticket.reporter}</span> : <span className="t-caption">—</span>}</Field>
            <Field label="Size"><span className="t-badge t-mono">{ticket.size}</span></Field>
            <Field label="Area">{ticket.area ?? <span className="t-caption">—</span>}</Field>
            <Field label="Sprint">{ticket.sprint ?? <span className="t-caption">No sprint</span>}</Field>
            <Field label="Due">
              {ticket.dueAt ? (
                <span className="inline-flex items-center gap-1">
                  <CalendarClock size={12} aria-hidden="true" /> {new Date(ticket.dueAt).toLocaleDateString()}
                </span>
              ) : (
                <span className="t-caption">—</span>
              )}
            </Field>
          </div>

          <div className="t-card flex flex-col gap-3 text-sm">
            <p className="t-caption uppercase tracking-wider">Skills</p>
            {ticket.skills.length ? (
              <ul className="flex flex-col gap-2">
                {ticket.skills.map((s) => (
                  <li key={s}>
                    <Link to={labsHrefOf(s)} className="t-link inline-flex items-center gap-1.5">
                      <FlaskConical size={13} aria-hidden="true" /> Practice <span className="t-mono">{s}</span> in Labs
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="t-caption">No skills tagged.</p>
            )}
          </div>

          {(isLead || isDemo) && (
            <div className="t-card flex flex-col gap-2 text-sm">
              <label className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-[var(--t-paper)]">
                  <Flame size={14} style={{ color: "#fb923c" }} aria-hidden="true" /> Open to learners
                </span>
                <input
                  type="checkbox"
                  checked={open}
                  onChange={(e) => setOpen(e.target.checked)}
                  disabled={!ticket.acceptance.length || ticket.status === "done"}
                  className="size-4 accent-[#9333ea]"
                />
              </label>
              <p className="t-caption">
                Learners who passed the skills above see it in Labs and can send a PR. You pick the one to merge. Public repos only.
              </p>
            </div>
          )}
        </aside>
      </div>

      {editing && (
        <TaskDialog
          team={team}
          taskKey={ticket.key}
          sprints={sprints}
          defaultSprintId=""
          members={members}
          canWrite={canWrite}
          isLead={isLead}
          onClose={() => setEditing(false)}
          onSaved={reload}
          onDeleted={() => navigate(`/team/${team._id}`)}
        />
      )}
    </>
  );
}

const Block = ({ title, aside, children }) => (
  <section className="flex flex-col gap-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-sm font-medium text-[var(--t-paper)]">{title}</h2>
      {aside}
    </div>
    {children}
  </section>
);

const Field = ({ label, children }) => (
  <div className="flex items-center justify-between gap-3">
    <span className="t-caption">{label}</span>
    <span className="text-right text-[var(--t-mist)]">{children}</span>
  </div>
);
