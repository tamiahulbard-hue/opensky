const { readFileSync } = require("node:fs");
const { createRequire } = require("node:module");
const { compileFunction } = require("node:vm");
const { EventEmitter } = require("node:events");
const guard = require("../app/input-guard");
const visibility = require("../app/visibility");
const { windowsApps, openWindowsApp } = require("../app/windows-apps");

// Run the real request, review and input code on a simulated Windows desktop.
// Time only passes while OpenSkydive waits, so every race here happens every time.
const ENTER = 13;
function desktop(t, { locale = "en", gap = 8, access } = {}) {
  const state = {
    now: 0,
    gap, // How long Windows names no window while another one takes over.
    front: "bar",
    barFocused: true,
    down: new Set(),
    strokes: 0,
    clicks: 0, // How often the person pressed a mouse button.
    frame: 1,
    sent: [],
    opened: [],
    ended: [],
    marks: [],
  };
  const events = [];
  // Something that happens on the desktop, `ms` from now.
  state.later = (ms, run) => {
    events.push({ at: state.now + ms, run });
    events.sort((a, b) => a.at - b.at);
  };
  const pass = async (ms = 0) => {
    const until = state.now + ms;
    while (events[0]?.at <= until) {
      const { at, run } = events.shift();
      state.now = Math.max(state.now, at);
      run();
    }
    state.now = Math.max(state.now, until);
  };
  const clock = t.mock.method(performance, "now", () => state.now);
  state.restoreClock = () => clock.mock.restore();
  // Windows names no window until the new one has taken the keyboard, except
  // for the taskbar, which has it for a moment in between.
  state.switchTo = (window) => {
    state.front = null;
    state.barFocused = false;
    const turn = (state.turn = {});
    const passes = (window, ms) =>
      state.later(ms, () => {
        if (state.turn === turn) state.front = window;
      });
    if (state.gap < Infinity) {
      passes("taskbar", state.gap / 3);
      passes(null, (state.gap * 2) / 3);
    }
    state.later(state.gap, () => {
      if (state.turn === turn) state.front = window;
    });
    return 1;
  };
  const held = guard.windowsKeyboard((key) =>
    state.down.has(key) ? -32768 : 0,
  );
  const time = { delay: pass, now: () => state.now };
  const driver = {
    active: () => state.front,
    passing: (window) => window === "taskbar",
    standing: (window) => !!window && !state.closed?.includes(window),
    cloaked: (window) => !!state.cloaked?.includes(window),
    latest: () => state.latest ?? null,
    // A press that brought another window to the front shows only while it's down.
    clicks: () => {
      if (state.down.has(1) && !state.counted) state.clicks++;
      state.counted = state.down.has(1);
      return state.clicks;
    },
    strokes: () => state.strokes,
    focus: (window) => state.switchTo(state.lands ?? window),
    typing: () => guard.windowsTyping(held),
    beginInput: held.begin,
    keyStuck: held.stuck,
    pressing: () => [1, 2, 4].some((button) => held(button) < 0),
    enterHeld: () => held(ENTER) < 0,
    heldKeys: () => [...guard.windowsKeys(held)],
    waitForEnterRelease: (options) =>
      guard.waitForEnterRelease(held, { ...time, ...options }),
    waitForApprovalRelease: (options) =>
      guard.waitForApprovalRelease(held, { ...time, ...options }),
    press: (key) => state.sent.push([state.front, key]),
    type: (text) => {
      state.sent.push([state.front, text]);
      state.onType?.(text);
    },
    // Where each window is, in pixels. Unset, Windows doesn't say.
    frameOf: (window) => state.places?.[window] ?? null,
    desktop: (window) => window === "desktop",
    cursorPixels: () => state.at ?? { x: 500, y: 500 },
    monitorPixels: (estimate) => state.pixels ?? estimate,
    move() {},
    click: () => {
      state.sent.push(["click"]);
      state.clicks++; // Windows counts OpenSkydive's own presses too.
      state.onClick?.();
    },
  };
  const bar = {
    isDestroyed: () => false,
    isFocused: () => state.barFocused,
    isVisible: () => true,
    getBounds: () => state.barAt ?? { x: 380, y: 7, width: 240, height: 42 },
    blur() {
      // Windows can leave the bar focused after this.
      if (!state.stubborn) state.switchTo("next");
    },
    hide: () => state.switchTo("next"),
    showInactive() {},
    webContents: {
      send(_, name, data) {
        if (name === "end") {
          state.ended.push({ ...data.notice, ...data });
          state.onEnd?.();
        }
        if (name === "media" && state.onMedia)
          return state.onMedia(data, (value) =>
            ipcMain.emit("result", { sender: bar.webContents }, data.id, value),
          );
        if (name === "media" && state.picture)
          ipcMain.emit(
            "result",
            { sender: bar.webContents },
            data.id,
            state.picture(data),
          );
      },
    },
  };
  const ipcMain = new EventEmitter();
  const powerMonitor = new EventEmitter();
  ipcMain.handle = (name, handler) => {
    if (name === "voice")
      state.startVoice = () => handler({ sender: bar.webContents });
  };
  const bounds = { x: 0, y: 0, width: 1000, height: 1000 };
  const mocks = {
    electron: {
      app: { requestSingleInstanceLock: () => false, quit() {}, on() {} },
      shell: {
        async openExternal(url) {
          state.opened.push(url);
          await state.onOpen?.();
        },
      },
      ipcMain,
      powerMonitor,
      globalShortcut: {
        register() {},
        unregister() {},
        isRegistered: () => false,
      },
      screen: {
        getPrimaryDisplay: () => state.display ?? { id: 1, bounds },
        getAllDisplays: () => state.displays ?? [{ id: 1, bounds }],
        getCursorScreenPoint: () => state.cursor ?? { x: 500, y: 500 },
        getDisplayMatching: (rect) => nearest(state.displays, rect),
        getDisplayNearestPoint: ({ x, y }) =>
          nearest(state.displays, { x, y, width: 1, height: 1 }),
        screenToDipRect: (_, rect) => rect,
        screenToDipPoint: (p) => ({
          x: Math.round(p.x / (state.display?.scaleFactor || 1)),
          y: Math.round(p.y / (state.display?.scaleFactor || 1)),
        }),
        dipToScreenPoint: (point) => ({
          x: Math.round(point.x * (state.display?.scaleFactor || 1)),
          y: Math.round(point.y * (state.display?.scaleFactor || 1)),
        }),
        dipToScreenRect: (_, rect) =>
          state.toPixels?.(rect) ??
          (state.display ? { ...rect, width: 2561, height: 1440 } : rect),
      },
    },
    // Nothing really opens.
    "node:child_process": {
      ...require("node:child_process"),
      spawn(file) {
        state.opened.push(file);
        const child = new EventEmitter();
        child.unref = () => {};
        queueMicrotask(() => child.emit("spawn"));
        return child;
      },
    },
    "./native": driver,
    "./setup-window": {},
    "./presence": {},
    "./windows-apps": {
      windowsApps,
      // Exercise the installed-app launcher without touching the real disk.
      openWindowsApp: (name) =>
        openWindowsApp(name, {
          env: { LOCALAPPDATA: "D:\\Profile" },
          exists: (file) =>
            file === "D:\\Profile\\Google\\Chrome\\Application\\chrome.exe",
          installed: () => false,
          run: mocks["node:child_process"].spawn,
        }),
    },
    "./visibility": {
      ...visibility,
      letGo: (...args) => visibility.letGo(...args, "win32"),
    },
    "./updates": { Updates: class {} },
    "./codex": {
      Subscription: class {
        async ask(text) {
          state.question = text;
        }
      },
    },
    "./controls/platform": {
      platformAccess: () =>
        access ?? {
          close: (options) => state.onClose?.(options),
          warm: () => state.onWarm?.(),
          run: async (op, args) => state[op]?.(args) ?? null,
        },
    },
    "./controls/front": {
      ...require("../app/controls/front"),
      frontApp: () =>
        state.front && {
          id: state.app ?? state.front,
          name: state.front,
        },
    },
    "./controls/review": {
      reviewing: () => false,
      reviewCount: () => 0,
      patchMatches: (a, b) => a === b,
      async approve(proposal, __, { onShortcut }) {
        state.proposal = proposal;
        state.asked = true;
        if (state.answer === "keys") onShortcut();
        state.onAnswer?.();
        return state.answer !== "deny";
      },
    },
    "node:timers/promises": { setTimeout: pass },
  };
  const filename = require.resolve("../app/main");
  const load = createRequire(filename);
  const boot = compileFunction(
    readFileSync(filename, "utf8") +
      `\nconfig = { provider: "google", reviewMode: "all" };
      bar = state.bar;
      watchWindowsSession();
      locale = state.locale;
      previous = "editor";
      visibility = { park: () => false, restore() {} };
      overlay = { isDestroyed: () => false, isVisible: () => true, hide() {},
        getBounds: () => state.overlayBounds,
        setBounds(bounds) { state.overlayBounds = { ...bounds }; },
        showInactive() {}, setContentProtection() {},
        webContents: { send: (_, mark, pixel) => {
          if (!mark) return;
          state.marks.push(mark.text);
          state.onMark?.(mark,pixel);
        } } };
      guard.read = async () => {
        state.onRead?.();
        return String(state.frame);
      };
      guard.delay = delay;
      live = { rate: 16000, interrupt: cancel, close() {},
        async ask(text) { state.question = text; arm(); } };
      return {
        run, act, stop, arm, finish, rested, choose,
        queued: () => requests.size,
        selectScreen(id) {
          settings = () => ({ screens: workScreen.options() });
          return change("workScreen", id);
        },
        command: text => ipcMain.listeners("command")[0]({ sender: bar.webContents }, text),
        carry: () => ipcMain.listeners("next")[0]({ sender: bar.webContents }, "carry"),
        point: (text) => guard.point(text),
        shared: () => shared().id,
        cancel: () => cancel(),
        place: () => followScreen(),
        reads() {
          guard.access.focus = async () => state.focused?.();
        },
        // Like an AI's answer to the picture it was just given.
        async bound(steps) {
          await this.look();
          return bindScreen(await guard.read(), {
            guard, act, shared, reviewing, reviewCount, media, patchMatches,
          })(steps);
        },
        see(background, working) {
          live = null;
          config.provider = "here";
          return connect().frame(background, working);
        },
        // What a live conversation does once it hears a whole request.
        async answer(frame, steps) {
          guard.saw(frame, guard.hands());
          await guard.observe(frame, false);
          return live.bind(frame)(steps);
        },
        workOn(id) {
          workScreen.choose(id);
          guard.access.focus = async () => state.focused?.();
        },
        runDisconnected(text) {
          live = null;
          config.provider = "chatgpt";
          return run(text);
        },
        // The AI gets a picture first.
        async look() {
          const frame = await guard.read();
          guard.saw(frame, guard.hands());
          await guard.observe(frame);
        },
        listen: (automatic = false) => startListening(epoch, automatic),
        chatVoice(client) {
          config.provider = "chatgpt";
          Object.assign(live, client);
          return state.startVoice();
        },
        localVoice() {
          live = null;
          config.provider = "here";
          visibility = new Visibility(bar);
          return connect();
        },
        liveVideo() {
          live = null;
          config.provider = "gemini";
          providerEnv.GEMINI_API_KEY = "synthetic";
          return connect();
        },
        open: () => show({ listen: false }),
        typing: () => ipcMain.listeners("warm")[0]({}),
        barFocused: () => barFocused(),
        barTyped: (input) => barTyped(input),
        set busy(value) { busy = value; },
        set previous(value) { previous = value; },
        get voice() { return voice; },
      };`,
    [
      "require",
      "process",
      "state",
      "setTimeout",
      "clearTimeout",
      "setInterval",
      "clearInterval",
    ],
    { filename },
  );
  const api = boot(
    (name) => mocks[name] ?? load(name),
    { platform: "win32", env: {}, argv: [] },
    Object.assign(state, { bar, locale }),
    (run, ms) => {
      if (ms !== 600) return;
      const timer = {};
      state.later(ms, () => !timer.over && run());
      return timer;
    },
    (timer) => timer && (timer.over = true),
    (tick, ms) => {
      const timer = {};
      // The slow ones only run when a test says so.
      if (ms > 10) state.tick = tick;
      else
        (function next() {
          state.later(ms, () => timer.over || (tick(), next()));
        })();
      return timer;
    },
    (timer) => timer && (timer.over = true),
  );
  // The window that had the keyboard before the bar took it.
  state.previousWindow = (window) => {
    api.previous = window;
    bar.blur = () => state.switchTo(window);
    bar.hide = () => state.switchTo(window);
  };
  return Object.assign(state, { driver, api, pass, powerMonitor });
}
// The display that shows most of a rectangle, like Electron.
function nearest(displays, { x, y, width, height }) {
  const shared = ({ bounds: b }) =>
    Math.max(0, Math.min(x + width, b.x + b.width) - Math.max(x, b.x)) *
    Math.max(0, Math.min(y + height, b.y + b.height) - Math.max(y, b.y));
  return displays.toSorted((a, b) => shared(b) - shared(a))[0];
}

module.exports = { desktop };
