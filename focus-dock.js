export function focusDock(onComments) {
  const $ = selector => document.querySelector(selector);
  const dock = $("#focus-dock");
  const tools = $("#focus-tools");
  const auto = $("#dock-auto");
  const position = $("#dock-position");
  let timer;
  function reveal() {
    clearTimeout(timer);
    tools.inert = false;
    dock.classList.remove("retracted");
    timer = setTimeout(() => {
      if (!auto.checked || dock.matches(":hover") || dock.querySelector(":focus-visible")) return;
      tools.inert = true;
      dock.classList.add("retracted");
    }, 1600);
  }
  position.value = records.getItem("focus.dock") || "top";
  auto.checked = records.getItem("focus.hide") !== "false";
  function apply() { dock.dataset.position = position.value; reveal(); }
  position.onchange = () => { records.setItem("focus.dock", position.value); apply(); };
  auto.onchange = () => { records.setItem("focus.hide", String(auto.checked)); apply(); };
  for (const event of ["pointerenter","pointerleave","focusin","focusout"]) dock.addEventListener(event,reveal);
  $("#focus-handle").onclick = () => { reveal(); tools.querySelector("button").focus(); };
  dock.addEventListener("click", e => {
    const target = e.target.closest("[data-forward]")?.dataset.forward;
    if (target === "focus-comments") onComments();
    else if (target) document.getElementById(target).click();
  });
  apply();
  return enabled => { dock.hidden = !enabled; if (enabled) reveal(); };
}
