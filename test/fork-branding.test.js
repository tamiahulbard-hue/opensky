const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { join } = require("node:path");
const root = join(__dirname, "..");
const read = (file) => fs.readFileSync(join(root, file), "utf8");
test("OpenSkydive uses its own application, package and repository identities", () => {
  const pkg = require("../package.json");
  const spec = require("../scripts/windows-build");
  const brand = require("../app/windows-fork");
  assert.equal(pkg.name, "openskydive");
  assert.equal(pkg.productName, "OpenSkydive");
  assert.equal(brand.product, pkg.productName);
  assert(spec.appId.includes("openskydive"));
  assert.equal(spec.extraMetadata.name, pkg.name);
  assert.equal(pkg.homepage, "https://github.com/tamiahulbard-hue/opensky");
  assert(pkg.scripts.pack.includes("--win"));
  assert(pkg.scripts.pack.includes("--publish never"));
  for (const file of [
    "assets/icon.svg",
    "docs/brand/banner.svg",
    "docs/index.html",
    "README.md",
  ])
    assert(read(file).includes("OpenSkydive"), file);
  assert.doesNotMatch(read("assets/icon.svg"), /M18 87|66d7ff/);
});
test("public fork entry points do not direct users to upstream downloads or governance", () => {
  for (const file of [
    "README.md",
    "CONTRIBUTING.md",
    "GOVERNANCE.md",
    "ROADMAP.md",
    "ANNOUNCEMENT.md",
    "AGENTS.md",
    "docs/local.md",
    "docs/languages/README.md",
    "docs/index.html",
    ".github/PULL_REQUEST_TEMPLATE.md",
    ".github/ISSUE_TEMPLATE/config.yml",
  ]) {
    assert.doesNotMatch(
      read(file),
      /saadkamal(?:\.github|\/opensky)|Monstar Lab|notarized/,
      file,
    );
  }
  assert(read("LICENSE").includes("Saad Kamal and Opensky contributors"));
  assert(read("UPSTREAM.md").includes("https://github.com/saadkamal/opensky"));
});
test("Windows CI keeps checks read-only and never publishes a release", () => {
  const workflow = read(".github/workflows/ci.yml");
  assert(workflow.includes("runs-on: windows-latest"));
  assert(workflow.includes("contents: read"));
  assert.doesNotMatch(
    workflow,
    /pull_request_target|secrets\.|contents: write|npm publish|gh release|persist-credentials: true/,
  );
  for (const [, action] of workflow.matchAll(/uses:\s*([^\s#]+)/g))
    assert.match(action, /@[a-f0-9]{40}$/);
  for (const command of [
    "npm run check",
    "npm run smoke",
    "npm run audit:deps",
    "npm run pack:windows",
    "npm run verify:windows",
  ])
    assert(workflow.includes(command));
});
