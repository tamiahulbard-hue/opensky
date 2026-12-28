const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { run } = require("../scripts/run-design-screens");
test("design screenshots release the Chromium profile only after the process exits", () => {
  let profile;
  const result = run(["mark-label"], {
    electron: "fixture",
    spawn: (file, args) => {
      profile = args[args.indexOf("--profile") + 1];
      assert(fs.existsSync(profile));
      assert.equal(file, "fixture");
      assert(args.includes("mark-label"));
      return { status: 0 };
    },
  });
  assert.equal(result, 0);
  assert(!fs.existsSync(profile));
});
test("failed screenshot launch also removes its temporary profile", () => {
  let profile;
  assert.throws(
    () =>
      run([], {
        electron: "fixture",
        spawn: (_file, args) => {
          profile = args[args.indexOf("--profile") + 1];
          return { error: Error("launch failed") };
        },
      }),
    /launch failed/,
  );
  assert(!fs.existsSync(profile));
});
