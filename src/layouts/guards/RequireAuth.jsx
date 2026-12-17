import { Navigate, Outlet } from "react-router-dom";
import LoadingSuspense from "@/components/feedback/LoadingSuspense";
import ServerDown from "@/components/screens/ServerDown";
import useAuthStore from "@/stores/useAuthStore";
import { DEVELOPER_SIGNUP_PATH } from "@/constants/site";

const RequireAuth = () => {
  const auth = useAuthStore((s) => s.auth);
  const isLoading = useAuthStore((s) => s.isLoading);
  const sessionHint = useAuthStore((s) => s.sessionHint);

  if (isLoading) return <LoadingSuspense />;
  // A hint that survived the check means the server never answered, not that the session is gone.
  if (!auth && sessionHint) return <ServerDown />;
  if (!auth) return <Navigate to={DEVELOPER_SIGNUP_PATH} replace />;

  return <Outlet />;
};

export default RequireAuth;
