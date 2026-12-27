const { build } = require("../package.json");
const { id, product, repository } = require("../app/windows-fork");
module.exports = {
  ...build,
  appId: id,
  productName: product,
  extraMetadata: { productName: product },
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
