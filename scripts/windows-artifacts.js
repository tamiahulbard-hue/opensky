// For the two outputs of a trusted local build, before signing. Never run
// the installer, start the application or change the installed profile.
const { createHash } = require("node:crypto");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const { join, resolve } = require("node:path");
const { tmpdir } = require("node:os");
const { load } = require("js-yaml");
const build = require("./windows-build");
const { version } = require("../package.json");
const { getPath7za } = require("app-builder-lib/out/toolsets/7zip");

function hash(file, algorithm = "sha256", encoding = "hex") {
  const digest = createHash(algorithm);
  const block = Buffer.alloc(1024 * 1024);
  const fd = fs.openSync(file, "r");
  try {
    let count;
    while ((count = fs.readSync(fd, block)))
      digest.update(block.subarray(0, count));
    return digest.digest(encoding);
  } finally {
    fs.closeSync(fd);
  }
}
function fingerprint(root) {
  const files = new Map();
  for (const name of fs.readdirSync(root, { recursive: true })) {
    const file = join(root, name);
    const info = fs.lstatSync(file);
    if (info.isDirectory()) continue;
    if (!info.isFile()) throw Error("Unexpected link in local build.");
    files.set(name, hash(file));
  }
  return files;
}
function compare(reference, root) {
  const files = fingerprint(root);
  if (!reference.size || files.size !== reference.size)
    throw Error("Windows payload count differs.");
  for (const [name, digest] of reference)
    if (files.get(name) !== digest)
      throw Error("Windows file differs: " + name);
}
function verifyUpdate(info) {
  if (
    info.provider !== build.publish.provider ||
    info.url !== build.publish.url ||
    info.updaterCacheDirName !== build.extraMetadata.name + "-updater"
  )
    throw Error("Wrong Windows update source or cache.");
}
function checkMetadata(info, filename, digest, size) {
  const [file] = info.files;
  if (
    info.files.length !== 1 ||
    info.path !== filename ||
    file.url !== filename ||
    file.size !== size ||
    info.sha512 !== digest ||
    file.sha512 !== digest
  )
    throw Error("Installer differs from local build metadata.");
}
async function verify() {
  if (process.platform !== "win32" || process.arch !== "x64")
    throw Error("Requires Windows x64.");
  const dir = resolve(__dirname, "..", build.directories.output);
  const reference = join(dir, "win-unpacked");
  const readYaml = (file) => load(fs.readFileSync(file, "utf8"));
  verifyUpdate(readYaml(join(reference, "resources", "app-update.yml")));
  const base = build.productName + "-" + version + "-win-x64";
  const installer = base + "-Setup.exe";
  const file = join(dir, installer);
  const latest = readYaml(join(dir, "latest.yml"));
  if (latest.version !== version) throw Error("Wrong local build version.");
  checkMetadata(
    latest,
    installer,
    hash(file, "sha512", "base64"),
    fs.statSync(file).size,
  );
  const files = fingerprint(reference);
  const binary = await getPath7za();
  const sums = [];
  for (const name of [installer, base + ".zip"]) {
    const source = join(dir, name);
    const digest = hash(source);
    const root = fs.mkdtempSync(join(tmpdir(), "opensky-payload-"));
    try {
      // NSIS has its own data after the embedded 7z payload.
      execFileSync(binary, ["x", "-y", source, "-o" + root], {
        windowsHide: true,
      });
      compare(files, root);
      execFileSync(
        process.execPath,
        [
          join(__dirname, "verify-package.js"),
          join(root, "resources"),
          "v" + version,
          "--windows-fork",
        ],
        { windowsHide: true, stdio: ["ignore", "ignore", "inherit"] },
      );
      if (hash(source) !== digest)
        throw Error("Local artifact changed during verification.");
      sums.push(digest + "  " + name);
    } finally {
      fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 });
    }
  }
  console.error("Verified " + files.size + " files in each Windows payload.");
  console.log(sums.join("\n"));
}
if (require.main === module)
  verify().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
module.exports = { fingerprint, compare, verifyUpdate, checkMetadata };
