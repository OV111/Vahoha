import {
  User,
  Settings as SettingsIcon,
  Bell,
  CreditCard,
  Route,
  SquareLibrary,
  Newspaper,
  Code2,
  GraduationCap,
  Bot,
  BookMarked,
  Rocket,
  Users,
  TrendingUp,
  UserSearch,
  FlaskConical,
  Workflow,
  Compass,
  Briefcase,
  Building2,
  BriefcaseBusiness,
  Send,
  Blocks,
  Braces,
  Layers,
  BrainCircuit,
  Infinity as InfinityIcon,
  ChartLine,
  ShieldCheck,
} from "lucide-react";
import { CATEGORY_OPTIONS, categoryHref } from "@shared/categories";
import { FEATURES } from "./features";
import { DEVELOPER_SIGNUP_PATH } from "./site";

const TRACK_ICONS = {
  foundations: Layers,
  languages: Braces,
  fullstack: Blocks,
  aiml: BrainCircuit,
  devops: InfinityIcon,
  datascience: ChartLine,
  cybersecurity: ShieldCheck,
};

// Career-track pages, shared by the Learn menu and the guests' Tracks menu.
export const TRACK_LINKS = CATEGORY_OPTIONS.map((category) => ({
  label: category.title,
  to: categoryHref(category),
  trackIcon: TRACK_ICONS[category.id],
}));

// Paths are absolute on purpose: a relative `to` resolves against the route
// tree, so the same link would point somewhere else if the navbar ever
// rendered under a nested route.

// Logged-in navigation, grouped by what the user wants to do.
// `to` on a group is where clicking the label goes; hovering shows `items`.
// `showTracks` adds the career-track list as a second column (Learn only).
// `public` marks what a guest can open; everything else is locked for guests.
// `match` (optional) is the path that makes an item active when its `to` is
// shared with another item (see findActiveNavPath).
export const NAV_GROUPS_AUTH = [
  {
    label: "Learn",
    to: "/roadmaps",
    public: true,
    showTracks: true,
    items: [
      { label: "My learning", to: "/learn", icon: BookMarked, description: "Your next lesson, one click away", hideForGuests: true },
      { label: "Roadmaps", to: "/roadmaps", icon: Route, description: "Step-by-step paths to job-ready", public: true },
      { label: "Labs", to: "/labs", icon: FlaskConical, description: "Hands-on practice for every lesson", public: true },
      { label: "Code Library", to: "/libs", icon: SquareLibrary, description: "Books, docs, guides and sheets" },
      // { label: "Blog", to: "/blogs", icon: Newspaper, description: "Posts from the community" },
    ],
  },
  {
    label: "Practice",
    to: "/coding-challenges",
    items: [
      { label: "Challenges", to: "/coding-challenges", icon: Code2, description: "Graded problems in the browser" },
      { label: "Tests", to: "/roadmaps", match: "/roadmaps/exam", icon: GraduationCap, description: "Pass a layer to unlock the next" },
      { label: "Judgment", to: "/judgment", icon: Compass, description: "Make real engineering calls and live with them" },
      { label: "Mentor", to: "/mentor", icon: Bot, description: "Get unstuck with a mentor that knows your progress" },
    ],
  },
  {
    label: "Build",
    to: "/capstone",
    items: [
      { label: "Capstone", to: "/capstone", icon: Rocket, description: "Ship a real project for your track" },
      { label: "Team", to: "/team", icon: Users, description: "Merge PRs with a team, earn public evidence" },
      { label: "Project Map", to: "/project-map", icon: Workflow, description: "Draw how your project works, then share it" },
      // For recruiters: the rated, filterable list of developers who opted in. Closed until FEATURES.candidates is on.
      ...(FEATURES.candidates
        ? [{ label: "Candidates", to: "/candidates", icon: UserSearch, description: "Rated developers who chose to be found" }]
        : []),
    ],
  },
];

// Guests see the SAME menus as members, so nothing moves after signup and the
// whole product is visible up front. Protected items stay listed but locked:
// they go to signup instead of bouncing off the login wall. Items marked
// `hideForGuests` are left out (personal pages with no guest version). A group
// whose own page is protected loses its label link and only opens its menu.
export const NAV_GROUPS_GUEST = NAV_GROUPS_AUTH.map((group) => ({
  ...group,
  to: group.public ? group.to : undefined,
  items: group.items
    .filter((item) => !item.hideForGuests)
    .map((item) =>
      item.public ? item : { ...item, to: DEVELOPER_SIGNUP_PATH, locked: true },
    ),
}));

// Flat links after the menus, guests only.
export const NAV_LINKS_GUEST = [{ label: "Pricing", to: "/pricing" }];

// Personal pages only. Product pages live in NAV_GROUPS_AUTH, so nothing
// is listed twice.
export const AVATAR_MENU_ITEMS = [
  { label: "My Profile", to: "/my-profile", icon: User },
  { label: "Progress", to: "/progress", icon: TrendingUp },
  { label: "Notifications", to: "/my-profile/notifications", icon: Bell, unread: true },
  { label: "Billing", to: "/billing", icon: CreditCard },
  { label: "Settings", to: "/my-profile/settings", icon: SettingsIcon },
];

// Hiring accounts get their own, shorter map: the hiring side first, then the
// learning side they may look at (view-only; see shared/recruiterAccess.js).
export const NAV_GROUPS_RECRUITER = [
  {
    label: "Hiring",
    to: "/hiring/home",
    items: [
      { label: "Hiring home", to: "/hiring/home", icon: Briefcase, description: "Your company, trust level and shortlist" },
      { label: "Candidates", to: "/candidates", icon: UserSearch, description: "Developers who chose to be found" },
      { label: "Jobs", to: "/hiring/jobs", icon: BriefcaseBusiness, description: "Your roles, with the layers they expect" },
      { label: "Intros", to: "/hiring/intros", icon: Send, description: "Requests you sent and who accepted" },
    ],
  },
  {
    label: "Learning",
    to: "/roadmaps",
    items: [
      { label: "Roadmaps", to: "/roadmaps", icon: Route, description: "See what each layer and test covers" },
      { label: "Challenges", to: "/coding-challenges", icon: Code2, description: "The problems developers solve" },
      { label: "Labs", to: "/labs", icon: FlaskConical, description: "The hands-on practice behind each lesson" },
      { label: "Code Library", to: "/libs", icon: SquareLibrary, description: "Books, docs and guides" },
      { label: "Blog", to: "/blogs", icon: Newspaper, description: "Posts from the community" },
    ],
  },
];

export const AVATAR_MENU_ITEMS_RECRUITER = [
  { label: "Hiring home", to: "/hiring/home", icon: Building2 },
  { label: "Notifications", to: "/my-profile/notifications", icon: Bell, unread: true },
  { label: "Settings", to: "/my-profile/settings", icon: SettingsIcon },
];
