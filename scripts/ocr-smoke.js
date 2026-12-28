// Real local OCR on the fixed synthetic PNGs through the application's
// decoder, bounded queue and matcher. No desktop capture or input.
const { app } = require("electron");
const { join } = require("node:path");
const fs = require("node:fs");
const { readWords, matchLabel, closeLabelWorker } = require("../app/pointing");
const cases = require("./windows-ocr.json");
app.setPath("userData", process.argv[2]);
app.commandLine.appendSwitch("disable-background-networking");
async function run() {
  await app.whenReady();
  if (process.platform !== "win32")
    throw Error("This fixture requires Windows.");
  const rows = [];
  try {
    for (const { id, text } of cases)
      for (const size of [12, 20, 32])
        for (const dark of [0, 1]) {
          const frame =
            "data:image/png;base64," +
            fs
              .readFileSync(
                join(
                  __dirname,
                  "../coverage/synthetic-ocr",
                  id + "-" + size + "-" + dark + ".png",
                ),
              )
              .toString("base64");
          const start = performance.now();
          const result = await readWords(frame);
          const point =
            result &&
            matchLabel(
              result.words,
              text,
              result.width,
              result.height,
              result.backend,
            );
          if (
            point &&
            !(
              point.x >= 0 &&
              point.x <= 1000 &&
              point.y >= 0 &&
              point.y <= 1000
            )
          )
            throw Error("Point outside image.");
          rows.push({
            id,
            size,
            dark,
            hit: !!point,
            point,
            ms: Math.round(performance.now() - start),
            available: result?.backend === "windows",
          });
        }
    const report = {
      samples: rows.length,
      coldMs: rows[0].ms,
      warmMeanMs: Math.round(
        rows.slice(1).reduce((n, r) => n + r.ms, 0) / (rows.length - 1),
      ),
      sizes: [12, 20, 32].map((size) => ({
        size,
        hits: rows.filter((r) => r.size === size && r.hit).length,
        total: rows.filter((r) => r.size === size).length,
      })),
      unavailable: rows.filter((r) => !r.available).length,
    };
    fs.writeFileSync(
      join(__dirname, "../coverage/windows-ocr-production.json"),
      JSON.stringify({ report, rows }, null, 2) + "\n",
    );
    console.log(JSON.stringify(report));
    if (report.unavailable)
      throw Error("Native OCR was unavailable for part of the corpus.");
  } finally {
    closeLabelWorker();
    app.quit();
  }
}
run().catch((e) => {
  console.error(e.message);
  app.exit(1);
});
