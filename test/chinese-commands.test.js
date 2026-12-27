const test = require("node:test");
const assert = require("node:assert/strict");
const { cases } = require("../scripts/chinese-cases");
const { LocalCommands, cleanTranscript } = require("../app/commands");
const { spokenStop } = require("../app/languages");
const { complete } = require("../app/complete");
test("keyboard peaks must not hold a Chinese voice command open", async () => {
  assert.equal(new Set(cases.map((row) => row.id)).size, 100);
  for (const preview of [false, true]) {
    const result = await require("../scripts/chinese-bench").benchmark(preview);
    assert.deepEqual(result.failures, []);
    assert.equal(result.endpointMs.samples, 90);
  }
});
for (const row of cases.filter((row) => row.kind !== "noise")) {
  test(
    row.id + " " + row.kind + " routes only the entire Chinese instruction",
    () => {
      const commands = new LocalCommands(() => time);
      let time = 0;
      if (row.prior) commands.completed({ action: "scroll", dy: row.prior });
      time = row.age;
      const line = cleanTranscript(row.text, "zh");
      const step = commands.match(line, "zh");
      const actual = spokenStop(line)
        ? "stop"
        : step
          ? step.action + ":" + (step.text ?? step.dy)
          : "none";
      assert.equal(actual, row.expected);
      if (row.kind === "literal") assert(!complete(line, commands, "zh"));
      if (row.kind === "correction")
        assert.equal(commands.match(line, "fr"), undefined);
    },
  );
}
test("Chinese literal text preserves punctuation, whitespace and newlines without guessing", () => {
  const commands = new LocalCommands();
  assert.equal(
    commands.match("输入：  内容\r\nHello！ ").text,
    "  内容\r\nHello！ ",
  );
  for (const text of [
    "输入",
    "输入：  ",
    "输入密码",
    "輸入法",
    "输入停止并发送",
    "向下滑，改成往上滑并发送",
  ])
    assert.equal(commands.match(text), undefined);
});
