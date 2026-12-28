const test = require("node:test");
const assert = require("node:assert/strict");
const { existsSync, readFileSync } = require("node:fs");
const { join } = require("node:path");
const docs = join(__dirname, "../docs");
const page = readFileSync(join(docs, "index.html"), "utf8");
const links = [...page.matchAll(/\s(?:href|src|poster)="([^"]+)"/g)].map(
  (m) => m[1],
);
test("every project page link has a local target or HTTPS destination", () => {
  const ids = new Set([...page.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const link of links) {
    if (/^https:/.test(link)) continue;
    const [file, hash] = link.split("#");
    if (file) assert(existsSync(join(docs, file)), link);
    else assert(ids.has(hash), link);
  }
  for (const id of ["features", "status", "build", "docs"]) assert(ids.has(id));
});
test("OpenSkydive describes its own Windows internal build without advertising upstream installers", () => {
  assert(page.includes("OpenSkydive"));
  assert(page.includes("Windows"));
  assert(page.includes("未签名"));
  assert(page.includes("验收"));
  assert(
    links.some(
      (link) => link === "https://github.com/tamiahulbard-hue/opensky",
    ),
  );
  assert.equal(
    links.filter((link) => link.includes("/releases/download/")).length,
    0,
  );
  assert.doesNotMatch(page, /saadkamal|Monstar Lab|notarized/);
});
test("the website loads no external scripts, pictures or styles", () => {
  const loaded = [
    ...page.matchAll(
      /<(?:script|img|source|track|link rel="stylesheet")[^>]*\s(?:src|href)="([^"]+)"/g,
    ),
  ].map((m) => m[1]);
  assert(loaded.length > 5);
  for (const file of loaded) assert.doesNotMatch(file, /^(?:https?:)?\/\//);
  for (const file of ["site.css", "site.js"])
    assert.doesNotMatch(
      readFileSync(join(docs, file), "utf8"),
      /https?:|fetch\(|XMLHttpRequest|sendBeacon/,
    );
  assert(page.includes("default-src 'none'"));
});
