import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import SideBar from "./SideBar";
import LoadingSuspense from "@/components/feedback/LoadingSuspense";

/**
 * Shared frame for every /my-profile page. The sidebar mounts once, so moving
 * between pages doesn't remount it or refetch its badge, and a page that is
 * still loading its code only blanks this area, not the whole screen.
 */
export default function ProfileLayout() {
  return (
    <div className="flex min-h-dvh">
      <SideBar />
      <div className="min-w-0 flex-1">
        <Suspense
          fallback={
            <div className="flex min-h-[60vh]">
              <LoadingSuspense fill />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </div>
    </div>
  );
}
