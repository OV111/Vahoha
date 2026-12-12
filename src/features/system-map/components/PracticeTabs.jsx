import { useState } from "react";
import UnderstandingCheck from "./UnderstandingCheck";
import CasePanel from "./CasePanel";
import { PRACTICE_TABS } from "@/constants/projectMapCases";

export default function PracticeTabs({ mapId, onFocus, onHighlight }) {
  const [tab, setTab] = useState(PRACTICE_TABS[0].id);

  return (
    <div>
      <div role="tablist" aria-label="Practise with your map" className="mb-3 flex gap-1 rounded-xl border border-neutral-800 bg-neutral-950 p-1 sm:w-fit">
        {PRACTICE_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`practice-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`practice-panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`min-h-11 flex-1 cursor-pointer rounded-lg px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-purple-400 sm:flex-none ${
              tab === t.id ? "bg-neutral-800 text-white" : "text-neutral-400 hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id="practice-panel-explain" aria-labelledby="practice-tab-explain" hidden={tab !== "explain"}>
        <UnderstandingCheck mapId={mapId} onFocus={onFocus} />
      </div>
      <div role="tabpanel" id="practice-panel-cases" aria-labelledby="practice-tab-cases" hidden={tab !== "cases"}>
        <CasePanel mapId={mapId} active={tab === "cases"} onHighlight={onHighlight} />
      </div>
    </div>
  );
}
