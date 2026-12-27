// Run the Windows handover tests' simulated desktop, never a native driver.
// Only stage names and numbers leave a trial, including on assertion failure.
const assert = require("node:assert/strict");
const os = require("node:os");
const { desktop } = require("./windows-desktop-fixture");

const nextTurn = () => new Promise(setImmediate);

async function correct(desk, mark) {
  // A delayed result for the first filter must not click after a correction.
  const client = desk.api.localVoice();
  const pending = Promise.withResolvers();
  desk.frame = "data:image/jpeg;base64,YWJj";
  desk.picture = () => {
    mark("capture");
    return desk.frame;
  };
  client.server = async () => "fixture";
  const click = (x) =>
    JSON.stringify({ steps: [{ action: "click", x, y: 500, effect: "none" }] });
  let calls = 0;
  client.complete = async (_, point, signal, options) => {
    if (options?.schema) return '{"kind":"do"}';
    mark("model");
    if (++calls === 1) return pending.promise;
    return calls === 2 ? click(500) : '{"answer":"Done"}';
  };
  let filter;
  desk.driver.click = (p) => {
    desk.sent.push(p);
    filter = p.x === 500 ? "selected" : "all";
    desk.frame = "data:image/jpeg;base64,ZGVm";
    mark("input");
  };
  client.speech.transcript = async () => {
    mark("transcript");
    return "只看英伟达的显卡";
  };
  const old = client.ask("查找所有显卡");
  await nextTurn();
  assert.equal(calls, 1);
  mark("correction");
  const current = client.ask("", Buffer.alloc(640));
  pending.resolve(click(300));
  await Promise.all([old, current]);
  assert.equal(filter, "selected");
  assert.deepEqual(desk.sent, [{ x: 500, y: 500 }]);
}

async function point(desk, mark, duplicate) {
  const target = {
    id: "one",
    role: "button",
    name: "刷新率",
    x: 240,
    y: 400,
    width: 80,
    height: 30,
  };
  desk.snapshot = () => {
    mark("snapshot");
    return {
      window: "editor",
      controls: duplicate
        ? [target, { ...target, id: "two", x: 500 }]
        : [target],
    };
  };
  desk.matches = ({ control }) => control.id === target.id;
  const pixels = [];
  desk.onMark = (_, pixel) => {
    mark("overlay");
    pixels.push(pixel);
  };
  assert.equal(await desk.api.point("指出刷新率按钮"), !duplicate);
  assert.deepEqual(pixels, duplicate ? [] : [{ x: 280, y: 415 }]);
  assert.deepEqual(desk.sent, []);
}

async function type(desk, mark, change) {
  desk.onType = () => {
    mark("input");
    if (change) desk.switchTo("chat");
  };
  const task = desk.api.act([{ action: "type", text: "42" }]);
  if (change) await assert.rejects(task, /target changed/);
  else await task;
  assert.equal(desk.asked, true);
  assert.deepEqual(
    desk.sent,
    [...(change ? "4" : "42")].map((c) => ["editor", c]),
  );
}

async function takeover(desk, mark) {
  desk.onAnswer = () => {
    mark("review");
    desk.down.add(0xe2);
    mark("takeover");
  };
  await assert.rejects(desk.api.act([{ action: "type", text: "42" }]));
  assert.equal(desk.asked, true);
  assert.deepEqual(desk.sent, []);
}

async function review(desk, mark, stop) {
  if (stop) {
    desk.onAnswer = () => {
      mark("review");
      desk.api.stop();
      mark("stop");
    };
  } else desk.answer = "deny";
  const task = desk.api.act([
    { action: "press", text: "enter", effect: "send" },
  ]);
  await assert.rejects(
    task,
    stop ? { name: "AbortError" } : /Action cancelled/,
  );
  assert.equal(desk.asked, true);
  assert.deepEqual(desk.sent, []);
}

const cases = [
  ["A-correct", correct],
  ["B-point", point],
  ["B-duplicate", point, true],
  ["C-type", type],
  ["C-switch", type, true],
  ["C-takeover", takeover],
  ["D-deny", review],
  ["D-stop", review, true],
];

function distribution(values) {
  if (!values.length) return null;
  const sorted = values.toSorted((a, b) => a - b);
  const rank = (p) => sorted[Math.ceil(p * sorted.length) - 1];
  return { p50: rank(0.5), p95: rank(0.95) };
}

async function trial(t, run, variant) {
  const desk = desktop(t);
  const timeline = [];
  const start = process.hrtime.bigint();
  function mark(stage) {
    const wallMs = Number(process.hrtime.bigint() - start) / 1e6;
    timeline.push({ stage, wallMs, virtualMs: desk.now });
  }
  try {
    desk.front = "editor";
    desk.barFocused = false;
    desk.onRead = () => mark("read");
    desk.onAnswer = () => mark("review");
    mark("start");
    await run(desk, mark, variant);
    mark("verified");
    return { passed: true, timeline };
  } catch (error) {
    mark("failed");
    return {
      passed: false,
      reason: error instanceof assert.AssertionError ? "outcome" : "exception",
      timeline,
    };
  } finally {
    try {
      desk.api.stop();
    } finally {
      desk.restoreClock();
    }
  }
}

async function baseline(t, { warmup = 5, groups = 3, runs = 30 } = {}) {
  const rows = [];
  for (const [id, run, variant] of cases) {
    const trials = [];
    let warmupFailures = 0;
    for (let i = 0; i < warmup; i++)
      if (!(await trial(t, run, variant)).passed) warmupFailures++;
    for (let group = 1; group <= groups; group++)
      for (let i = 0; i < runs; i++)
        trials.push({ group, ...(await trial(t, run, variant)) });
    const passed = trials.filter((r) => r.passed);
    // Report first occurrence offsets, not sums of overlapping operations.
    const firstMs = {};
    const stages = new Set(
      passed.flatMap((r) => r.timeline.map((e) => e.stage)),
    );
    for (const stage of stages) {
      if (stage === "start" || stage === "verified") continue;
      const samples = passed.flatMap((r) => {
        const e = r.timeline.find((e) => e.stage === stage);
        return e ? [e.wallMs] : [];
      });
      firstMs[stage] = { n: samples.length, ...distribution(samples) };
    }
    rows.push({
      id,
      warmupFailures,
      passed: passed.length,
      wallMs: distribution(passed.map((r) => r.timeline.at(-1).wallMs)),
      firstMs,
      trials,
    });
  }
  return {
    mode: "simulated-win32",
    host: process.platform,
    release: os.release(),
    arch: process.arch,
    node: process.version,
    version: require("../package.json").version,
    warmup,
    groups,
    runs,
    cases: rows,
  };
}

if (require.main === module) {
  const { mock } = require("node:test");
  baseline({ mock })
    .then((report) => {
      const trace = process.argv.includes("--trace");
      console.log(
        JSON.stringify(
          report,
          (key, value) => (key === "trials" && !trace ? undefined : value),
          trace ? 0 : 2,
        ),
      );
      if (
        report.cases.some(
          (r) => r.warmupFailures || r.passed !== r.trials.length,
        )
      )
        process.exitCode = 1;
    })
    .catch(() => {
      console.error("Windows baseline could not run.");
      process.exitCode = 1;
    });
}

module.exports = { baseline, distribution };
