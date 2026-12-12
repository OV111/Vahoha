import {
  Activity,
  BookOpen,
  CalendarDays,
  Compass,
  LayoutGrid,
  Newspaper,
  ShieldCheck,
  Trophy,
  Users,
} from "lucide-react";

export const COMMUNITY_COPY = {
  title: "Community",
  intro:
    "Learn in public with developers on the same path. Ask questions, share what you built, join a team, and keep each other accountable.",
  guestCta: "Join the community",
  memberCta: "Open your profile",
};

export const COMMUNITY_OVERVIEW = {
  id: "overview",
  label: "Overview",
  icon: LayoutGrid,
  title: "Welcome back",
  body: "What developers on your path shipped, asked and got stuck on this week.",
};

export const COMMUNITY_SECTIONS = [
  {
    id: "feed",
    label: "Feed",
    icon: Newspaper,
    title: "The latest from the community",
    body: "Build logs, questions and milestones from developers working through the same layers.",
  },
  {
    id: "spaces",
    label: "Spaces",
    icon: Compass,
    title: "Pick a space",
    body: "One space per roadmap domain. A post shows up in a space when it is tagged with one of its layers.",
  },
  {
    id: "people",
    label: "People",
    icon: Users,
    title: "Developers worth learning from",
    body: "Members who chose to be listed. Find people on your track and follow the ones whose work helps yours.",
  },
  {
    id: "leaderboard",
    label: "Leaderboard",
    icon: Trophy,
    title: "Proof, ranked",
    body: "Ranked from server-graded work only: exams, labs, the Arena and capstones.",
  },
  {
    id: "events",
    label: "Events & challenges",
    icon: CalendarDays,
    title: "Something to work on this week",
    body: "A shared goal every week, and the graded practice that is always open.",
  },
  {
    id: "activity",
    label: "Your activity",
    icon: Activity,
    title: "Your part of the community",
    body: "Your posts, saved posts and notifications in one place.",
  },
  {
    id: "guidelines",
    label: "Guidelines",
    icon: ShieldCheck,
    title: "Keep it useful for everyone",
    body: "The community works because people come here to learn, not to perform.",
  },
];

export const COMMUNITY_NAV_LINKS = [{ label: "Blog", to: "/blogs", icon: BookOpen }];

export const findSection = (id) => COMMUNITY_SECTIONS.find((section) => section.id === id);

export const WEEKLY_CHALLENGE = {
  label: "Weekly challenge",
  title: "Solve a graded problem in the Arena",
  body: "Pick any challenge on your current layer, solve it, then write up how you did it in the feed.",
  cta: "Open the Arena",
  to: "/coding-challenges",
};

export const COMMUNITY_EVENTS = [
  { title: "Voice exams", body: "Explain a layer out loud and get it verified.", to: "/roadmaps" },
  { title: "Foundations labs", body: "Short hands-on rooms for the basics.", to: "/labs/foundations" },
  { title: "Capstone", body: "Ship a real project for your track and defend it.", to: "/capstone" },
  { title: "Build Teams", body: "Join a team and merge PRs with other learners.", to: "/team" },
];

export const COMMUNITY_GUIDELINES = [
  {
    title: "Be specific",
    body: "Share what you tried, what happened, and what you expected. Vague posts get vague answers.",
  },
  {
    title: "Critique the work, not the person",
    body: "Point at the line of code or the claim, never at who wrote it.",
  },
  {
    title: "No spam, leaks or copied answers",
    body: "Never post exam questions or Arena solutions. Explaining an idea is fine. Pasting the answer is not.",
  },
  {
    title: "Report problems instead of escalating them",
    body: "If something is off, tell us and move on. Arguing in the comments helps nobody learn.",
  },
];

export const LEADERBOARD_TABS = [
  { id: "xp", label: "XP", unit: "XP" },
  { id: "streak", label: "Streak", unit: "days" },
  { id: "teams", label: "Teams", unit: "points" },
];

export const ACTIVITY_TABS = [
  { id: "posts", label: "My posts" },
  { id: "saved", label: "Saved" },
  { id: "notifications", label: "Notifications" },
];
