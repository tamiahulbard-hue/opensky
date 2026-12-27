const { cleanName, findLabel, pointTarget } = require("./map");
const { chineseCommands } = require("../commands");

// A local, read-only vocabulary. No coordinates or control IDs are accepted.
function pointRequest(text, language) {
  if (!chineseCommands(language)) return;
  const line = text.trim().replace(/[。！？.!?]$/u, "");
  const match =
    /^(?:指出)?(这个|這個|上一个|上一個|旁边[这那]个|旁邊[這那]個)(?:呢)?$/u.exec(
      line,
    );
  if (match)
    return {
      relative: match[1].startsWith("旁")
        ? "near"
        : match[1].startsWith("上")
          ? "previous"
          : "current",
    };
  if (!/^[请請]?指出/u.test(line)) return;
  const named = pointTarget(text, language);
  if (named) return named;
  const label = cleanName(line.replace(/^[请請]?指出/u, ""));
  if (label && !/按钮|按鈕|指出|然后|然後|[，。！？、；,.!?;]/u.test(label))
    return { label };
}
function one(items) {
  return items.length === 1 ? items[0] : null;
}
function same(a, b) {
  return (
    a &&
    a.window === b.target.window &&
    a.id === b.target.control.id &&
    a.role === b.role &&
    a.name === b.name
  );
}
function neighbor(items, anchor) {
  const { x, y, width, height } = anchor.target.control;
  return one(
    items.filter((item) => {
      if (item === anchor) return false;
      const b = item.target.control;
      const gap = Math.max(x - (b.x + b.width), b.x - (x + width));
      const overlap = Math.min(y + height, b.y + b.height) - Math.max(y, b.y);
      return (
        gap >= 0 &&
        gap <= Math.min(width, b.width) &&
        overlap >= Math.min(height, b.height) / 2
      );
    }),
  );
}
class PointHistory {
  unwatch() {
    clearTimeout(this.poll);
    this.visible = null;
  }
  clear() {
    this.unwatch();
    clearTimeout(this.timer);
    this.recent = [];
  }
  async point(query, guard, display, clearMark) {
    const { signal } = guard;
    const screen = display();
    const items = await guard.map({ named: true });
    if (signal.aborted || screen !== display()) return false;
    let item, anchor;
    const current = () =>
      this.recent?.filter(
        (r) => r.screen === screen && performance.now() - r.at < 15000,
      ) ?? [];
    const prior = current();
    if (query.relative) {
      const last = prior[query.relative === "previous" ? 1 : 0];
      anchor = one(items.filter((i) => same(last, i)));
      if (anchor && query.relative === "near") {
        item = neighbor(items, anchor);
        if (
          !item ||
          (await guard.access.run("matches", anchor.target)) !== true ||
          signal.aborted
        )
          return false;
      } else item = anchor;
    } else item = findLabel(items, query);
    if (
      !item ||
      (await guard.access.run("matches", item.target)) !== true ||
      signal.aborted ||
      screen !== display() ||
      (query.relative &&
        !current().includes(prior[query.relative === "previous" ? 1 : 0]))
    )
      return false;
    guard.markControl(item, query.label ?? item.name);
    const { window, control } = item.target;
    this.clear();
    this.recent = [
      {
        screen,
        window,
        id: control.id,
        role: item.role,
        name: item.name,
        at: performance.now(),
      },
    ];
    if (prior[0] && !same(prior[0], item)) this.recent.push(prior[0]);
    this.timer = setTimeout(() => this.clear(), 15000);
    this.timer.unref?.();
    // A match checks identity, visibility and bounds. Do not move a stale
    // arrow to whatever happens to occupy the old coordinates.
    if (clearMark) {
      const marker = (this.visible = {});
      const schedule = () => {
        this.poll = setTimeout(async () => {
          if (this.visible !== marker) return;
          let valid = false;
          try {
            valid =
              screen === display() &&
              (await guard.access.run("matches", item.target)) === true;
          } catch {}
          if (this.visible !== marker) return;
          if (!valid) {
            this.clear();
            clearMark();
          } else schedule();
        }, 650);
        this.poll.unref?.();
      };
      schedule();
    }
    return true;
  }
}
module.exports = { pointRequest, PointHistory };
