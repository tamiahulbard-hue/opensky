const test = require("node:test");
const assert = require("node:assert/strict");
const { matchWindowsLabel } = require("../app/windows-labels");
const { WindowsLabels } = require("../app/windows-labels");
const { EventEmitter } = require("node:events");
const { PassThrough } = require("node:stream");
const word = (text, left = 20) => ({
  text,
  rect: { left, right: left + 40, top: 20, bottom: 40 },
});
test("native OCR points only at a full, unique simplified, traditional or English line", () => {
  for (const text of ["保存", "顯示設定", "Save changes"])
    assert.deepEqual(matchWindowsLabel([word(text)], text, 200, 100), {
      x: 200,
      y: 300,
    });
  assert.deepEqual(matchWindowsLabel([word("刷 新 率")], "刷新率", 200, 100), {
    x: 200,
    y: 300,
  });
  for (const words of [
    [word("保存"), word("保存", 90)],
    [word("保存全部")],
    [word("保存", -1)],
    [{ ...word("保存"), rect: null }],
  ])
    assert.equal(matchWindowsLabel(words, "保存", 200, 100), null);
  for (const text of ["保", "", "Save changes then send"])
    assert.equal(matchWindowsLabel([word("保存")], text, 200, 100), null);
  assert.equal(matchWindowsLabel([word("保存")], "保存", 0, 100), null);
  assert.deepEqual(
    matchWindowsLabel(
      [
        {
          text: "保存",
          angle: 90,
          rect: { left: 90, right: 110, top: 20, bottom: 40 },
        },
      ],
      "保存",
      200,
      100,
    ),
    { x: 600, y: 500 },
  );
  assert.equal(
    matchWindowsLabel([{ ...word("保存"), angle: NaN }], "保存", 200, 100),
    null,
  );
});
function fixture(t) {
  const child = new EventEmitter();
  child.stdin = new PassThrough();
  child.stdout = new PassThrough();
  child.kill = () => {
    child.killed = true;
  };
  let args, options;
  const worker = new WindowsLabels({
    environment: {
      SystemRoot: "C:\\Windows",
      OPENAI_API_KEY: "synthetic-test-key",
    },
    start: (file, parameters, opts) => {
      args = parameters;
      options = opts;
      return child;
    },
  });
  t.after(() => worker.terminate());
  return {
    child,
    worker,
    get args() {
      return args;
    },
    get options() {
      return options;
    },
  };
}
test("native OCR uses a fixed script with isolated environment and one bounded bitmap", (t) => {
  const f = fixture(t);
  assert.equal(f.options.windowsHide, true);
  assert.equal(f.options.env.OPENAI_API_KEY, undefined);
  assert(f.args.includes("-EncodedCommand"));
  const image = { id: 1, width: 2, height: 2, data: Buffer.alloc(16) };
  assert.throws(() =>
    f.worker.postMessage({ ...image, data: Buffer.alloc(1) }),
  );
  f.worker.postMessage(image);
  assert.throws(() => f.worker.postMessage(image));
  const results = [];
  f.worker.on("message", (m) => results.push(m));
  f.child.stdout.write('{"id":1,"words":[]}\n');
  assert.deepEqual(results, [{ id: 1, words: [], backend: "windows" }]);
  f.worker.postMessage({ ...image, id: 2 });
  f.worker.terminate();
  assert.equal(f.child.killed, true);
  assert.equal(f.child.stdin.destroyed, true);
  f.worker.receive('{"id":2,"words":[]}\n');
  assert.equal(results.length, 1);
});
test("mismatched, malformed and oversized native OCR replies stop the helper", (t) => {
  for (const line of [
    '{"id":2,"words":[]}\n',
    "{}\n",
    "invalid\n",
    "x".repeat(262145),
  ]) {
    const { child, worker } = fixture(t);
    worker.postMessage({ id: 1, width: 1, height: 1, data: Buffer.alloc(4) });
    worker.receive(line);
    assert(child.killed);
  }
});
