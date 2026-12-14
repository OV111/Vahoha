import { Bone } from "@/components/feedback/Skeleton";
import { useState } from "react";
import useProfileStore from "@/stores/useProfileStore";
import useNotificationStore from "@/stores/useNotificationStore";
import { Link } from "react-router-dom";
import { SIGN_IN_PATH } from "@/constants/site";
import { SURFACE } from "@/components/primitives/styles";
import { avatarUrl } from "@/utils/cloudinary";

export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400";

export const DropdownPanel = ({ open, id, className = "", children }) => (
  <div
    id={id}
    aria-hidden={!open}
    className={`absolute top-full z-40 origin-top overflow-hidden ${SURFACE} transition-[opacity,translate,scale,visibility] duration-[180ms] ease-out motion-reduce:transition-none ${
      open ? "visible translate-y-0 scale-100 opacity-100" : "pointer-events-none invisible -translate-y-1.5 scale-[0.97] opacity-0"
    } ${className}`}
  >
    {children}
  </div>
);

export const GuestActions = ({ fullWidth = false, className = "" }) => (
  <div className={`flex items-center gap-3 ${className}`}>
    <Link
      to={SIGN_IN_PATH}
      className={`font-medium text-gray-100 transition hover:text-purple-500 ${
        fullWidth
          ? "flex min-h-11 flex-1 items-center justify-center rounded-md border border-white/20 text-center text-base"
          : "py-1.5 text-sm"
      }`}
    >
      Sign in
    </Link>
  </div>
);

const initials = (user) =>
  `${user?.firstName?.[0] ?? ""}${user?.lastName?.[0] ?? ""}`.toUpperCase();

export const AvatarPlaceholder = ({ className = "" }) => (
  <Bone as="span" className={`my-1 block h-7 w-7 shrink-0 rounded-full ${className}`} />
);

export const AvatarImage = ({ inDropdown = false }) => {
  const user = useProfileStore((s) => s.user);
  const profileImage = useProfileStore((s) => s.stats?.profileImage);
  const src = profileImage ? avatarUrl(profileImage, 64) : null;
  const [failedSrc, setFailedSrc] = useState(null);
  const [loadedSrc, setLoadedSrc] = useState(null);

  if (!user) return <AvatarPlaceholder />;

  return (
    <div
      className={`relative my-1 flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border ${
        inDropdown ? "border-gray-600" : "border-white/50"
      }`}
    >
      {src && failedSrc !== src ? (
        <img
          src={src}
          alt=""
          width={28}
          height={28}
          decoding="async"
          onLoad={() => setLoadedSrc(src)}
          onError={() => setFailedSrc(src)}
          className={`h-full w-full rounded-full bg-white/10 object-cover transition-opacity duration-200 ${
            loadedSrc === src ? "opacity-100" : "opacity-0"
          }`}
        />
      ) : (
        <span
          className={`flex h-full w-full items-center justify-center rounded-full text-sm font-semibold text-white ${
            inDropdown ? "bg-purple-600" : "bg-white/20"
          }`}
        >
          {initials(user)}
        </span>
      )}
    </div>
  );
};

export const UserSummary = ({ inDropdown = false, className = "" }) => {
  const user = useProfileStore((s) => s.user);

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <AvatarImage inDropdown={inDropdown} />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-gray-100">
          {user?.firstName} {user?.lastName}
        </p>
        {user?.username && (
          <p className="truncate text-xs text-gray-400" title={`@${user.username}`}>
            @{user.username}
          </p>
        )}
      </div>
    </div>
  );
};

export function UnreadBadge({ dot = false, className = "" }) {
  const unread = useNotificationStore((s) => s.unreadCount);
  if (unread <= 0) return null;
  const label = `${unread} unread notification${unread === 1 ? "" : "s"}`;
  if (dot) {
    return (
      <span
        role="status"
        aria-label={label}
        className={`absolute -top-0.5 -right-0.5 size-3 rounded-full border-2 border-black bg-purple-600 ${className}`}
      />
    );
  }
  return (
    <span
      role="status"
      aria-label={label}
      className={`ml-auto min-w-5 rounded-full bg-purple-600 px-1.5 py-0.5 text-center text-[11px] leading-none font-semibold text-white ${className}`}
    >
      {unread > 99 ? "99+" : unread}
    </span>
  );
}
