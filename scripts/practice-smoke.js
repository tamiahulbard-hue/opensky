// Exercise only local practice windows. No app startup, native input driver,
// provider, stored settings, shortcuts or media permissions.
const { app, BrowserWindow, ipcMain, session } = require("electron");
const { join } = require("node:path");
const { setTimeout: wait } = require("node:timers/promises");
const { Setup } = require("../app/setup-window");
const navigate = require("./practice-navigation");

app.setPath("userData", process.argv[2]);
app.commandLine.appendSwitch("disable-background-networking");

async function run() {
  await app.whenReady();
  const local = session.defaultSession;
  local.setPermissionCheckHandler(() => false);
  local.setPermissionRequestHandler((_contents, _permission, done) =>
    done(false),
  );
  local.webRequest.onBeforeRequest((request, done) =>
    done({ cancel: !request.url.startsWith("file:") }),
  );
  const bar = new BrowserWindow({
    width: 520,
    height: 110,
    show: false,
    frame: false,
    alwaysOnTop: true,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      preload: join(__dirname, "../app/preload.js"),
    },
  });
  bar.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  bar.webContents.on("will-navigate", (event) => event.preventDefault());
  ipcMain.handle("settings", () => ({
    platform: process.platform,
    locale: "en",
    language: "auto",
    voice: false,
    autoListen: false,
    permissions: {},
  }));
  function focusBar(last) {
    bar.show();
    bar.focus();
    bar.webContents.send("ui", "focus", last ? "last" : undefined);
  }
  const setup = new Setup({
    showBar: () => focusBar(false),
    focusBar,
    guideBar: (card) =>
      bar.webContents.send(
        "ui",
        "practice",
        card && {
          title: card.title,
          text: card.text,
          button: card.done ? card.next : card.skip,
        },
      ),
  });
  ipcMain.handle("setup", (event, action) => {
    if (!setup.owns(event)) return;
    if (action === "begin") return setup.begin();
    if (action === "card") return setup.card;
  });
  ipcMain.on("next", (event, action) => {
    if (
      event.senderFrame === bar.webContents.mainFrame &&
      bar.isFocused() &&
      ["practice", "practice:last"].includes(action)
    )
      setup.focusCoach(action === "practice:last");
  });
  async function until(check, what) {
    const deadline = Date.now() + 10000;
    while (!(await check())) {
      if (Date.now() >= deadline)
        throw Error(
          `Timed out waiting for ${what}. Bar focused=${bar.isFocused()}, panel focused=${setup.coach?.isFocused()}`,
        );
      await wait(30);
    }
  }
  await bar.loadFile(join(__dirname, "../app/bar.html"));
  try {
    setup.open("shortcut");
    await until(
      () => setup.window.isVisible() && setup.step === "shortcut",
      "setup",
    );
    await setup.window.webContents.executeJavaScript('go("practice")');
    await until(() => setup.coach?.isVisible(), "practice");
    await navigate(bar, setup.coach, until);
  } finally {
    // Closing the panel clears the hint on the still-live bar.
    setup.close();
    bar.destroy();
  }
  console.log("Practice Tab, Shift+Tab, Skip and return to input passed");
}

run().then(
  () => app.exit(0),
  (error) => {
    console.error(error);
    app.exit(1);
  },
);
