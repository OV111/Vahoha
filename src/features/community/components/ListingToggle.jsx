import { useState } from "react";
import { toast } from "sonner";
import { setListing } from "@/features/community/lib/communityApi";
import { BUTTON, CARD, GHOST_BUTTON } from "@/features/community/lib/styles";

const ListingToggle = ({ listed }) => {
  const [saving, setSaving] = useState(false);

  const toggle = async () => {
    setSaving(true);
    try {
      await setListing(!listed);
      toast.success(listed ? "You're no longer listed." : "You're now listed in People and the leaderboard.");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`${CARD} flex flex-wrap items-center justify-between gap-4`}>
      <div>
        <p className="text-sm font-medium text-[#F7F7F8]">
          {listed ? "You're listed" : "Show me in People and the leaderboard"}
        </p>
        <p className="mt-1 text-sm leading-6 text-[#A1A0AB]">
          Other signed-in members see your name, track and layer. You can turn this off any time.
        </p>
      </div>
      <button type="button" onClick={toggle} disabled={saving} className={listed ? GHOST_BUTTON : BUTTON}>
        {listed ? "Hide me" : "List me"}
      </button>
    </div>
  );
};

export default ListingToggle;
