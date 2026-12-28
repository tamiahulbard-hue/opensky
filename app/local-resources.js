const { availableParallelism } = require("node:os");
// Leave CPU capacity for the foreground app and desktop input. This is a
// resource bound, not a promise about model speed on a particular machine.
function localThreads(kind, cores = availableParallelism()) {
  if (!Number.isInteger(cores) || cores < 1) cores = 1;
  const budget = Math.max(2, cores - 2);
  const speech = Math.min(4, Math.max(1, Math.floor(budget / 3)));
  return kind === "speech" ? speech : Math.min(8, budget - speech);
}
module.exports = { localThreads };
