const test = require("node:test");
const assert = require("node:assert/strict");
const { localThreads } = require("../app/local-resources");
const { ModelServer } = require("../app/on-device");
const { WhisperServer } = require("../app/whisper");
test("local inference keeps CPU headroom and valid thread counts on small machines", () => {
  for (const cores of [0, 1, 2, 4, 8, 16, 64, NaN]) {
    const speech = localThreads("speech", cores),
      vision = localThreads("vision", cores);
    assert(speech >= 1 && speech <= 4);
    assert(vision >= 1 && vision <= 8);
    if (cores >= 4) assert(speech + vision <= cores - 2);
  }
  for (const [Server, flag] of [
    [ModelServer, "--threads"],
    [WhisperServer, "--threads"],
  ]) {
    const args = new Server("/fixture", "/models").args(9999, "/synthetic");
    assert(args.includes(flag));
    assert(Number(args[args.indexOf(flag) + 1]) >= 1);
  }
});
