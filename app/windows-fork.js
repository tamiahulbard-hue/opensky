const path = require("node:path");
const fs = require("node:fs");
const id = "io.github.tamiahulbard-hue.opensky.windows";
const product = "OpenskyWindows";
const repository = "tamiahulbard-hue/opensky";
function isolate(app) {
  const root = app.getPath("appData");
  const old = app.getPath("userData");
  // Preserve an explicit test profile. Never copy settings or keys.
  if (
    path.resolve(old).toLowerCase() ===
    path.resolve(root, "Opensky").toLowerCase()
  ) {
    const folder = path.join(root, product);
    fs.mkdirSync(folder, { recursive: true });
    app.setPath("userData", folder);
    app.setPath("sessionData", folder);
  }
  app.setAppUserModelId(id);
}
module.exports = { id, product, repository, isolate };
