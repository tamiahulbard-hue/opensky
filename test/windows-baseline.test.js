const test = require("node:test");
const assert = require("node:assert/strict");
const { baseline, distribution } = require("../scripts/windows-baseline");

test("report nearest ranks without mutating samples or inventing missing values", () => {
  const times = Array.from({ length: 20 }, (_, i) => 20 - i);
  assert.deepEqual(distribution(times), { p50: 10, p95: 19 });
  assert.equal(times[0], 20);
  assert.equal(distribution([]), null);
});

test("measure the four Windows scenarios without private content or a leaked clock", async (t) => {
  const clock = performance.now;
  const report = await baseline(t, { warmup: 1, groups: 2, runs: 2 });
  assert.equal(performance.now, clock);
  assert.deepEqual(
    report.cases.map((c) => c.id),
    [
      "A-correct",
      "B-point",
      "B-duplicate",
      "C-type",
      "C-switch",
      "C-takeover",
      "D-deny",
      "D-stop",
    ],
  );
  for (const row of report.cases) {
    assert.equal(row.passed, 4, row.id);
    assert.equal(row.trials.length, 4);
    assert.equal(row.trials[2].group, 2);
    assert.ok(row.wallMs.p95 >= row.wallMs.p50);
    for (const { timeline } of row.trials) {
      assert.equal(timeline[0].stage, "start");
      assert.equal(timeline.at(-1).stage, "verified");
      for (const [i, point] of timeline.entries()) {
        assert.ok(point.wallMs >= (timeline[i - 1]?.wallMs ?? 0));
        assert.ok(point.virtualMs >= (timeline[i - 1]?.virtualMs ?? 0));
      }
    }
  }
  assert.doesNotMatch(JSON.stringify(report), /base64|刷新率|显卡|editor|chat/);
  const [a, b, duplicate, typed, switched, takeover, denied, stopped] =
    report.cases;
  assert.equal(a.firstMs.correction.n, 4);
  assert.equal(b.firstMs.overlay.n, 4);
  assert.equal(typed.firstMs.input.n, 4);
  assert.equal(switched.firstMs.input.n, 4);
  assert.equal(takeover.firstMs.takeover.n, 4);
  assert.equal(stopped.firstMs.stop.n, 4);
  for (const row of [duplicate, takeover, denied, stopped])
    assert.equal(row.firstMs.input, undefined);
});
