const test = require("node:test");
const assert = require("node:assert/strict");
const { inventory } = require("../scripts/windows-cases");
const { summarize } = require("../scripts/windows-ocr");
test("the Windows inventory keeps planned cases distinct and never claims an execution", () => {
  const rows = inventory();
  assert.equal(rows.length, 520);
  assert.equal(new Set(rows.map((r) => r.id)).size, 520);
  assert.equal(
    new Set(rows.map((r) => JSON.stringify([r.setup, r.action]))).size,
    520,
  );
  const groups = Object.groupBy(rows, (r) => r.id.split("-")[0]);
  for (const [prefix, count] of Object.entries({
    IN: 50,
    AP: 30,
    BR: 50,
    EX: 30,
    ST: 30,
    OF: 50,
    DP: 30,
    TK: 50,
    CT: 50,
    ER: 50,
    ZH: 100,
  })) {
    assert.equal(groups[prefix].length, count);
  }
  for (const row of rows) {
    assert.equal(row.status, "待核验");
    assert(
      Object.values(row).every(
        (value) => typeof value === "string" && value.trim(),
      ),
    );
  }
});
test("OCR scoring requires each label, theme and size exactly once", () => {
  const samples = [];
  for (const { id } of require("../scripts/windows-ocr.json"))
    for (const dark of [true, false])
      for (const size of [12, 20, 32])
        samples.push({ id, dark, size, hit: !dark, ms: 3 });
  const result = summarize(samples);
  assert.equal(result.syntheticControls.matches, 12);
  assert.equal(result.windowsOcr[0].dark, 0);
  assert.equal(result.windowsOcr[0].light, 12);
  assert.throws(() => summarize(samples.slice(1)));
  assert.throws(() => summarize([...samples, samples[0]]));
});
