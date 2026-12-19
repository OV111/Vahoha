import { LIVE_TICKETS } from "@/features/labs/preview/workdayPreview";

// UI preview only. The ticket page needs fields the API doesn't store yet
// (kind, acceptance criteria, "open to learners", learner submissions); these
// fill them in until the owner settles the design and the backend gets them.

export const TICKET_KINDS = { bug: "Bug", feature: "Feature", chore: "Chore" };

const BUG_WORDS = /\b(fix|bug|crash|broken|error|fails?|wrong|leak|loses?)\b/i;
const CHORE_WORDS = /\b(upgrade|refactor|clean ?up|rename|bump|ci|lint|docs?)\b/i;

const kindOf = (task) => task.kind ?? (BUG_WORDS.test(task.title) ? "bug" : CHORE_WORDS.test(task.title) ? "chore" : "feature");

/** Fills the fields a real task doesn't have yet, so a real board shows the new UI. */
export const ticketExtrasFor = (task, trackId) => ({
  kind: kindOf(task),
  acceptance: task.acceptance ?? [],
  // Every third ticket is open in the preview, so a real board shows both states.
  openToLearners: task.openToLearners ?? (task.status !== "done" && task.key % 3 === 0),
  skills: task.skills?.length ? task.skills : trackId ? [`${trackId}-3`] : [],
  submissions: task.submissions ?? [],
});

const DEMO_MEMBERS = {
  "demo-shelfie": ["mark", "ana.pm", "lena.qa", "nare.dev"],
  "demo-tidy": ["sara", "gor.m", "lilit.codes"],
};

/** A demo team and its open tickets, for links from Labs while no real team has opened one. */
export const demoTeam = (teamId) => {
  const tickets = LIVE_TICKETS.filter((t) => t.team.id === teamId);
  if (!tickets.length) return null;
  const { team } = tickets[0];
  return {
    _id: teamId,
    name: team.name,
    trackId: "mern",
    status: "active",
    license: team.license,
    repo: { fullName: team.repo.replace("github.com/", ""), url: `https://${team.repo}` },
    lead: team.lead,
    members: DEMO_MEMBERS[teamId] ?? [],
  };
};

export const demoTicket = (teamId, ref) => {
  const t = LIVE_TICKETS.find((x) => x.team.id === teamId && x.key === ref);
  if (!t) return null;
  return {
    key: Number(t.key.split("-").pop()),
    ref: t.key,
    title: t.title,
    description: t.body,
    status: "backlog",
    size: t.size,
    area: "frontend",
    assignee: null,
    reporter: t.team.lead.toLowerCase(),
    sprint: "Sprint 3",
    dueAt: null,
    pr: null,
    kind: kindOf({ title: t.title }),
    acceptance: t.acceptance,
    openToLearners: true,
    skills: [t.layerId],
    submissions: t.submissions,
    openedDays: t.openedDays,
    activity: [
      { id: "a1", who: t.team.lead.toLowerCase(), what: "created the ticket", ago: `${t.openedDays}d` },
      { id: "a2", who: t.team.lead.toLowerCase(), what: "opened it to learners", ago: `${t.openedDays}d` },
      ...t.submissions.map((s, i) => ({ id: `s${i}`, who: s.user, what: `submitted PR #${s.pr}`, ago: `${Math.max(t.openedDays - i - 1, 0)}d` })),
    ],
  };
};
