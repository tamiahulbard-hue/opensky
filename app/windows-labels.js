// Native OCR supplies no confidence score. Use it only for an exact,
// unambiguous read-only mark, never as authority to click or type.
const { EventEmitter } = require("node:events");
const { spawn } = require("node:child_process");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

function matchWindowsLabel(words, target, width, height) {
  if (
    !Array.isArray(words) ||
    typeof target !== "string" ||
    target.length > 96 ||
    ![width, height].every((n) => Number.isFinite(n) && n > 0)
  )
    return null;
  const compact = /\p{Script=Han}/u.test(target);
  const clean = (text) =>
    text
      .normalize("NFKC")
      .trim()
      .toLowerCase()
      .replace(/\s+/gu, compact ? "" : " ");
  const name = clean(target);
  if (name.length < 2) return null;
  const matches = words.filter((word) => {
    const r = word?.rect;
    return (
      typeof word?.text === "string" &&
      clean(word.text) === name &&
      r &&
      [r.left, r.right, r.top, r.bottom].every(Number.isFinite) &&
      r.left >= 0 &&
      r.top >= 0 &&
      r.right > r.left &&
      r.bottom > r.top &&
      r.right <= width &&
      r.bottom <= height
    );
  });
  if (matches.length !== 1) return null;
  const { left, right, top, bottom } = matches[0].rect;
  const angle = matches[0].angle ?? 0;
  if (!Number.isFinite(angle) || Math.abs(angle) > 180) return null;
  // Windows gives rectangles in the deskewed image. Rotate the center back
  // clockwise around the source image center before using screen coordinates.
  const radians = (angle * Math.PI) / 180;
  const dx = (left + right - width) / 2,
    dy = (top + bottom - height) / 2;
  const x = width / 2 + dx * Math.cos(radians) - dy * Math.sin(radians);
  const y = height / 2 + dx * Math.sin(radians) + dy * Math.cos(radians);
  if (x < 0 || y < 0 || x >= width || y >= height) return null;
  return {
    x: Math.round((x * 1000) / width),
    y: Math.round((y * 1000) / height),
  };
}

class WindowsLabels extends EventEmitter {
  constructor({
    start = spawn,
    root = process.env.SystemRoot || "C:\\Windows",
    environment = process.env,
  } = {}) {
    super();
    const script = readFileSync(join(__dirname, "windows-labels.ps1"), "utf8");
    const env = Object.fromEntries(
      Object.entries(environment).filter(([key]) =>
        /^(SystemRoot|windir|TEMP|TMP)$/i.test(key),
      ),
    );
    const child = (this.child = start(
      join(root, "System32", "WindowsPowerShell", "v1.0", "powershell.exe"),
      [
        "-NoLogo",
        "-NoProfile",
        "-NonInteractive",
        "-EncodedCommand",
        Buffer.from(script, "utf16le").toString("base64"),
      ],
      { env, windowsHide: true, stdio: ["pipe", "pipe", "ignore"] },
    ));
    this.buffer = "";
    this.pending = null;
    this.ended = false;
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk) => this.receive(chunk));
    child.on("error", () => this.finish());
    child.on("exit", () => this.finish());
    child.stdin.on("error", () => this.finish());
  }
  receive(chunk) {
    if (this.ended) return;
    this.buffer += chunk;
    if (this.buffer.length > 262144) return this.finish();
    let end;
    while ((end = this.buffer.indexOf("\n")) >= 0) {
      const line = this.buffer.slice(0, end).replace(/^\uFEFF/u, "");
      this.buffer = this.buffer.slice(end + 1);
      try {
        const message = JSON.parse(line);
        if (
          message.id !== this.pending ||
          !Array.isArray(message.words) ||
          message.words.length > 2048
        )
          throw Error("Invalid OCR response");
        this.pending = null;
        this.emit("message", {
          id: message.id,
          words: message.words,
          backend: "windows",
        });
      } catch {
        return this.finish();
      }
    }
  }
  postMessage({ id, width, height, data }) {
    if (
      this.ended ||
      this.pending !== null ||
      !Number.isSafeInteger(id) ||
      ![width, height].every((n) => Number.isSafeInteger(n) && n > 0) ||
      width * height > 4000000 ||
      data.byteLength !== width * height * 4
    )
      throw Error("Invalid OCR image");
    this.pending = id;
    this.child.stdin.write(
      JSON.stringify({
        id,
        width,
        height,
        data: Buffer.from(data).toString("base64"),
      }) + "\n",
    );
  }
  ref() {
    this.child.ref?.();
    this.child.stdout.ref?.();
    this.child.stdin.ref?.();
  }
  unref() {
    this.child.unref?.();
    this.child.stdout.unref?.();
    this.child.stdin.unref?.();
  }
  finish() {
    if (this.ended) return;
    this.ended = true;
    this.pending = null;
    this.buffer = "";
    this.child.stdin.destroy();
    this.child.stdout.destroy();
    this.child.kill();
    this.emit("exit");
  }
  terminate() {
    this.finish();
  }
}
module.exports = { WindowsLabels, matchWindowsLabel };
