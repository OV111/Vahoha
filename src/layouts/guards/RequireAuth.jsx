import { Navigate, Outlet, useLocation } from "react-router-dom";
import LoadingSuspense from "@/components/feedback/LoadingSuspense";
import ServerDown from "@/components/screens/ServerDown";
import useAuthStore from "@/stores/useAuthStore";
import { signInPathFor } from "@/features/auth/lib/nextPath";

const RequireAuth = () => {
  const auth = useAuthStore((s) => s.auth);
  const isLoading = useAuthStore((s) => s.isLoading);
  const sessionHint = useAuthStore((s) => s.sessionHint);
  const location = useLocation();

  if (isLoading) return <LoadingSuspense />;
  // A hint that survived the check means the server never answered, not that the session is gone.
  if (!auth && sessionHint) return <ServerDown />;
  if (!auth) return <Navigate to={signInPathFor(location)} replace />;

  return <Outlet />;
};

export default RequireAuth;
