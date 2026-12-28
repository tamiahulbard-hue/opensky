// Windows keeps Chromium's profile locked until Electron exits. Own and
// remove that profile in the launcher, after collecting the child result.
const fs = require("node:fs");
const { join, resolve, dirname, basename } = require("node:path");
const { tmpdir } = require("node:os");
const { spawnSync } = require("node:child_process");
function run(args, { electron = require("electron"), spawn = spawnSync } = {}) {
  const profile = fs.mkdtempSync(join(tmpdir(), "opensky-design-"));
  try {
    const env = Object.fromEntries(
      Object.entries(process.env).filter(([key]) =>
        /^(SystemRoot|windir|TEMP|TMP|PATH|DISPLAY|XAUTHORITY|XDG_RUNTIME_DIR|WAYLAND_DISPLAY)$/i.test(
          key,
        ),
      ),
    );
    const result = spawn(
      electron,
      [join(__dirname, "design-screens.js"), "--profile", profile, ...args],
      { env, stdio: "inherit", timeout: 300000, windowsHide: true },
    );
    if (result.error) throw result.error;
    return result.status ?? 1;
  } finally {
    const target = resolve(profile);
    if (
      dirname(target) !== resolve(tmpdir()) ||
      !basename(target).startsWith("opensky-design-")
    )
      throw Error("Unexpected design profile path.");
    fs.rmSync(target, {
      recursive: true,
      force: true,
      maxRetries: 8,
      retryDelay: 150,
    });
  }
}
if (require.main === module) {
  try {
    process.exitCode = run(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = { run };
