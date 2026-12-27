const { execFileSync } = require("node:child_process");
const path = require("node:path");
const assert = require("node:assert/strict");
const { controlMap, findLabel } = require("../app/controls/map");
const cases = require("./windows-ocr.json");
const { distribution } = require("./windows-baseline");
function summarize(samples) {
  const ids = new Set();
  for (const { id, size, dark, hit, ms } of samples) {
    assert(cases.some((c) => c.id === id));
    assert(
      [12, 20, 32].includes(size) &&
        typeof dark === "boolean" &&
        typeof hit === "boolean",
    );
    assert(Number.isFinite(ms) && ms >= 0);
    ids.add([id, size, dark].join("-"));
  }
  assert.equal(ids.size, cases.length * 6);
  assert.equal(samples.length, ids.size);
  let matches = 0;
  const controls = cases.map(({ id, text }, i) => ({
    id: String(id),
    name: text,
    x: 0,
    y: i * 40,
    width: 300,
    height: 35,
    role: "button",
  }));
  const items = controlMap(
    { window: "fixture", controls },
    { x: 0, y: 0, width: 360, height: 600 },
    true,
  );
  for (const sample of cases)
    if (
      findLabel(items, { label: sample.text })?.target.control.id ===
      String(sample.id)
    )
      matches++;
  return {
    syntheticControls: { matches, total: cases.length },
    windowsOcr: [12, 20, 32].map((size) => {
      const rows = samples.filter((s) => s.size === size);
      const score = (dark) =>
        rows.filter((s) => s.dark === dark && s.hit).length;
      return {
        size,
        light: score(false),
        dark: score(true),
        perTheme: cases.length,
        ms: distribution(rows.map((s) => s.ms)),
      };
    }),
  };
}
if (require.main === module) {
  if (process.platform !== "win32")
    throw Error("Windows OCR requires Windows.");
  const result = execFileSync(
    path.join(
      process.env.SystemRoot,
      "System32",
      "WindowsPowerShell",
      "v1.0",
      "powershell.exe",
    ),
    [
      "-NoProfile",
      "-ExecutionPolicy",
      "RemoteSigned",
      "-File",
      path.join(__dirname, "windows-ocr.ps1"),
    ],
    { encoding: "utf8", windowsHide: true, timeout: 120000 },
  );
  const rows = result
    .trim()
    .split(/\r?\n/)
    .map((line) => JSON.parse(line));
  console.log(JSON.stringify(summarize(rows)));
}
module.exports = { summarize };
