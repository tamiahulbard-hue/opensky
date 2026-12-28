const { createHash } = require("node:crypto");
// Only idle Live video uses this. Requested pictures and action checks always
// read their own frame, even if every pixel is unchanged.
class IdleFrames {
  clear() {
    this.previous = null;
  }
  accept(frame, display, now = performance.now()) {
    if (!frame) return false;
    const digest = createHash("sha256").update(frame).digest("hex");
    const previous = this.previous;
    if (
      previous?.digest === digest &&
      previous.display === display &&
      now >= previous.at &&
      now - previous.at < 5000
    )
      return false;
    this.previous = { digest, display, at: now };
    return true;
  }
}
module.exports = { IdleFrames };
