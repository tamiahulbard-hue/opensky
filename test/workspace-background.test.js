const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { runInNewContext } = require("node:vm");
test("workspace background stops repainting after a transition and respects reduced motion", () => {
  for (const reduced of [false, true]) {
    let renders = 0;
    const frames = [],
      events = {};
    const context = {
      setTransform() {
        renders++;
      },
      fillRect() {},
      beginPath() {},
      arc() {},
      fill() {},
      moveTo() {},
      lineTo() {},
      stroke() {},
    };
    const canvas = { width: 0, getContext: () => context };
    const out = { exports: {} };
    runInNewContext(
      fs.readFileSync(require.resolve("../app/sky"), "utf8") +
        "\nmodule.exports=Sky;",
      {
        module: out,
        document: {
          hidden: false,
          documentElement: {},
          addEventListener: (event, cb) => (events[event] = cb),
        },
        getComputedStyle: () => ({
          getPropertyValue: (name) =>
            name === "--motion-move" ? "400ms" : "#ffffff",
        }),
        devicePixelRatio: 1,
        matchMedia: () => ({ matches: reduced }),
        performance: { now: () => 0 },
        requestAnimationFrame: (cb) => {
          frames.push(cb);
          return frames.length;
        },
        cancelAnimationFrame() {},
      },
    );
    const sky = new out.exports(canvas);
    sky.climb(1);
    const first = frames.shift();
    first(reduced ? 0 : 400);
    assert.equal(sky.height, 1);
    assert.equal(frames.length, 0);
    assert.equal(renders, 1);
  }
});
