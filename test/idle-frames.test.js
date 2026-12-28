const test = require("node:test");
const assert = require("node:assert/strict");
const { IdleFrames } = require("../app/idle-frames");
test("idle sampling sends changes, a five second refresh and the first frame on a new display", () => {
  const samples = new IdleFrames();
  assert(samples.accept("image", 1, 0));
  assert.equal(samples.accept("image", 1, 1000), false);
  assert.equal(samples.accept("image", 1, 4999), false);
  assert(samples.accept("image", 1, 5000));
  assert(samples.accept("changed", 1, 5001));
  assert(samples.accept("changed", 2, 5002));
  samples.clear();
  assert(samples.accept("changed", 2, 5003));
  assert.equal(samples.accept("", 2, 5004), false);
});
