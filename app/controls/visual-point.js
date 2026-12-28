// The two frames stay local. OCR can only draw a temporary label. It cannot
// create a control reference or authorize any desktop input.
async function visualPoint({ label, signal, display, read, recognize, mark }) {
  if (signal.aborted) return false;
  const screen = display();
  const frame = await read();
  if (!frame || signal.aborted || screen !== display()) return false;
  const point = await recognize(frame, label, signal);
  if (!point || signal.aborted || screen !== display()) return false;
  const latest = await read();
  if (latest !== frame || signal.aborted || screen !== display()) return false;
  mark({ action: "label", text: label, ...point });
  return true;
}
module.exports = { visualPoint };
