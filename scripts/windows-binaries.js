// Check the trusted build's instruction support and flags without loading a
// model or opening a port. Keep the parent pipe open until --help completes.
const { spawn } = require("node:child_process");
const { join } = require("node:path");
const { programs } = require("../app/on-device");
const speech = require("../app/whisper");
function check(file) {
  return new Promise((resolve, reject) => {
    const env = Object.fromEntries(
      Object.entries(process.env).filter(([key]) =>
        /^(SystemRoot|windir|TEMP|TMP|PATH)$/i.test(key),
      ),
    );
    const child = spawn(file, ["--help"], {
      windowsHide: true,
      env,
      stdio: ["pipe", "pipe", "pipe"],
    });
    let output = "";
    const read = (b) => {
      output += b.toString();
      if (output.length > 262144) child.kill();
    };
    child.stdout.on("data", read);
    child.stderr.on("data", read);
    const timer = setTimeout(() => child.kill(), 15000);
    child.on("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
    child.on("exit", (code) => {
      clearTimeout(timer);
      if (code !== 0 || !output.includes("--threads"))
        reject(Error("Binary help check failed: " + file + " (" + code + ")"));
      else resolve();
    });
  });
}
async function run() {
  if (process.platform !== "win32") throw Error("Requires Windows.");
  for (const [folder, files] of [
    ["llama", programs("win32")],
    ["whisper", speech.programs("win32")],
  ])
    for (const file of files) {
      await check(
        join(__dirname, "..", "vendor", folder, "win-" + process.arch, file),
      );
      console.log(file + " supports --threads");
    }
}
if (require.main === module)
  run().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
