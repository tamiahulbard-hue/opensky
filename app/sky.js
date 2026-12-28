// Blue and white workspace background shared with the design prototype.
function paintWorkspace(context, progress = 0, ratio = 1) {
  const style = getComputedStyle(document.documentElement);
  const color = (name) => style.getPropertyValue("--color-" + name).trim();
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.globalAlpha = 1;
  context.fillStyle = color("surface-solid");
  context.fillRect(0, 0, 720, 600);
  context.fillStyle = color("fill");
  context.globalAlpha = 0.7;
  context.beginPath();
  context.arc(695, 30, 230, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = 0.35;
  context.strokeStyle = color("line");
  context.lineWidth = 1;
  context.beginPath();
  for (let x = 32; x < 720; x += 32) {
    context.moveTo(x, 0);
    context.lineTo(x, 600);
  }
  for (let y = 28; y < 600; y += 32) {
    context.moveTo(0, y);
    context.lineTo(720, y);
  }
  context.stroke();
  context.globalAlpha = 0.1;
  context.strokeStyle = color("accent");
  context.lineWidth = 3;
  const x = 598,
    y = 440 - progress * 35,
    size = 74,
    arm = 20;
  context.beginPath();
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    context.moveTo(x + sx * (size - arm), y + sy * size);
    context.lineTo(x + sx * size, y + sy * size);
    context.lineTo(x + sx * size, y + sy * (size - arm));
  }
  context.stroke();
  context.globalAlpha = 1;
}
class Sky {
  constructor(canvas) {
    this.canvas = canvas;
    this.height = this.target = 0;
    this.still = matchMedia("(prefers-reduced-motion: reduce)");
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        cancelAnimationFrame(this.frame);
        this.frame = null;
      } else this.run();
    });
  }
  climb(to) {
    this.from = this.height;
    this.target = Math.max(0, Math.min(1, to));
    this.began = performance.now();
    this.run();
  }
  run() {
    if (this.frame || document.hidden) return;
    const draw = (time) => {
      this.frame = null;
      if (document.hidden) return;
      const ms =
        parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue(
            "--motion-move",
          ),
        ) || 400;
      const t = this.still.matches
        ? 1
        : Math.min(1, (time - (this.began ?? 0)) / ms);
      this.height =
        (this.from ?? 0) +
        (this.target - (this.from ?? 0)) * (1 - (1 - t) ** 3);
      this.draw();
      if (t < 1) this.frame = requestAnimationFrame(draw);
    };
    this.frame = requestAnimationFrame(draw);
  }
  draw() {
    const ratio = Math.min(2, devicePixelRatio) || 1;
    const width = Math.round(720 * ratio);
    if (this.canvas.width !== width) {
      this.canvas.width = width;
      this.canvas.height = Math.round(596 * ratio);
    }
    paintWorkspace(this.canvas.getContext("2d"), this.height, ratio);
  }
}
