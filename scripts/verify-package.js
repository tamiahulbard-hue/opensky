// Cross-packaging needs the destination's optional Koffi dependency too.
const { existsSync, openSync, readSync, closeSync } = require("node:fs");
const { join } = require("node:path");
const { verifySources, verifyReleaseIdentity } = require("./verify-sources");
const { verifyPrograms, verifyMachine } = require("./verify-programs");
module.exports = async ({
  appOutDir,
  electronPlatformName,
  arch,
  packager,
}) => {
  const cpu = require("builder-util").Arch[arch];
  const root =
    electronPlatformName === "darwin"
      ? join(
          appOutDir,
          packager.appInfo.productFilename + ".app",
          "Contents",
          "Resources",
        )
      : join(appOutDir, "resources");
  verifyResources(
    root,
    electronPlatformName,
    cpu,
    packager.projectDir,
    packager.appInfo.id,
  );
};

// Recheck what was downloaded using the same checks as the build hook.
if (require.main === module) {
  const [root, tag] = process.argv.slice(2);
  const appId =
    process.argv[4] === "--windows-fork"
      ? require("../app/windows-fork").id
      : undefined;
  verifyReleaseIdentity(join(root, "app.asar"), manifest(appId), tag);
  verifyResources(
    root,
    process.platform,
    process.arch,
    join(__dirname, ".."),
    appId,
  );
  console.log(
    "Packaged app code, assets and entry point match the release checkout.",
  );
}

function manifest(appId) {
  const source = require("../package.json");
  if (appId !== require("../app/windows-fork").id) return source;
  const { name, productName } = require("./windows-build").extraMetadata;
  if (
    name !== "openskydive" ||
    name !== source.name ||
    productName !== "OpenSkydive"
  )
    throw Error("Unexpected Windows package identity.");
  return { ...source, name, productName };
}
function verifyResources(root, electronPlatformName, cpu, projectDir, appId) {
  if (appId === require("../app/windows-fork").id) {
    const expected = manifest(appId);
    verifyReleaseIdentity(
      join(root, "app.asar"),
      expected,
      "v" + expected.version,
    );
  }
  const entries = verifySources(
    join(root, "app.asar"),
    projectDir,
    electronPlatformName === "linux"
      ? ["assets/icon.png", "packaging/omarchy/opensky.lua"]
      : [],
  );
  const extra = entries.find(
    (s) => !/^\/(app|assets|node_modules|package\.json)(\/|$)/.test(s),
  );
  if (extra || !entries.includes("/app/main.js"))
    throw Error(
      "Unexpected package contents: " + (extra || "missing app/main.js"),
    );
  const buildTool = entries.find((s) =>
    /\/node_modules\/(?:@electron\/asar|electron-builder|electron-winstaller|glob)\/package\.json$/.test(
      s,
    ),
  );
  if (buildTool)
    throw Error("Unexpected build dependency in app: " + buildTool);
  if (
    electronPlatformName === "darwin" &&
    (!entries.includes("/assets/icon.png") ||
      !existsSync(join(root, "icon.icns")))
  )
    throw Error("The Mac app needs the Dock and Finder icons.");
  for (const file of [
    "/app/bar-bounds.js",
    "/app/gateway-url.js",
    "/app/chat-stream.js",
    "/app/controls/worker.js",
    "/app/controls/review-preload.js",
    "/app/controls/review.html",
    "/app/controls/review.css",
    "/app/setup.html",
    "/app/setup-preload.js",
    "/app/helper.html",
    "/app/coach.html",
    "/app/menu.html",
    "/app/menu-preload.js",
    "/app/tokens.css",
    "/app/controls/mac.js",
    "/app/controls/linux.js",
    "/app/controls/windows.js",
    "/app/label-worker.js",
    "/node_modules/tesseract-wasm/dist/tesseract-core.wasm",
    "/node_modules/tesseract-wasm/dist/tesseract-core-fallback.wasm",
    "/node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
  ]) {
    if (!entries.includes(file))
      throw Error("Missing application file: " + file);
  }
  if (electronPlatformName === "linux") {
    for (const name of ["gnome-portal.py", "pipewire.py"])
      if (!existsSync(join(root, "app.asar.unpacked", "app", name)))
        throw Error(
          "The GNOME desktop portal helper must be available to Python.",
        );
    return;
  }
  // Voice must work on a computer with nothing else installed.
  const ported = verifyPrograms(root, electronPlatformName, cpu);
  const name = "koffi-" + electronPlatformName + "-" + cpu;
  const binding = join(
    root,
    "app.asar.unpacked",
    "node_modules",
    "@koromix",
    name,
    electronPlatformName + "_" + cpu,
    "koffi.node",
  );
  if (!existsSync(binding))
    throw Error(
      "Missing " +
        name +
        ". Install dependencies on the target platform before packaging.",
    );
  if (electronPlatformName === "win32") {
    const fork = require("../app/windows-fork");
    const executable = appId === fork.id ? fork.product : "OpenSkydive";
    if (cpu === "x64" && ported.length < 2)
      console.warn(
        "Local AI will be slow on Windows for ARM. Run npm run servers:arm64 before a release.",
      );
    for (const [file, machine] of [
      [join(root, "..", executable + ".exe"), cpu],
      [binding, cpu],
      [join(root, "llama", "llama-server.exe"), cpu],
      ...require("../app/on-device")
        .programs("win32", cpu)
        .slice(1)
        .map((file) => [join(root, "llama", file), cpu]),
      ...require("../app/whisper")
        .programs("win32", cpu)
        .map((file) => [join(root, "whisper", file), cpu]),
      ...ported.map((file) => [join(root, file), "arm64"]),
    ]) {
      const fd = openSync(file, "r");
      try {
        const header = Buffer.alloc(4096);
        const size = readSync(fd, header);
        verifyMachine(header.subarray(0, size), machine);
      } catch (error) {
        throw Error(file + " - " + error.message);
      } finally {
        closeSync(fd);
      }
    }
  }
}
