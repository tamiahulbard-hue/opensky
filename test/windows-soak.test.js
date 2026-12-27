const test = require("node:test");
const assert = require("node:assert/strict");
const { summarize } = require("../scripts/windows-soak-report");
function sample(cycles, elapsedMs) {
  return {
    mode: "simulated",
    cycles,
    elapsedMs,
    rss: 1000 + cycles,
    heapUsed: 500,
    handles: 150 + cycles,
    resources: 1,
    children: 0,
    queued: 0,
  };
}
const hour = 3600000;
const finish = { finished: true, cycles: 960, elapsedMs: 8 * hour };
const full = Array.from({ length: 960 }, (_, i) => sample(i + 1, i * 30000));
test("soak evidence distinguishes a stopped clock, a partial run and eight hours of samples", () => {
  const done = summarize([...full, finish]);
  assert.equal(done.coverageComplete, true);
  assert.equal(done.maxGapMs, 30000);
  assert.deepEqual(done.handles, { first: 151, last: 1110, peak: 1110 });
  assert.equal(
    summarize([sample(1, 0), { ...sample(2, 30000), handles: undefined }])
      .handleSamples,
    1,
  );
  assert.deepEqual(done.rss, { first: 1001, last: 1960, peak: 1960 });
  assert.equal(summarize(full).coverageComplete, false);
  const interrupted = summarize([
    sample(1, 0),
    sample(2, 7 * hour),
    { ...finish, cycles: 2 },
  ]);
  assert.equal(interrupted.coverageComplete, false);
  assert.equal(interrupted.gaps, 2);
  assert.equal(interrupted.maxGapMs, 7 * hour);
  const paused = full.map((s, i) =>
    i === 0 ? s : { ...s, elapsedMs: s.elapsedMs + 90000 },
  );
  assert.equal(
    summarize([...paused, { ...finish, elapsedMs: 8 * hour + 90000 }])
      .coverageComplete,
    false,
  );
});
test("soak evidence detects leaked work, bad sequences and impossible metrics", () => {
  const run = [...full, finish];
  run[13] = { ...run[13], queued: 1, children: 2 };
  const result = summarize(run);
  assert.equal(result.queued.peak, 1);
  assert.equal(result.children.peak, 2);
  assert.equal(result.residualWork, true);
  for (const bad of [
    [],
    [finish],
    [sample(1, 0), sample(3, 60000)],
    [sample(1, 1), sample(2, 0)],
    [sample(1, 0), finish],
    [{ ...sample(1, 0), rss: -1 }],
    [...run, finish],
  ])
    assert.throws(() => summarize(bad));
});
