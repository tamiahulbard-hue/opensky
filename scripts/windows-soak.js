// Keep one simulated Windows app alive across work, lock, network failure
// and idle phases. No external requests, actual desktop or model.
const { mock } = require("node:test");
const assert = require("node:assert/strict");
const { setTimeout: wait } = require("node:timers/promises");
const { desktop } = require("./windows-desktop-fixture");

function counter() {
  if (process.platform !== "win32") return () => undefined;
  const kernel = require("koffi").load("kernel32.dll");
  const current = kernel.func("void* __stdcall GetCurrentProcess()");
  const read = kernel.func(
    "int __stdcall GetProcessHandleCount(void*, _Out_ uint32_t*)",
  );
  return () => {
    const result = [0];
    if (!read(current(), result)) throw Error("Cannot read runner handles.");
    return result[0];
  };
}

async function cycle(desk) {
  desk.front = "editor";
  desk.barFocused = false;
  desk.sent.length = 0;
  desk.ended.length = 0;
  await desk.api.command("输入：测试");
  assert.deepEqual(desk.sent, [
    ["editor", "测"],
    ["editor", "试"],
  ]);
  const client = desk.api.liveVideo();
  let late;
  desk.onMedia = (_, send) => {
    late = send;
  };
  const frame = client.frame(true, false);
  await new Promise(setImmediate);
  assert.equal(desk.api.queued(), 1);
  desk.powerMonitor.emit("lock-screen");
  desk.powerMonitor.emit("suspend");
  desk.powerMonitor.emit("resume");
  late("stale");
  assert.equal(await frame, "");
  await desk.api.command("type stale");
  desk.powerMonitor.emit("unlock-screen");
  await desk.api.carry();
  assert.equal(desk.sent.length, 2);
  assert.equal(desk.api.queued(), 0);
  assert.equal(desk.api.voice, false);
  desk.onMedia = undefined;
  const offline = desk.api.localVoice();
  let attempts = 0;
  offline.server = async () => {
    attempts++;
    throw Error("offline");
  };
  desk.picture = () => "data:image/jpeg;base64,YWJj";
  await offline
    .ask("describe the sample")
    .catch((error) => assert.match(error.message, /offline/));
  assert.equal(attempts, 1);
  desk.api.stop();
  assert.equal(offline.closed, true);
  assert.equal(desk.sent.length, 2);
  assert.equal(desk.api.queued(), 0);
}

async function soak({
  duration = 8 * 3600000,
  interval = 30000,
  report = console.log,
} = {}) {
  const handles = counter();
  const desk = desktop({ mock });
  const start = process.hrtime.bigint();
  const elapsed = () => Number(process.hrtime.bigint() - start) / 1e6;
  let cycles = 0;
  try {
    do {
      await cycle(desk);
      cycles++;
      const { rss, heapUsed } = process.memoryUsage();
      const resources = process.getActiveResourcesInfo();
      report(
        JSON.stringify({
          mode: "simulated",
          cycles,
          elapsedMs: Math.round(elapsed()),
          rss,
          heapUsed,
          handles: handles(),
          resources: resources.length,
          children: resources.filter((name) => name === "ProcessWrap").length,
          queued: desk.api.queued(),
        }),
      );
      if (elapsed() >= duration) break;
      // Keep a regular cadence. Never replay missed cycles after sleep.
      const next = Math.min(
        duration,
        (Math.floor(elapsed() / interval) + 1) * interval,
      );
      while (elapsed() < next) await wait(Math.ceil(next - elapsed()));
    } while (elapsed() < duration);
    report(
      JSON.stringify({
        finished: true,
        cycles,
        elapsedMs: Math.round(elapsed()),
      }),
    );
  } finally {
    desk.api.stop();
    desk.restoreClock();
  }
}
if (require.main === module)
  soak(
    process.argv.includes("--quick") ? { duration: 2500, interval: 250 } : {},
  ).catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
module.exports = { cycle };
