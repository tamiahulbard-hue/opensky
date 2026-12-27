const { build } = require("../package.json");
const { id, product, repository } = require("../app/windows-fork");
const homepage = "https://github.com/" + repository;
const { basename, dirname, join } = require("node:path");

// The bundle's cmd wrapper re-parses quoted NSIS arguments on Windows.
// Use the native compiler and plug-ins from that same verified download.
async function beforePack() {
  if (process.platform !== "win32") return;
  const { getMakeNsisPath } = require("app-builder-lib/out/toolsets/windows");
  const tool = await getMakeNsisPath(build.toolsets.nsis);
  if (basename(tool.path) !== "makensis.cmd") return;
  const dir = dirname(tool.path);
  process.env.ELECTRON_BUILDER_NSIS_RESOURCES_DIR ??= dir;
  process.env.ELECTRON_BUILDER_NSIS_DIR = join(dir, "windows");
}
module.exports = {
  ...build,
  beforePack,
  appId: id,
  productName: product,
  // NSIS uses the package name for per-user installation and updater cache.
  extraMetadata: {
    name: "opensky-windows",
    productName: product,
    homepage,
    bugs: { url: homepage + "/issues" },
    repository: { type: "git", url: "git+" + homepage + ".git" },
  },
  artifactName: product + "-${version}-win-${arch}.${ext}",
  nsis: {
    ...build.nsis,
    artifactName: product + "-${version}-win-${arch}-Setup.exe",
  },
  publish: {
    provider: "generic",
    url: "https://github.com/" + repository + "/releases/latest/download/",
  },
  directories: { output: "dist/windows-fork" },
};
