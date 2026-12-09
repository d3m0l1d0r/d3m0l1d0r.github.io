import { colorValue,palette } from "./annotations.js";
import { icon } from "./icons.js";

const popup = document.querySelector("#quick-actions");
const actions = popup.querySelector(".quick-buttons");
const colors = popup.querySelector(".quick-colors");
const form = popup.querySelector("form");
const field = form.querySelector("textarea");
let current, hideTimer;
export function leaveHighlight() {
  if (!current?.hover || hideTimer) return;
  hideTimer=setTimeout(()=>{hideTimer=null;if(current?.hover && !popup.matches(":hover,:focus-within"))close()},300);
}
function stay(){clearTimeout(hideTimer);hideTimer=null;}
popup.addEventListener("pointerenter",stay);
popup.addEventListener("pointerleave",leaveHighlight);
popup.addEventListener("click",()=>{if(current)current.hover=false;},true);
function close() {
  stay();
  popup.hidden = true;
  current = null;
}
function position() {
  const gap = 6;
  popup.style.left =
    Math.max(gap, Math.min(current.x, innerWidth - popup.offsetWidth - gap)) +
    "px";
  const below = current.y + gap;
  popup.style.top =
    Math.max(
      gap,
      below + popup.offsetHeight <= innerHeight - gap
        ? below
        : current.y - popup.offsetHeight - gap,
    ) + "px";
}
function apply(comment, color) {
  try {
    current.save(comment, color);
    close();
  } catch {
    current.notice("Não foi possível salvar a alteração.");
  }
}
export function showActions(item, x, y, save, notice, hover=false) {
  if (hover && current && (!current.hover || current.item.id===item.id)){stay();return;}
  stay();
  current = { item, x, y, save, notice, hover };
  actions.hidden = false;
  colors.hidden = true;
  form.hidden = true;
  popup.style.setProperty("--note-color", colorValue(item.color));
  popup.hidden = false;
  position();
}
popup.querySelector("#quick-color").onclick = () => {
  actions.hidden = true;
  colors.hidden = false;
  colors.replaceChildren();
  for (const [name, value] of Object.entries(palette)) {
    const button = document.createElement("button");
    button.style.setProperty("--note-color", value);
    button.title = name;
    button.setAttribute("aria-label", name);
    button.setAttribute("aria-pressed", current.item.color === name);
    button.innerHTML =
      '<span class="quick-dot">' +
      (current.item.color === name ? icon("check") : "") +
      "</span>";
    button.onclick = () => apply(undefined, name);
    colors.append(button);
  }
  position();
  colors.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
};
popup.querySelector("#quick-comment").onclick = () => {
  actions.hidden = true;
  form.hidden = false;
  field.value = current.item.comment || "";
  position();
  field.focus({ preventScroll: true });
};
popup.querySelector("#quick-delete").onclick = () => apply(null);
form.onsubmit = (e) => {
  e.preventDefault();
  apply(field.value.trim());
};
document.addEventListener(
  "pointerdown",
  (e) => {
    if (current && !popup.contains(e.target)) close();
  },
  true,
);
document.addEventListener("keydown", (e) => {
  if (current && e.key === "Escape") {
    e.preventDefault();
    close();
  }
});
document.querySelector("#reader").addEventListener("scroll", close);
window.addEventListener("resize", close);
