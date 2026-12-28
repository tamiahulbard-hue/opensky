// Window-scoped Chromium input, never SendInput. Native desktop checks remain CI-only.
const { app, BrowserWindow, session } = require("electron");
const assert = require("node:assert/strict");
const { setTimeout: wait } = require("node:timers/promises");
const { typeWindowsText } = require("../app/input-guard");

app.setPath("userData", process.argv[2]);
app.commandLine.appendSwitch("disable-background-networking");
const page =
  "data:text/html;charset=utf-8," +
  encodeURIComponent(
    '<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'"><title>OpenSkydive input test</title><button>Test</button><p><textarea rows="6" cols="36"></textarea></p>',
  );
async function openWindow() {
  const win = new BrowserWindow({
    show: false,
    width: 440,
    height: 300,
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  const view = win.webContents;
  view.setWindowOpenHandler(() => ({ action: "deny" }));
  view.on("will-navigate", (event) => event.preventDefault());
  await win.loadURL(page);
  await view.executeJavaScript(
    'window.field=document.querySelector("textarea");window.counts=[0,0,0];document.querySelector("button").onclick=()=>counts[0]++;document.onwheel=()=>counts[1]++;field.onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey)counts[2]++};0',
  );
  return win;
}
async function until(check) {
  for (let i = 0; i < 100; i++) {
    if (await check()) return;
    await wait(25);
  }
  throw Error("Local window did not acknowledge the event.");
}
async function run() {
  await app.whenReady();
  const local = session.defaultSession;
  local.setPermissionCheckHandler(() => false);
  local.setPermissionRequestHandler((_, __, done) => done(false));
  local.webRequest.onBeforeRequest((request, done) =>
    done({ cancel: !request.url.startsWith("data:") }),
  );
  const editor = await openWindow(),
    other = await openWindow();
  try {
    const view = editor.webContents;
    const read = (code) => view.executeJavaScript(code);
    const active = () => BrowserWindow.getFocusedWindow();
    editor.show();
    view.focus();
    await until(() => active() === editor && view.isFocused());
    let lost = false;
    editor.once("blur", () => {
      lost = true;
    });
    function send(event) {
      assert(!lost && active() === editor && view.isFocused());
      view.sendInputEvent(event);
    }
    const center = await read(
      '(()=>{const r=document.querySelector("button").getBoundingClientRect();return {x:Math.floor(r.x+r.width/2),y:Math.floor(r.y+r.height/2)}})()',
    );
    for (const type of ["mouseDown", "mouseUp"])
      send({ ...center, type, button: "left", clickCount: 1 });
    send({
      ...center,
      type: "mouseWheel",
      deltaY: -120,
      deltaX: 0,
      canScroll: true,
    });
    await until(() => read("counts[0]===1&&counts[1]===1"));
    await read("field.focus()");
    const driver = {
      active,
      type(c) {
        if (c === "\n") {
          for (const type of ["keyDown", "char", "keyUp"])
            send({
              type,
              keyCode: type === "char" ? "\r" : "Enter",
              modifiers: ["shift"],
            });
        } else if (c.length === 1) send({ type: "char", keyCode: c });
        else return view.insertText(c);
      },
    };
    const check = async () =>
      assert(await read("document.activeElement===field"));
    const text = "中文測試42\r\nOpenSkydive🌐";
    await typeWindowsText(text, driver, check, wait, editor);
    assert.equal(await read("field.value"), text.replace("\r\n", "\n"));
    const expected = await read("field.value");
    const stop = new AbortController();
    await assert.rejects(
      typeWindowsText(
        "甲乙",
        driver,
        () => stop.signal.throwIfAborted(),
        async () => {
          await wait(30);
          stop.abort();
        },
        editor,
      ),
      { name: "AbortError" },
    );
    assert.equal(await read("field.value"), expected + "甲");
    await assert.rejects(
      typeWindowsText(
        "丙丁",
        driver,
        check,
        async () => {
          other.show();
          other.webContents.focus();
          await until(() => active() === other);
        },
        editor,
      ),
      /target changed/,
    );
    assert.equal(await read("field.value"), expected + "甲丙");
    assert.deepEqual(await read("counts"), [1, 1, 0]);
    assert.equal(await other.webContents.executeJavaScript("field.value"), "");
    console.log(
      "Window readback passed: click, wheel, Chinese, emoji, Shift+Enter, Stop and switch.",
    );
  } finally {
    other.destroy();
    editor.destroy();
  }
}
run().then(
  () => app.exit(0),
  (error) => {
    console.error(error.message);
    app.exit(1);
  },
);
