import { useEffect, useRef } from "react";
import { toast } from "sonner";
import useServerStatusStore from "@/stores/useServerStatusStore";
import useAuthStore from "@/stores/useAuthStore";
import {
  SERVER_BACK,
  SERVER_CHECKING,
  SERVER_RECONNECTING,
  SERVER_REFRESH,
  SERVER_RETRY,
  SERVER_STATUS_COPY,
} from "@/constants/serverStatus";

// Failed checks in a row before the banner appears ("Reconnecting…"), and before it
// switches to the full message. Retries run at 3s, 6s, 12s…, so 4 is about 20 seconds.
const SHOW_AFTER = 2;
const ESCALATE_AFTER = 4;

/**
 * Speaks only when the outage can cost the user something: guests have nothing to
 * save, so they never see it (a failed action still shows its own toast). Offline and
 * maintenance are certain, so they show at once; "down" waits out short blips.
 */
export default function ServerBanner() {
  const { status, failures, checking, check, pageBlocked } = useServerStatusStore();
  const signedIn = useAuthStore((s) => s.auth || Boolean(s.sessionHint));
  const retrySession = useAuthStore((s) => s.retryNow);

  const confirmed = status === "offline" || status === "maintenance" || failures >= SHOW_AFTER;
  const visible = status !== "up" && signedIn && !pageBlocked && confirmed;
  const message =
    status === "down" && failures < ESCALATE_AFTER ? SERVER_RECONNECTING : SERVER_STATUS_COPY[status]?.banner;

  const wasShown = useRef(false);
  const previous = useRef(status);
  useEffect(() => {
    if (visible) wasShown.current = true;
  }, [visible]);

  useEffect(() => {
    const wasDown = previous.current !== "up";
    previous.current = status;
    if (status !== "up" || !wasDown) return;
    retrySession();
    // Only say "connected again" to someone who saw that it wasn't.
    if (!wasShown.current) return;
    wasShown.current = false;
    toast.success(SERVER_BACK, {
      id: "server-back",
      action: { label: SERVER_REFRESH, onClick: () => window.location.reload() },
    });
  }, [status, retrySession]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-60 flex justify-center px-4">
      {visible && (
        <div className="pointer-events-auto flex max-w-full items-center gap-3 rounded-full border border-amber-500/40 bg-[#0d0d0d] py-1.5 pr-1.5 pl-4 text-sm text-neutral-200 shadow-lg shadow-black/50">
          <span className="size-2 shrink-0 rounded-full bg-amber-400" aria-hidden="true" />
          <span>{message}</span>
          <button
            type="button"
            onClick={check}
            disabled={checking}
            className="min-h-11 shrink-0 cursor-pointer rounded-full px-4 text-sm font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-purple-400 disabled:cursor-wait disabled:opacity-60 sm:min-h-9"
          >
            {checking ? SERVER_CHECKING : SERVER_RETRY}
          </button>
        </div>
      )}
    </div>
  );
}
