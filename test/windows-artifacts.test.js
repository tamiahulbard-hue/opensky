const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { tmpdir } = require("node:os");
const {
  fingerprint,
  compare,
  verifyUpdate,
  checkMetadata,
} = require("../scripts/windows-artifacts");
test("Windows payload comparison rejects substituted, missing and additional files", (t) => {
  const dir = fs.mkdtempSync(path.join(tmpdir(), "opensky-compare-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const app = path.join(dir, "app.asar");
  fs.writeFileSync(app, "ABC");
  const ref = fingerprint(dir);
  compare(ref, dir);
  fs.writeFileSync(app, "XYZ");
  assert.throws(() => compare(ref, dir), /differs/);
  fs.writeFileSync(app, "ABC");
  fs.writeFileSync(path.join(dir, "other"), "extra");
  assert.throws(() => compare(ref, dir), /differs/);
  fs.unlinkSync(app);
  assert.throws(() => compare(ref, dir), /differs/);
});
test("Windows local delivery rejects the wrong installer checksum or upstream updater cache", () => {
  const metadata = {
    path: "setup.exe",
    sha512: "abcd",
    files: [{ url: "setup.exe", sha512: "abcd", size: 42 }],
  };
  const check = () => checkMetadata(metadata, "setup.exe", "abcd", 42);
  check();
  metadata.files[0].size--;
  assert.throws(check);
  metadata.files[0].size++;
  metadata.sha512 = "other";
  assert.throws(check);
  const update = {
    provider: "generic",
    url: require("../scripts/windows-build").publish.url,
    updaterCacheDirName: "opensky-windows-updater",
  };
  verifyUpdate(update);
  assert.throws(() =>
    verifyUpdate({ ...update, updaterCacheDirName: "opensky-updater" }),
  );
  assert.throws(() =>
    verifyUpdate({ ...update, url: "https://example.invalid" }),
  );
});
