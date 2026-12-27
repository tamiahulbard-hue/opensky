const test = require("node:test");
const assert = require("node:assert/strict");
const { desktop } = require("../scripts/windows-desktop-fixture");
test("a missing control clears its arrow but a late lookup cannot clear a new mark", async (t) => {
  const { PointHistory } = require("../app/controls/point-history");
  const { controlMap } = require("../app/controls/map");
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const history = new PointHistory();
  let clears = 0;
  const pending = Promise.withResolvers();
  const guard = {
    signal: new AbortController().signal,
    markControl() {},
    access: { run: () => true },
    map: () =>
      controlMap(
        { window: "editor", controls: [button("rate", "刷新率", 240)] },
        { x: 0, y: 0, width: 1000, height: 1000 },
        true,
      ),
  };
  const point = () =>
    history.point(
      { label: "刷新率" },
      guard,
      () => 1,
      () => clears++,
    );
  assert(await point());
  guard.access.run = () => pending.promise;
  t.mock.timers.tick(650);
  history.unwatch();
  guard.access.run = () => true;
  assert(await point());
  pending.resolve(false);
  await new Promise(setImmediate);
  assert.equal(clears, 0);
  guard.access.run = () => false;
  t.mock.timers.tick(650);
  await new Promise(setImmediate);
  assert.equal(clears, 1);
  assert.deepEqual(history.recent, []);
});
const button = (id, name, x) => ({
  id,
  name,
  x,
  y: 360,
  width: 80,
  height: 32,
  role: "button",
});
function fixture(t) {
  const desk = desktop(t, { locale: "zh-Hans" });
  desk.front = "editor";
  desk.barFocused = false;
  desk.view = {
    window: "settings",
    controls: [button("rate", "刷新率", 240), button("color", "颜色", 350)],
  };
  desk.snapshot = () => desk.view;
  desk.matches = () => true;
  t.after(() => {
    assert.deepEqual(desk.sent, []);
    assert.equal(desk.question, undefined);
    assert.equal(desk.asked, undefined);
  });
  return desk;
}
test("Chinese pointing follows unique neighbours and re-reads moved controls without input", async (t) => {
  const desk = fixture(t);
  const pixels = [];
  desk.onMark = (_, pixel) => pixels.push(pixel);
  for (const line of ["指出刷新率", "旁边这个呢", "上一个呢"])
    await desk.api.run(line);
  desk.view.controls[0].x = 200;
  await desk.api.run("這個呢");
  assert.deepEqual(desk.marks, ["刷新率", "颜色", "刷新率", "刷新率"]);
  assert.deepEqual(pixels.at(-1), { x: 240, y: 376 });
});
test("a missing, ambiguous, expired or replaced reference never becomes a model action", async (t) => {
  for (const change of [
    (d) => d.view.controls.push(button("other", "语言", 130)),
    (d) => (d.view.controls[0].id = "new"),
    (d) => (d.view.window = "other"),
    (d) => (d.view.truncated = true),
    (d) => (d.matches = () => false),
    (d) => d.pass(15001),
    (d) => d.api.stop(),
  ]) {
    const desk = fixture(t);
    await desk.api.run("指出刷新率按钮");
    await change(desk);
    await desk.api.run("旁边那个呢？");
    assert.equal(desk.marks.length, 1);
    assert.equal(desk.ended.at(-1).kind, "reply");
  }
});
test("a duplicate Chinese target asks for a name without sending anything to a model", async (t) => {
  const desk = fixture(t);
  desk.view.controls.push(button("duplicate", "刷新率", 600));
  await desk.api.run("指出刷新率");
  assert.deepEqual(desk.marks, []);
  assert.match(desk.ended.at(-1).text, /名称/);
});
test("Stop invalidates a pending native match before a label appears", async (t) => {
  const desk = fixture(t);
  desk.matches = () => {
    desk.api.stop();
    return true;
  };
  await desk.api.run("指出刷新率");
  assert.deepEqual(desk.marks, []);
});
