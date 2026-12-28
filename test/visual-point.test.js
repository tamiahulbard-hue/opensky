const test = require("node:test");
const assert = require("node:assert/strict");
const { visualPoint } = require("../app/controls/visual-point");
test("visual pointing rechecks frame, display and cancellation without input", async () => {
  for (const reason of ["ok", "changed", "screen", "stop", "ambiguous"]) {
    const controller = new AbortController();
    let calls = 0,
      marks = 0,
      display = 1;
    const result = await visualPoint({
      label: "保存",
      signal: controller.signal,
      display: () => display,
      read: async () =>
        ++calls === 2 && reason === "changed" ? "new" : "frame",
      recognize: async () => {
        if (reason === "stop") controller.abort();
        if (reason === "screen") display = 2;
        return reason === "ambiguous" ? null : { x: 200, y: 300 };
      },
      mark: (step) => {
        marks++;
        assert.deepEqual(step, {
          action: "label",
          text: "保存",
          x: 200,
          y: 300,
        });
      },
    });
    assert.equal(result, reason === "ok");
    assert.equal(marks, reason === "ok" ? 1 : 0);
  }
});
