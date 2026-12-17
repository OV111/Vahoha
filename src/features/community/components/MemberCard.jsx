import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import UserAvatar from "@/components/primitives/UserAvatar";
import { BUTTON, GHOST_BUTTON } from "@/features/community/lib/styles";
import { toggleFollow } from "@/features/profile/usersApi";

const MemberCard = ({ member }) => {
  const [following, setFollowing] = useState(member.isFollowing);
  const [saving, setSaving] = useState(false);

  const onFollow = async () => {
    setSaving(true);
    const res = await toggleFollow(member.username, following);
    setSaving(false);

    if (res.ok) setFollowing(!following);
    else toast.error("Couldn't update. Try again.");
  };

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0b0b0d] p-5">
      <Link to={`/users/${member.username}`} className="flex items-center gap-3">
        <UserAvatar src={member.picture} name={member.name} size="size-11" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-[#F7F7F8]">{member.name}</span>
          <span className="block truncate text-xs text-neutral-500">@{member.username}</span>
        </span>
      </Link>

      <p className="text-xs leading-5 text-[#A1A0AB]">
        {member.track ? `${member.track.title} · Layer ${member.layer}` : "No track yet"}
      </p>

      {member.bio && <p className="line-clamp-2 text-sm leading-6 text-[#D4D4DC]">{member.bio}</p>}

      {!member.isMe && (
        <button
          type="button"
          onClick={onFollow}
          disabled={saving}
          className={`${following ? GHOST_BUTTON : BUTTON} mt-auto justify-center`}
        >
          {following ? "Following" : "Follow"}
        </button>
      )}
    </div>
  );
};

export default MemberCard;
