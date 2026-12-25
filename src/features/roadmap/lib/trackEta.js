const WEEKS_PER_MONTH = 52 / 12;
const MONTHS_FROM_WEEKS = 13;

// "2–3 weeks", "1.5 weeks" or "3-5 days" as [low, high] in weeks; null if it isn't one of those.
const parseWeeks = (text) => {
  const match = /^([\d.]+)(?:\s*[–-]\s*([\d.]+))?\s*(day|week)s?$/.exec(text?.trim() ?? "");
  if (!match) return null;
  const [, low, high = low, unit] = match;
  const perWeek = unit === "day" ? 7 : 1;
  return [low / perWeek, high / perWeek];
};

/**
 * How long a whole track takes: the sum of its layers' own estimates, so the total
 * always agrees with the layer cards. Null if any layer has no readable estimate.
 */
export const trackEta = (layers) => {
  const weeks = layers.map((layer) => parseWeeks(layer.estimatedTime));
  if (weeks.length === 0 || weeks.includes(null)) return null;
  const sum = (i) => weeks.reduce((total, range) => total + range[i], 0);
  const inMonths = sum(1) >= MONTHS_FROM_WEEKS;
  const [low, high] = [sum(0), sum(1)].map((w) => Math.max(1, Math.round(inMonths ? w / WEEKS_PER_MONTH : w)));
  const unit = `${inMonths ? "month" : "week"}${high === 1 ? "" : "s"}`;
  return `~${low === high ? high : `${low}–${high}`} ${unit}`;
};
