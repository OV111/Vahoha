import {
  Activity,
  BookOpen,
  CalendarDays,
  Compass,
  Newspaper,
  ShieldCheck,
  Trophy,
  Users,
  UsersRound,
} from "lucide-react";

export const COMMUNITY_COPY = {
  title: "Community",
  intro:
    "Learn in public with developers on the same path. Ask questions, share what you built, join a team, and keep each other accountable.",
  guestCta: "Join the community",
  memberCta: "Open your profile",
};

export const COMMUNITY_SECTIONS = [
  {
    id: "feed",
    label: "Feed",
    icon: Newspaper,
    title: "The latest from the community",
    body: "Wins, questions, and roadmap milestones from developers working through the same layers.",
    links: [
      { label: "Read community posts", to: "/blogs", hint: "Guides, build logs, and lessons" },
      { label: "Share a win", to: "/my-profile/add-blog", hint: "Write a post for the feed" },
      { label: "Ask the mentor", to: "/mentor", hint: "Get unstuck before you post" },
    ],
  },
  {
    id: "spaces",
    label: "Spaces",
    icon: Compass,
    title: "Pick a space",
    body: "Work next to people on the same track, from your first layer to your capstone.",
    links: [
      { label: "Frontend", to: "/roadmaps?domain=fullstack", hint: "UI, React, and the browser" },
      { label: "Backend", to: "/roadmaps?domain=backend", hint: "APIs, data, and infrastructure" },
      { label: "AI & ML", to: "/roadmaps?domain=aiml", hint: "Models, tooling, and applied AI" },
      { label: "Career", to: "/roadmaps", hint: "Interviews, portfolios, and growth" },
      { label: "Exam prep", to: "/roadmaps", hint: "Layers, tests, and weak spots" },
      { label: "Labs", to: "/labs", hint: "Hands-on practice rooms" },
      { label: "Arena", to: "/coding-challenges", hint: "Graded problems in the browser" },
    ],
  },
  {
    id: "people",
    label: "People",
    icon: Users,
    title: "Developers worth learning from",
    body: "Find people by track, layer, and what they are building. Follow the ones whose work helps yours.",
    links: [
      { label: "Meet the writers", to: "/blogs", hint: "Read what members publish" },
      { label: "Your profile", to: "/my-profile", hint: "The page other members see" },
      { label: "Community rules", to: "/community#guidelines", hint: "How we treat each other" },
    ],
  },
  {
    id: "leaderboard",
    label: "Leaderboard",
    icon: Trophy,
    title: "Proof, ranked",
    body: "XP, streaks, mastery, and team rankings, updated from real work instead of self-reported progress.",
    links: [
      { label: "Your progress", to: "/progress", hint: "XP, streaks, and mastery" },
      { label: "Team leaderboard", to: "/team", hint: "See how teams compare" },
      { label: "Arena challenges", to: "/coding-challenges", hint: "Climb with graded problems" },
    ],
  },
  {
    id: "teams",
    label: "Teams",
    icon: UsersRound,
    title: "Build together",
    body: "Join a Build Team, merge PRs with other developers, and earn public evidence you can show.",
    links: [
      { label: "Browse teams", to: "/team", hint: "Find a team and a project" },
      { label: "Start a capstone", to: "/capstone", hint: "Ship a real project for your track" },
      { label: "Project Map", to: "/project-map", hint: "Draw how your project works" },
    ],
  },
  {
    id: "events",
    label: "Events & challenges",
    icon: CalendarDays,
    title: "Something to work on this week",
    body: "Weekly challenges, study sessions, and community calls that give everyone a shared goal.",
    links: [
      { label: "Weekly challenge", to: "/coding-challenges", hint: "A new problem to solve" },
      { label: "Voice exams", to: "/roadmaps", hint: "Explain what you know out loud" },
      { label: "Foundations labs", to: "/labs/foundations", hint: "Practice the basics" },
    ],
  },
  {
    id: "activity",
    label: "Your activity",
    icon: Activity,
    title: "Your part of the community",
    body: "Your posts, comments, follows, and notifications in one place, so you can pick up where you left off.",
    links: [
      { label: "Your profile", to: "/my-profile", hint: "Posts and public evidence" },
      { label: "Notifications", to: "/my-profile/notifications", hint: "Replies and follows" },
      { label: "Your progress", to: "/progress", hint: "What to work on next" },
    ],
  },
  {
    id: "guidelines",
    label: "Guidelines",
    icon: ShieldCheck,
    title: "Keep it useful for everyone",
    body: "The community works because people come here to learn, not to perform.",
    links: [{ label: "Read the full rules", to: "/terms", hint: "Terms and moderation" }],
    rules: [
      "Be specific. Share what you tried, what happened, and what you expected.",
      "Critique the work, not the person.",
      "No spam, leaks, or copied answers.",
      "Report problems instead of escalating them.",
    ],
  },
];

// Sidebar links that leave this page, kept separate from the section anchors.
export const COMMUNITY_NAV_LINKS = [{ label: "Blog", to: "/blogs", icon: BookOpen }];
