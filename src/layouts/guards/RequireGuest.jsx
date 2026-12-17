import { Navigate, Outlet } from "react-router-dom";
import LoadingSuspense from "@/components/feedback/LoadingSuspense";
import useAuthStore from "@/stores/useAuthStore";

const RequireGuest = () => {
  const auth = useAuthStore((s) => s.auth);
  const isLoading = useAuthStore((s) => s.isLoading);

  if (isLoading) return <LoadingSuspense />;
  if (auth) return <Navigate to="/" replace />;

  return <Outlet />;
};

export default RequireGuest;
