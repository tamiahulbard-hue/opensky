const assert = require("node:assert/strict");

module.exports = async function practiceNavigation(bar, coach, until) {
  const guide = (code) => coach.webContents.executeJavaScript(code, true);
  await until(
    () => guide('document.body.innerText.includes("Turn on dark mode")'),
    "the first practice request",
  );
  assert(bar.isVisible(), "Practice uses the real bar");
  const ask = (code) => bar.webContents.executeJavaScript(code, true);
  const tab = (element, back = false) =>
    `${element}.focus(); ${element}.dispatchEvent(new KeyboardEvent("keydown", {key:"Tab", shiftKey:${back}, bubbles:true, cancelable:true}))`;
  await until(
    () =>
      ask(
        'input.getAttribute("aria-description")?.includes("Shift+Tab for Skip")',
      ),
    "practice instructions to reach the command input",
  );
  // Follow Tab across window boundaries. No desktop keystrokes are sent.
  try {
    await until(
      () => bar.isFocused() && ask('document.hasFocus() && $("go").hidden'),
      "the idle keyboard-only bar to receive focus",
    );
  } catch (error) {
    const state = await ask(
      '({focused:document.hasFocus(),sendHidden:$("go").hidden,mode,voice:!!prefs?.voice,typed:!!input.value.trim()})',
    );
    throw Error(
      error.message +
        " " +
        JSON.stringify({ windowFocused: bar.isFocused(), ...state }),
    );
  }
  await ask(tab('$("gear")'));
  await until(
    () => coach.isFocused() && guide('document.activeElement === $("title")'),
    "the practice heading to receive focus",
  );
  await guide(tab('$("row").firstElementChild', true));
  await until(
    () => ask('document.hasFocus() && document.activeElement === $("gear")'),
    "focus to return to Settings",
  );
  await ask(tab("input", true));
  await until(
    () =>
      coach.isFocused() &&
      guide('document.activeElement?.innerText === "Skip"'),
    "Skip to receive focus",
  );
  await guide("document.activeElement.click()");
  await until(
    () => guide('document.body.innerText.includes("make text bigger")'),
    "Skip to advance without a request",
  );
  await guide(tab('$("row").lastElementChild'));
  await until(
    () => ask("document.hasFocus() && document.activeElement === input"),
    "focus to return to the bar",
  );
  return { ask, guide };
};
