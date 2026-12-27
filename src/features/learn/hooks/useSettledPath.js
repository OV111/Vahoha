import { useEffect, useState } from "react";
import { loadTrackLayers } from "@/features/roadmap/hooks/useTrackLayers";
import { findTrack } from "@/features/learn/lib/tracks";

/**
 * The picked path, but only once its layers have loaded. Until then it stays on
 * the previous one, so switching never blanks the page. A failed load settles
 * too: the page then shows the error.
 */
export default function useSettledPath(picked) {
  const [settled, setSettled] = useState(picked);

  useEffect(() => {
    let current = true;
    const settle = () => current && setSettled(picked);
    const track = findTrack(picked);
    loadTrackLayers(track?.domain.id, track?.id).then(settle, settle);
    return () => {
      current = false;
    };
  }, [picked]);

  return settled;
}
