// Guides the practice tasks. It only shows what setup sends and reports which
// button was pressed. The tasks themselves run through the bar.
const $ = (id) => document.getElementById(id);
const tell = (action) => () => sky.send("coach", action);
let pendingSkip = false;
window.addEventListener("blur", () => {
  pendingSkip = false;
});
function guide(card) {
  if (!card) return;
  $("title").textContent = card.title;
  $("text").textContent = card.text;
  $("row").replaceChildren(
    round("back", card.back, "back", tell("back")),
    h(
      "span.pips",
      { "aria-hidden": "true" },
      ...[0, 1, 2].map((i) => h(i === card.at ? "i.now" : "i")),
    ),
    card.done
      ? btn("pri", card.next, tell("next"))
      : h("button.link", { onclick: tell("next") }, card.skip),
  );
  if (document.hasFocus())
    (pendingSkip ? $("row").lastElementChild : $("title")).focus();
  pendingSkip = false;
}
sky.on((name, data) => {
  if (name === "guide") guide(data);
  if (name === "focus") {
    const target = data ? $("row").lastElementChild : $("title");
    pendingSkip = !target;
    target?.focus();
  }
});
document.onkeydown = (event) => {
  if (
    event.key !== "Tab" ||
    event.isComposing ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey
  )
    return;
  const row = $("row");
  const leave = event.shiftKey
    ? event.target === $("title") || event.target === row.firstElementChild
    : event.target === row.lastElementChild;
  if (!leave) return;
  event.preventDefault();
  sky.send("coach", event.shiftKey ? "bar:last" : "bar");
};
new ResizeObserver(() => sky.send("height", $("coach").offsetHeight)).observe(
  $("coach"),
);
sky.invoke("settings").then(async (prefs) => {
  setPlatform(prefs.platform);
  setUiLanguage(prefs.locale);
  // A live guide may already have arrived while either request was pending.
  const initial = await sky.invoke("setup", "card");
  if (!$("row").lastElementChild) guide(initial);
});
