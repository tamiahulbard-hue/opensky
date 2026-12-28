// Local-only project page layout check. No remote resources or user profile.
const { app, BrowserWindow, session } = require("electron");
const { join } = require("node:path");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { setTimeout: wait } = require("node:timers/promises");
app.setPath("userData", process.argv[2]);
app.commandLine.appendSwitch("disable-background-networking");
async function run() {
  await app.whenReady();
  session.defaultSession.setPermissionCheckHandler(() => false);
  session.defaultSession.setPermissionRequestHandler((_w, _p, done) =>
    done(false),
  );
  session.defaultSession.webRequest.onBeforeRequest((request, done) =>
    done({ cancel: !request.url.startsWith("file:") }),
  );
  const win = new BrowserWindow({
    width: 1280,
    height: 900,
    show: false,
    webPreferences: { sandbox: true, contextIsolation: true },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  try {
    await win.loadFile(join(__dirname, "../docs/index.html"));
    win.showInactive();
    for (const [name, width, height] of [
      ["desktop", 1280, 900],
      ["mobile", 390, 844],
    ]) {
      win.setContentSize(width, height);
      await wait(180);
      const state = await win.webContents.executeJavaScript(
        "({width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth+1,images:[...document.images].every(image=>image.complete&&image.naturalWidth>0),title:document.title})",
      );
      assert.equal(state.overflow, false, name);
      assert.equal(state.images, true, name);
      assert(state.title.includes("OpenSkydive"));
      fs.writeFileSync(
        join(__dirname, "../coverage/openskydive-site-" + name + ".png"),
        (await win.webContents.capturePage()).toPNG(),
      );
    }
    console.log(
      "OpenSkydive site desktop/mobile layout and local assets passed",
    );
  } finally {
    win.destroy();
    app.quit();
  }
}
run().catch((error) => {
  console.error(error.message);
  app.exit(1);
});
