import { useEffect, useState } from "react";
import { Mic, Square } from "lucide-react";
import { PLACEMENT_COPY as COPY } from "@/constants/placement";

const BARS = 24;

/**
 * Preview stand-in for the voice-exam recorder: no microphone, just the look of
 * recording. The real flow reuses voice-exam's useRecorder and Whisper.
 */
export default function MockRecorder({ onDone, disabled }) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [levels, setLevels] = useState(() => Array(BARS).fill(0.1));

  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => {
      setSeconds((s) => s + 1);
      setLevels(Array.from({ length: BARS }, () => 0.15 + Math.random() * 0.85));
    }, 250);
    return () => clearInterval(id);
  }, [recording]);

  const toggle = () => {
    if (recording) {
      setRecording(false);
      onDone();
    } else {
      setSeconds(0);
      setRecording(true);
    }
  };

  const clock = `${Math.floor(seconds / 240)}:${String(Math.floor(seconds / 4) % 60).padStart(2, "0")}`;

  return (
    <div className="grid justify-items-center gap-4 py-2">
      <div className="flex h-10 w-full max-w-xs items-center gap-[3px]" aria-hidden="true">
        {levels.map((level, i) => (
          <span
            key={i}
            className={`w-full rounded-full transition-[height] duration-150 ${recording ? "bg-purple-400" : "bg-neutral-800"}`}
            style={{ height: `${Math.max(8, (recording ? level : 0.1) * 100)}%` }}
          />
        ))}
      </div>
      <button
        type="button"
        onClick={toggle}
        disabled={disabled}
        className={`grid size-16 place-items-center rounded-full transition-colors disabled:opacity-40 ${
          recording ? "bg-red-500 hover:bg-red-400" : "bg-purple-600 hover:bg-purple-500"
        }`}
        aria-label={recording ? COPY.stop : COPY.record}
      >
        {recording ? <Square size={20} fill="currentColor" className="text-white" /> : <Mic size={24} className="text-white" />}
      </button>
      <p className="text-xs tabular-nums text-neutral-400">{recording ? clock : COPY.record}</p>
    </div>
  );
}
