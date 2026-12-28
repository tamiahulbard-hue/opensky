const test = require("node:test");
const assert = require("node:assert/strict");
const { Updates } = require("../app/updates");
const repo = "tamiahulbard-hue/opensky";
test("the Windows installer, archive, login ID and user profile are independent", (t) => {
  const fs = require("node:fs");
  const path = require("node:path");
  const { id, product, isolate } = require("../app/windows-fork");
  const spec = require("../scripts/windows-build");
  const source = require("../package.json").build;
  assert.equal(spec.appId, source.appId);
  assert.equal(spec.appId, id);
  assert.equal(spec.extraMetadata.productName, product);
  assert.equal(spec.extraMetadata.homepage, "https://github.com/" + repo);
  assert.equal(
    spec.extraMetadata.bugs.url,
    spec.extraMetadata.homepage + "/issues",
  );
  assert.equal(
    spec.extraMetadata.repository.url,
    "git+" + spec.extraMetadata.homepage + ".git",
  );
  // One-click per-user NSIS uses the npm name for both paths.
  const {
    getWindowsInstallationDirName,
  } = require("app-builder-lib/out/targets/targetUtil");
  const name = spec.extraMetadata.name ?? require("../package.json").name;
  assert.equal(
    getWindowsInstallationDirName({ sanitizedName: name }, false),
    "openskydive",
  );
  assert.notEqual(name.toLowerCase(), "opensky");
  assert.equal(name, require("../package.json").name);
  assert.equal(spec.afterPack, source.afterPack);
  assert.deepEqual(spec.win.extraResources, source.win.extraResources);
  assert(spec.publish.url.includes(repo + "/releases/"));
  for (const name of [spec.artifactName, spec.nsis.artifactName])
    assert(name.startsWith(product + "-"));
  const root = fs.mkdtempSync(
    path.join(require("node:os").tmpdir(), "opensky-profile-"),
  );
  const userData = path.join(root, "Opensky");
  fs.mkdirSync(userData);
  t.after(() => {
    for (const dir of [path.join(root, product), userData, root])
      fs.rmdirSync(dir);
  });
  const paths = { appData: root, userData: path.join(root, product) };
  const app = {
    getPath: (key) => paths[key],
    setPath: (key, val) => (paths[key] = val),
    setAppUserModelId: (value) => assert.equal(value, id),
  };
  isolate(app);
  assert.equal(paths.userData, path.join(root, product));
  assert.equal(paths.sessionData, paths.userData);
  assert.deepEqual(fs.readdirSync(userData), []);
  paths.userData = path.join(root, "temp");
  isolate(app);
  assert.equal(paths.userData, path.join(root, "temp"));
});
test("Windows fork ignores upstream assets and never installs an unsigned release", async () => {
  const urls = [];
  const releases = (name) => [
    {
      tag_name: "v1.2.3",
      assets: [name, "latest.yml"].map((name) => ({ state: "uploaded", name })),
    },
  ];
  let files = releases("Opensky-1.2.3-win-x64-Setup.exe");
  const updates = new Updates({
    app: { isPackaged: true, getVersion: () => "0.9.14" },
    platform: "win32",
    arch: "x64",
    windowsFork: true,
    engine: assert.fail,
    installs: () => true,
    request: async (url) => {
      urls.push(url);
      return Response.json(files);
    },
    shell: { openExternal: async (url) => urls.push(url) },
    ask: async () => true,
  });
  updates.schedule(false);
  assert.equal(updates.timer, undefined);
  assert.equal(await updates.latest(), undefined);
  files = releases("OpenSkydive-1.2.3-win-x64-Setup.exe");
  await updates.check();
  const catalog =
    "https://api.github.com/repos/" + repo + "/releases?per_page=30";
  assert.deepEqual(urls, [
    catalog,
    catalog,
    "https://github.com/" + repo + "/releases/tag/v1.2.3",
  ]);
  assert.equal(updates.canInstall({ automatic: true }), false);
  await assert.rejects(updates.download({ version: "1.2.3" }), /manual/i);
});
