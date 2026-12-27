import { lazy } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";

import MainLayout from "@/layouts/MainLayout";
import RequireAuth from "@/layouts/guards/RequireAuth";
import RouteError from "@/components/screens/RouteError";
import RequireGuest from "@/layouts/guards/RequireGuest";
import Home from "./pages/Home";
import OAuthSuccess from "@/components/screens/OAuthSuccess";
import FoundationRedirect from "./features/foundations/FoundationRedirect";
import { FEATURES } from "@/constants/features";

const redirect = (to) => <Navigate to={to} replace />;
const JUDGMENT_IN_LABS = "/labs/build-software?track=mern&practice=judgment";

const NotFound = lazy(() => import("@/components/screens/NotFound"));

const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Terms = lazy(() => import("./pages/Terms"));
const GetStarted = lazy(() => import("./pages/GetStarted"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Unsubscribe = lazy(() => import("./pages/Unsubscribe"));

const MyProfile = lazy(() =>
  Promise.all([
    import("./features/profile/pages/MyProfile"),
    import("./stores/useProfileStore")
      .then(({ default: store }) => store.getState().fetchProfile())
      .catch(() => { }),
  ]).then(([page]) => page),
);
const UserProfile = lazy(() => import("./features/profile/pages/UserProfile"));
const Favorites = lazy(() => import("./features/profile/pages/Favorites"));
const AddBlog = lazy(() => import("./features/profile/pages/AddBlog"));
const EditBlog = lazy(() => import("./features/profile/pages/EditBlog"));
const Notifications = lazy(() => import("./features/profile/pages/Notifications"));
const Settings = lazy(() => import("./features/profile/pages/Settings"));
const BlockedUsers = lazy(() => import("./features/profile/pages/BlockedUsers"));
const IntroInbox = lazy(() => import("./features/profile/pages/IntroInbox"));
const ConnectedAccounts = lazy(() => import("./features/profile/pages/ConnectedAccounts"));
import ProfileLayout from "./features/profile/components/ProfileLayout";
const Certificates = lazy(() => import("./features/profile/pages/Certificates"));
const Followers = lazy(() => import("./features/connections/pages/Followers"));
const Chats = lazy(() => import("./features/chat/pages/Chats"));

const Blogs = lazy(() => import("./features/blogs/Blogs"));
const ReadMore = lazy(() => import("./features/blogs/ReadMore"));
const CommunityLayout = lazy(() => import("./features/community/CommunityLayout"));
const CommunityOverviewPage = lazy(() => import("./features/community/pages/OverviewPage"));
const CommunityFeedPage = lazy(() => import("./features/community/pages/FeedPage"));
const CommunitySpacesPage = lazy(() => import("./features/community/pages/SpacesPage"));
const CommunitySpacePage = lazy(() => import("./features/community/pages/SpacePage"));
const CommunityPeoplePage = lazy(() => import("./features/community/pages/PeoplePage"));
const CommunityLeaderboardPage = lazy(() => import("./features/community/pages/LeaderboardPage"));
const CommunityEventsPage = lazy(() => import("./features/community/pages/EventsPage"));
const CommunityActivityPage = lazy(() => import("./features/community/pages/ActivityPage"));
const CommunityGuidelinesPage = lazy(() => import("./features/community/pages/GuidelinesPage"));

const RoadmapPage = lazy(() => import("./features/roadmap/RoadmapPage"));
const ExamPage = lazy(() => import("./features/roadmap/ExamPage"));
const LearnHomePage = lazy(() => import("./features/learn/LearnHomePage"));
const LayerLearnPage = lazy(() => import("./features/learn/LayerLearnPage"));
const LearnTopicPage = lazy(() => import("./features/learn/TopicPage"));
const ProgressPage = lazy(() => import("./features/mastery/ProgressPage"));
const FogPage = lazy(() => import("./features/fog/FogPage"));
const VoiceExamPage = lazy(() => import("./features/voice-exam/VoiceExamPage"));
const PlacementPage = lazy(() => import("./features/placement/PlacementPage"));

const LibsPage = lazy(() => import("./features/coding-libs/LibsPage"));
const BookDetailPage = lazy(() => import("./features/coding-libs/BookDetailPage"));
const AdminLibraryPage = lazy(() => import("./features/coding-libs/admin/AdminLibraryPage"));

const CodingChallenges = lazy(() => import("./features/coding-challenges/CodingChallenges"));
const ChallengeArena = lazy(() => import("./features/coding-challenges/ChallengeArena"));
const ProposeChallenge = lazy(() => import("./features/coding-challenges/pages/ProposeChallenge"));
const ReviewProposals = lazy(() => import("./features/coding-challenges/pages/ReviewProposals"));

const Mentor = lazy(() => import("./features/mentor/Mentor"));

const CapstonePage = lazy(() => import("./features/capstone/CapstonePage"));
const CapstoneAdminPage = lazy(() => import("./features/capstone/CapstoneAdminPage"));
const CertificatePage = lazy(() => import("./features/capstone/CertificatePage"));

const TeamsHubPage = lazy(() => import("./features/teams/TeamsHubPage"));
const TeamRedirect = lazy(() => import("./features/teams/TeamRedirect"));
const TeamPage = lazy(() => import("./features/teams/TeamPage"));
const TeamAdminPage = lazy(() => import("./features/teams/TeamAdminPage"));
const EvidencePage = lazy(() => import("./features/teams/EvidencePage"));
const TicketPage = lazy(() => import("./features/teams/TicketPage"));

const CandidatePage = lazy(() => import("./features/recruiter/CandidatePage"));
const CandidatesPage = lazy(() => import("./features/recruiter/CandidatesPage"));
const HiringLandingPage = lazy(() => import("./features/hiring/HiringLandingPage"));
const HiringJoinPage = lazy(() => import("./features/hiring/HiringJoinPage"));
const RecruiterHomePage = lazy(() => import("./features/hiring/RecruiterHomePage"));
const HiringAdminPage = lazy(() => import("./features/hiring/HiringAdminPage"));
const RecruiterOnly = lazy(() => import("./features/hiring/components/RecruiterOnly"));
const JobsPage = lazy(() => import("./features/hiring/JobsPage"));
const JobFormPage = lazy(() => import("./features/hiring/JobFormPage"));
const IntrosPage = lazy(() => import("./features/hiring/IntrosPage"));

const PricingPage = lazy(() => import("./features/billing/PricingPage"));
const BillingPage = lazy(() => import("./features/billing/BillingPage"));

const LabsPage = lazy(() => import("./features/labs/LabsPage"));
const LabPage = lazy(() => import("./features/labs/LabPage"));
const LabRoomPage = lazy(() => import("./features/labs/RoomPage"));
const WorkdayPage = lazy(() => import("./features/labs/WorkdayPage"));
const FoundationsPage = lazy(() => import("./features/foundations/FoundationsPage"));
const FoundationTopicPage = lazy(() => import("./features/foundations/TopicPage"));
const SystemLabPage = lazy(() => import("./features/foundations/system-lab/SystemLabPage"));
const PublicMapPage = lazy(() => import("./features/system-map/pages/PublicMapPage"));
const ProjectMapPage = lazy(() => import("./features/system-map/pages/ProjectMapPage"));

const publicRoutes = [
  { path: "/", element: <Home /> },
  { path: "about", element: <About /> },
  { path: "contact", element: <Contact /> },
  { path: "privacy", element: <Privacy /> },
  { path: "terms", element: <Terms /> },
  { path: "pricing", element: <PricingPage /> },
  { path: "roadmaps", element: <RoadmapPage /> },
  { path: "posts/:id", element: <ReadMore /> },
  {
    path: "community",
    element: <CommunityLayout />,
    children: [
      { index: true, element: <CommunityOverviewPage /> },
      { path: "feed", element: <CommunityFeedPage /> },
      { path: "spaces", element: <CommunitySpacesPage /> },
      { path: "spaces/:spaceId", element: <CommunitySpacePage /> },
      { path: "people", element: <CommunityPeoplePage /> },
      { path: "leaderboard", element: <CommunityLeaderboardPage /> },
      { path: "events", element: <CommunityEventsPage /> },
      { path: "activity", element: <CommunityActivityPage /> },
      { path: "guidelines", element: <CommunityGuidelinesPage /> },
      { path: "*", element: redirect("/community") },
    ],
  },
  ...(FEATURES.hiring
    ? [
        { path: "hiring", element: <HiringLandingPage /> },
        { path: "hiring/join", element: <HiringJoinPage /> },
        { path: "hiring/home", element: <RecruiterHomePage /> },
      ]
    : []),
];

const authRoutes = [
  { element: <RequireGuest />, children: [{ path: "get-started", element: <GetStarted />, handle: { hideSearch: true } }] },
  { path: "oauth-success", element: <OAuthSuccess /> },
  { path: "forgot-password", element: <ForgotPassword />, handle: { hideSearch: true } },
  { path: "reset-password", element: <ResetPassword />, handle: { hideSearch: true } },
  { path: "unsubscribe", element: <Unsubscribe /> },
];

const shareRoutes = [
  { path: "verify/:publicId", element: <CertificatePage /> },
  { path: "evidence/:publicId", element: <EvidencePage /> },
  { path: "candidate/:username", element: <CandidatePage /> },
  { path: "map/:publicId", element: <PublicMapPage /> },
];

const learnRoutes = [
  { path: "learn", element: <LearnHomePage /> },
  { path: "learn/:trackId/:layerId", element: <LayerLearnPage /> },
  { path: "learn/:trackId/:layerId/:topicSlug", element: <LearnTopicPage />, handle: { reading: true } },
  { path: "learn/:trackId/:layerId/:topicSlug/lab", element: <LabPage />, handle: { appShell: true } },
];

const labRoutes = [
  { path: "labs", element: <LabsPage /> },
  { path: "labs/foundations", element: <FoundationsPage /> },
  { path: "labs/foundations/lab/:stageId", element: <SystemLabPage /> },
  { path: "labs/foundations/:slug", element: <FoundationTopicPage /> },
  { path: "labs/workday/:trackId/:layerId", element: <WorkdayPage /> },
  { path: "labs/:roomId", element: <LabRoomPage /> },
  { path: "foundations", element: redirect("/labs/foundations") },
  { path: "foundations/:slug", element: <FoundationRedirect /> },
  { path: "project-map", element: <ProjectMapPage /> },
  { path: "project-map/for/:ownerType/:ownerId", element: <ProjectMapPage /> },
];

const protectedRoutes = [
  ...learnRoutes,
  { path: "blogs", element: <Blogs /> },
  { path: "roadmaps/exam/:layerId", element: <ExamPage /> },
  { path: "voice-exam/:layerId", element: <VoiceExamPage /> },
  // The simulator lives in each layer's "Judgment case" tab in Labs.
  { path: "judgment", element: redirect(JUDGMENT_IN_LABS) },
  { path: "judgment/run/:runId", element: redirect(JUDGMENT_IN_LABS) },
  { path: "placement/:trackId", element: <PlacementPage /> },
  { path: "progress", element: <ProgressPage /> },
  { path: "fog", element: <FogPage /> },
  { path: "billing", element: <BillingPage /> },

  { path: "libs", element: <LibsPage /> },
  { path: "libs/:id", element: <BookDetailPage /> },
  { path: "admin/library", element: <AdminLibraryPage /> },

  { path: "coding-challenges", element: <CodingChallenges /> },
  { path: "coding-challenges/propose", element: <ProposeChallenge /> },
  { path: "coding-challenges/review", element: <ReviewProposals /> },
  { path: "coding-challenges/:id", element: <ChallengeArena /> },

  { path: "mentor", element: <Mentor />, handle: { appShell: true } },
  { path: "mentor/chat", element: redirect("/mentor") },
  { path: "ai-agent/*", element: redirect("/mentor") },

  { path: "capstone", element: <CapstonePage /> },
  { path: "capstone/admin", element: <CapstoneAdminPage /> },
  { path: "capstone/:trackId", element: <CapstonePage /> },

  { path: "teams", element: <TeamsHubPage /> },
  { path: "team", element: <TeamRedirect /> },
  { path: "team/admin", element: <TeamAdminPage /> },
  { path: "team/:teamId", element: <TeamPage /> },
  { path: "team/:teamId/ticket/:ref", element: <TicketPage /> },

  // With the hiring side on, the list is for hiring accounts only (the API agrees).
  ...(FEATURES.hiring
    ? [
        { path: "candidates", element: <RecruiterOnly><CandidatesPage /></RecruiterOnly> },
        { path: "hiring/jobs", element: <RecruiterOnly><JobsPage /></RecruiterOnly> },
        { path: "hiring/jobs/new", element: <RecruiterOnly><JobFormPage /></RecruiterOnly> },
        { path: "hiring/jobs/:id", element: <RecruiterOnly><JobFormPage /></RecruiterOnly> },
        { path: "hiring/intros", element: <RecruiterOnly><IntrosPage /></RecruiterOnly> },
      ]
    : FEATURES.candidates
      ? [{ path: "candidates", element: <CandidatesPage /> }]
      : []),
  ...(FEATURES.hiring ? [{ path: "hiring/admin", element: <HiringAdminPage /> }] : []),

  { path: "users/:username", element: <UserProfile /> },
  {
    path: "my-profile",
    element: <ProfileLayout />,
    children: [
      { index: true, element: <MyProfile /> },
      { path: "settings", element: <Settings /> },
      { path: "progress", element: <ProgressPage inProfile /> },
      { path: "placement", element: <PlacementPage inProfile /> },
      { path: "certificates", element: <Certificates /> },
      { path: "followers", element: <Followers /> },
      { path: "following", element: <Followers /> },
      { path: "add-blog", element: <AddBlog /> },
      { path: "edit-blog/:id", element: <EditBlog /> },
      { path: "chats", element: <Chats /> },
      { path: "notifications", element: <Notifications /> },
      { path: "favorites", element: <Favorites /> },
      { path: "favourites", element: redirect("/my-profile/favorites") },
      { path: "connected-accounts", element: <ConnectedAccounts /> },
      { path: "blocked", element: <BlockedUsers /> },
      ...(FEATURES.hiring ? [{ path: "intros", element: <IntroInbox /> }] : []),
    ],
  },
];

export const routes = [
  {
    element: <MainLayout />,
    errorElement: <RouteError />,
    children: [
      ...publicRoutes,
      ...authRoutes,
      ...shareRoutes,
      ...labRoutes,
      { element: <RequireAuth />, children: protectedRoutes },
    ],
  },
  { path: "*", element: <NotFound /> },
];

const router = typeof window !== "undefined" ? createBrowserRouter(routes) : null;

export default router;
