// Deterministic 16 kHz envelopes exercise endpointing, not speech recognition.
// The transcript oracle knows only the labelled fixture. No model or recording.
const { Speech } = require("../app/speech");
const { complete } = require("../app/complete");
const { LocalCommands, cleanTranscript } = require("../app/commands");
const { spokenStop } = require("../app/languages");
const { cases } = require("./chinese-cases");

function block(kind, tick, speech) {
  const bytes = Buffer.alloc(640);
  for (let i = 0; i < 320; i++) {
    const n = tick * 320 + i;
    let value = 0;
    if (kind.includes("fan")) value += 360 * Math.sin(n * 0.045);
    if (kind.includes("keys") && tick % 9 === 0 && i < 4) value += 8000;
    if (kind === "tap" && tick % 20 === 2) value += 1800;
    if (kind === "click" && i === 0) value += 18000;
    if (kind === "pulse" && tick % 11 === 1) value += 2300;
    if (kind === "hum") value += 245 * Math.sin(n * 0.02);
    if (kind === "hiss") value += ((n * 397) % 800) - 400;
    if (kind === "drift") value += 270 * Math.sin(tick * 0.07);
    if (speech) value += 2800 * Math.sin(n * 0.09);
    bytes.writeInt16LE(Math.round(value), i * 2);
  }
  return bytes;
}
async function trial(row, preview) {
  let now = 0,
    last = 0,
    previews = 0,
    starts = 0;
  // Age is measured at routing, independently of the audio clock.
  let age = 0;
  const commands = new LocalCommands(() => age);
  if (row.prior) commands.completed({ action: "scroll", dy: row.prior });
  age = row.age;
  const outputs = [];
  const clip = new Speech(
    () => {
      starts++;
    },
    (_audio, pending) => {
      const line = pending?.text ?? "";
      const step = commands.match(line, "zh");
      outputs.push(
        spokenStop(line)
          ? "stop"
          : step
            ? step.action + ":" + (step.text ?? step.dy)
            : "none",
      );
      last = now;
    },
    undefined,
    16000,
  );
  clip.useLocalTranscription(
    async () => {
      if (row.kind === "noise") return "";
      const first =
        row.kind === "correction" && now < row.endMs / 2 + row.pause * 10;
      return cleanTranscript(first ? row.text.split("，")[0] : row.text, "zh");
    },
    preview
      ? () => {
          previews++;
        }
      : undefined,
    (text) => complete(text, commands, "zh"),
  );
  const start = Math.floor(row.blocks / 2);
  const total = row.blocks + row.pause;
  for (let i = 0; i < total + 70; i++) {
    const voiced = i < total && (i < start || i >= start + row.pause);
    now += 20;
    clip.push(block(row.background, i, voiced));
    // Let the in-memory recognizer settle at each 20 ms boundary.
    if (clip.pending || clip.partialRequest) await new Promise(setImmediate);
  }
  clip.reset();
  const noise = row.kind === "noise";
  const pass = noise
    ? !starts && !outputs.length
    : outputs.length === 1 && outputs[0] === row.expected && last >= row.endMs;
  return {
    id: row.id,
    pass,
    previews,
    falseStart: noise && starts > 0,
    cut: !noise && (outputs.length !== 1 || last < row.endMs),
    delay: pass && !noise ? last - row.endMs : null,
  };
}
async function benchmark(preview) {
  const runs = [];
  for (const row of cases) runs.push(await trial(row, preview));
  const times = runs
    .map((r) => r.delay)
    .filter((t) => t !== null)
    .sort((a, b) => a - b);
  const quantile = (p) => times[Math.ceil(times.length * p) - 1] ?? null;
  return {
    preview,
    total: runs.length,
    passed: runs.filter((r) => r.pass).length,
    failures: runs.filter((r) => !r.pass).map((r) => r.id),
    falseStarts: runs.filter((r) => r.falseStart).length,
    cut: runs.filter((r) => r.cut).length,
    previews: runs.reduce((n, r) => n + r.previews, 0),
    endpointMs: {
      samples: times.length,
      p50: quantile(0.5),
      p95: quantile(0.95),
    },
  };
}
if (require.main === module)
  (async () => {
    for (const preview of [false, true]) {
      const result = await benchmark(preview);
      console.log(JSON.stringify(result));
      if (result.failures.length) process.exitCode = 1;
    }
  })();
module.exports = { benchmark };
