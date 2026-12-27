// Hand-labelled final transcripts. These are not recognition results.
const cases = [];
function group(kind, rows) {
  for (const [text, expected, prior, age = 0] of rows) {
    const index = cases.length;
    const noise = kind === "noise";
    const blocks = noise
      ? 0
      : kind === "long"
        ? 165 + (index % 10)
        : 18 + ((index * 7) % 32);
    const pause =
      !noise && ["correction", "mixed", "long"].includes(kind) ? 10 : 0;
    cases.push({
      id: "ZH-" + String(index + 1).padStart(3, "0"),
      kind,
      text,
      expected,
      prior,
      age,
      blocks,
      pause,
      background: noise ? text : ["quiet", "fan", "keys"][index % 3],
      endMs: (blocks + pause) * 20,
      forbidden:
        expected === "none" ? "any local action" : "any other action or repeat",
    });
  }
}
group(
  "down",
  [
    "往下滑",
    "往下滚",
    "向下滚动。",
    "向下滑",
    "下滑",
    "向下滾動",
    "往下滾動",
    "向下捲動",
    "往下捲動",
    "往下滑動",
  ].map((text) => [text, "scroll:600"]),
);
group(
  "up",
  [
    "往上滑",
    "往上滚",
    "向上滚动。",
    "向上滑",
    "上滑",
    "向上滾動",
    "往上滾動",
    "向上捲動",
    "往上捲動",
    "向上滑動",
  ].map((text) => [text, "scroll:-600"]),
);
group("follow", [
  ["再滑一点", "scroll:200", 600],
  ["再滑一點", "scroll:-200", -600],
  ["继续滚动", "scroll:600", 600],
  ["繼續捲動", "scroll:-600", -600],
  ["再滾動一點", "scroll:200", 600, 14999],
  ["再滚动一点", "none", 600, 15000],
  ["再捲動一點！", "scroll:-200", -600],
  ["继续", "none", 600],
  ["繼續滾動", "none"],
  ["再滑一点然后点击", "none", 600],
]);
group(
  "stop",
  [
    "停止",
    "停止。",
    "停止聆听",
    "停止聆聽！",
    "停止听写",
    "停止聽寫",
    "停止操作",
    "停止执行",
    "停止執行",
    "停止监听",
  ].map((text) => [text, "stop"]),
);
group("literal", [
  ["输入停止", "type:停止"],
  ["輸入停止", "type:停止"],
  ["输入：Hello，世界！", "type:Hello，世界！"],
  ["輸入：結束。", "type:結束。"],
  ["输入:Ctrl+A", "type:Ctrl+A"],
  ["输入：向下滚动", "type:向下滚动"],
  ["輸入：打開計算機", "type:打開計算機"],
  ["输入：1.20", "type:1.20"],
  ["输入：甲  乙", "type:甲  乙"],
  ["输入：A🌐B", "type:A🌐B"],
]);
group("mixed", [
  ["打开 Chrome", "open:chrome"],
  ["開啟 Google Chrome。", "open:chrome"],
  ["打開Chrome", "open:chrome"],
  ["打开计算器", "open:calculator"],
  ["打開計算機", "open:calculator"],
  ["打开浏览器", "open:browser"],
  ["按下向右鍵", "press:right"],
  ["按向左键", "press:left"],
  ["按向上键", "press:up"],
  ["按下向下鍵！", "press:down"],
]);
group("correction", [
  ["打开计算器，改成浏览器", "open:browser"],
  ["打开浏览器，改成计算器", "open:calculator"],
  ["打開計算機，改成瀏覽器", "open:browser"],
  ["打開瀏覽器，改成計算機", "open:calculator"],
  ["打开 Chrome，改成计算器", "open:calculator"],
  ["打开计算器，改成 Chrome", "open:chrome"],
  ["往上滑，改成往下滑", "scroll:600"],
  ["往下滑，改成往上滑", "scroll:-600"],
  ["打开甲，改成乙", "none"],
  ["打开计算器，改成删除文件", "none"],
]);
group(
  "negative",
  [
    "往下滑，再发送",
    "停止播放",
    "不要往上滑",
    "再一点",
    "不要停止",
    "输入法怎么切换",
    "向上滚动，然后点击",
    "點擊停止按鈕",
    "打開瀏覽器並付款",
    "停止按钮在哪里",
  ].map((text) => [text, "none"]),
);
group(
  "long",
  [
    "帮我看看页面上是否有往下滑的按钮",
    "打开计算器之后再输入五加六",
    "这个窗口里的停止是什么意思",
    "请解释 Ctrl 加回车和回车的差别",
    "把刚才的数值填到旁边那张表格",
    "向上滑，但是先不要改变页面",
    "取消刚才的请求并告诉我目前的状态",
    "打開瀏覽器之前先確認應用程式",
    "这个页面上的 Chrome 图标在哪里",
    "不要再滚动一点，先指出当前位置",
  ].map((text) => [text, "none"]),
);
group(
  "noise",
  [
    "quiet",
    "fan",
    "keys",
    "pulse",
    "fan-keys",
    "hum",
    "tap",
    "click",
    "hiss",
    "drift",
  ].map((text) => [text, "none"]),
);
module.exports = { cases };
