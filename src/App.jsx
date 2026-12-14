import { Suspense, useEffect } from "react";
import { RouterProvider } from "react-router-dom";
import { toast } from "sonner";
import "./index.css";
import router from "./router";
import LoadingSuspense from "@/components/feedback/LoadingSuspense";
import AppToaster from "@/components/feedback/AppToaster";
import useBlogInteractionsStore from "@/features/blogs/useBlogInteractionsStore";
import { setPlanRequiredHandler, setViewOnlyHandler } from "@/lib/session";
import { signInPathFor } from "@/features/auth/lib/nextPath";
import useAuthStore from "@/stores/useAuthStore";
import useNotificationStore from "@/stores/useNotificationStore";
import useProfileStore from "@/stores/useProfileStore";

// The server decides; this only explains the decision. A fixed toast id, so a
// burst of refused requests shows one toast, not a stack.
setPlanRequiredHandler(({ message }) => {
  toast(message ?? "This feature is part of Pro.", {
    id: "plan-required",
    action: { label: "See Pro", onClick: () => router.navigate("/pricing") },
  });
});

// A hiring account pressed something on the learner side: one calm explanation,
// whatever button it was (the specific buttons are disabled too, this is the net).
setViewOnlyHandler(({ message }) => {
  toast(message ?? "Hiring accounts can view this, not take part.", { id: "recruiter-view-only" });
});

// Every sign-in, sign-out or account switch starts from empty user data.
const syncUserData = (signedIn) => {
  const notifications = useNotificationStore.getState();
  useBlogInteractionsStore.getState().reset();
  useProfileStore.getState().clearProfile();
  notifications.clearNotifications();

  if (!signedIn) {
    notifications.disconnectWs();
    return;
  }
  notifications.connectWs();
  notifications.loadNotifications();
  useBlogInteractionsStore.getState().fetchInteractions();
  useProfileStore.getState().fetchProfile();
};

const App = () => {
  const auth = useAuthStore((s) => s.auth);
  const session = useAuthStore((s) => s.session);
  const expiredAt = useAuthStore((s) => s.expiredAt);

  useEffect(() => {
    useAuthStore.getState().init();
  }, []);

  useEffect(() => {
    if (!expiredAt) return;
    toast.error("Your session expired. Please sign in again.");
    router.navigate(signInPathFor(router.state.location));
  }, [expiredAt]);

  useEffect(() => {
    syncUserData(auth);
  }, [auth, session]);

  return (
    <>
      <AppToaster />
      <Suspense fallback={<LoadingSuspense />}>
        <RouterProvider router={router} />
      </Suspense>
    </>
  );
};
export default App;
