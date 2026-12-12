const ofKinds = (nodes, kinds, used) => nodes.filter((n) => kinds.includes(n.kind) && !used.has(n.id));

const wired = (graph, a, b) => graph.edges.some((e) => (e.source === a && e.target === b) || (e.source === b && e.target === a));

function wiredPair(caseDef, graph) {
  const [from, to] = caseDef.wire;
  for (const a of ofKinds(graph.nodes, caseDef.roles[from].kinds, new Set())) {
    const b = ofKinds(graph.nodes, caseDef.roles[to].kinds, new Set([a.id])).find((n) => wired(graph, a.id, n.id));
    if (b) return { [from]: a, [to]: b };
  }
  return {};
}

export function bindRoles(caseDef, graph) {
  if (caseDef.lens !== graph.lens) return null;
  const binding = caseDef.wire ? wiredPair(caseDef, graph) : {};
  const used = new Set(Object.values(binding).map((n) => n.id));

  for (const [role, def] of Object.entries(caseDef.roles)) {
    if (binding[role]) continue;
    const node = ofKinds(graph.nodes, def.kinds, used)[0];
    if (!node) {
      if (def.optional) continue;
      return null;
    }
    binding[role] = node;
    used.add(node.id);
  }
  return Object.fromEntries(Object.entries(binding).map(([role, n]) => [role, { id: n.id, title: n.title }]));
}

export const fill = (text, binding) => text.replace(/\{(\w+)\}/g, (match, role) => binding[role]?.title ?? match);

export function currentEvent(caseDef, run) {
  const step = caseDef.steps[run.step];
  return step?.events.find((e) => (e.requires ?? []).every((f) => run.flags.includes(f))) ?? null;
}

export const optionsFor = (event, binding) => event.options.filter((o) => (o.needs ?? []).every((role) => binding[role]));

export function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const highlightFor = (event, binding) =>
  Object.fromEntries(Object.entries(event.highlight).filter(([role]) => binding[role]).map(([role, state]) => [binding[role].id, state]));

export const applyChoice = (run, option) => ({
  step: run.step + 1,
  flags: [...new Set([...run.flags, ...(option.flags ?? [])])],
});
