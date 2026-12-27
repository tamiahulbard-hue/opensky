// Read only the synthetic runner's counters. Elapsed time alone cannot
// establish eight hours of testing if the runner was asleep.
const { readFileSync } = require("node:fs");
const fields = [
  "rss",
  "heapUsed",
  "resources",
  "children",
  "queued",
  "handles",
];
function summarize(records) {
  const metrics = {};
  let elapsedMs = 0,
    cycles = 0,
    handleSamples = 0,
    gaps = 0,
    maxGapMs = 0,
    finished = false;
  const valid = (n) => Number.isSafeInteger(n) && n >= 0;
  for (const row of records) {
    if (finished || !valid(row.elapsedMs) || row.elapsedMs < elapsedMs)
      throw Error("Invalid soak timeline.");
    const gap = row.elapsedMs - elapsedMs;
    if (gap > 45000) gaps++;
    maxGapMs = Math.max(maxGapMs, gap);
    elapsedMs = row.elapsedMs;
    if (row.finished === true) {
      if (row.cycles !== cycles) throw Error("Invalid soak total.");
      finished = true;
      continue;
    }
    if (row.mode !== "simulated" || row.cycles !== cycles + 1)
      throw Error("Invalid soak sequence.");
    cycles++;
    for (const field of fields) {
      const value = row[field];
      if (field === "handles") {
        if (value === undefined) continue;
        handleSamples++;
      }
      if (!valid(value)) throw Error("Invalid soak metric: " + field);
      const entry = (metrics[field] ??= { first: value, peak: value });
      entry.last = value;
      entry.peak = Math.max(entry.peak, value);
    }
  }
  if (!cycles) throw Error("No soak samples.");
  return {
    mode: "simulated",
    cycles,
    handleSamples,
    elapsedMs,
    finished,
    gaps,
    maxGapMs,
    coverageComplete:
      finished && elapsedMs >= 8 * 3600000 && cycles >= 960 && gaps === 0,
    residualWork: metrics.children.peak > 0 || metrics.queued.peak > 0,
    ...metrics,
  };
}
if (require.main === module) {
  const rows = readFileSync(process.argv[2], "utf8")
    .trim()
    .split(/\r?\n/)
    .map((line) => JSON.parse(line));
  console.log(JSON.stringify(summarize(rows), null, 2));
}
module.exports = { summarize };
