// Single source of spacing/sizing for every card type in the roadmap tree,
// so padding/gap/radius/width can't drift between LayerNode, SectionCard and
// SubtopicCard the way they had (bug: "card widths/heights inconsistent").
// One neutral family, darker at each level down. A card's state shows in its border and
// mark. Only the layer to work on now has its own fill, so it's the one card that stands out.
export const TREE_SURFACES = {
  layer: "bg-neutral-900",
  currentLayer: "bg-[#1f1433]",
  topic: "bg-neutral-950",
  lesson: "bg-black",
};

export const TREE_TOKENS = {
  // Widths are CSS variables set by RoadmapTree, so they can follow the screen size.
  subtopicWidth: "var(--tree-lesson)",
  subtopicMinHeight: 52, // title-only at rest; the description and badges reveal on hover
  cardGap: 12, // flow-layout gap between stacked cards — replaces the fixed CHILD_H slot
  cardRadius: "rounded-xl",
  cardPadding: "px-3.5 py-3",
  sectionWidth: "var(--tree-topic)",
  // "Completed" color: purple accents only (border/text/lines) on the same
  // neutral card background as every other state — no purple background fill.
  doneColor: "#7c3aed", // violet-600
  doneSpine: "linear-gradient(to bottom, #7c3aed, #5b21b6)", // violet-600 -> 800
};

// One badge per resource type, with a count when it repeats. Two "docs"
// badges side by side said nothing the first one didn't.
export const summarizeResourceTypes = (resources = []) => {
  const counts = new Map();
  for (const r of resources) counts.set(r.type, (counts.get(r.type) ?? 0) + 1);
  return [...counts].map(([type, count]) => ({ type, count }));
};

export const RESOURCE_BADGE_COLORS = {
  docs: "bg-sky-500/15 text-sky-300 border-sky-500/20",
  video: "bg-rose-500/15 text-rose-300 border-rose-500/20",
  article: "bg-amber-500/15 text-amber-300 border-amber-500/20",
  tool: "bg-emerald-500/15 text-emerald-300 border-emerald-500/20",
  course: "bg-violet-500/15 text-violet-300 border-violet-500/20",
  book: "bg-orange-500/15 text-orange-300 border-orange-500/20",
};
