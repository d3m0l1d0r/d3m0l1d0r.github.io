import {setupCommands} from "./commands.js";
import {setupDrawer} from "./menus.js";
import themeScript from "./theme.js" with {type:"text"};
import styles from "./style.css" with {type:"text"};
import design from "./design.css" with {type:"text"};
import trackHTML from "./readtrack.html" with { type: "text" };
import adapter from "./tracker.js" with { type: "text" };
import { downloadMarkdown } from "./markdown.js";
import * as store from "./storage.js";
const $ = (s) => document.querySelector(s);
window.readTrackHighlights = store.load;
setupCommands(document);
const frame = $("#rt-frame");
const brandReady = new Promise(ok=>setTimeout(ok,matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 450));

export const trackerReady = new Promise((resolve) => {
  frame.addEventListener("load", async () => { await brandReady; $("#tracker").showModal(); $("#startup").remove(); setupDrawer(frame.contentDocument); setupCommands(frame.contentDocument); resolve(); }, { once: true });
  frame.srcdoc = trackHTML.replace('<script src="src/theme.js"></script>',()=>"<script>"+themeScript+"</script>").replace("</head>",()=>"<style>"+styles.split("/* Dashboard components */")[1].split("/* Shared components */")[0]+design+styles.split("/* Shared components */")[1]+"</style></head>").replace("/*NAV_ICONS*/{}",()=>JSON.stringify(APP_ICONS)).replace(
    "</body>",
    () => "<script>" + adapter + "</script></body>",
  );
});
export function tracker() {
  return frame.contentWindow.pdfReader;
}
export function setupOptions(current, resize) {
  const box = $("#more-wrap"),
    menu = $("#options"),
    more = $("#more");
  function toggle(on) {
    menu.hidden = !on;
    more.setAttribute("aria-expanded", on);
  }
  let pinned = false;
  function close() {
    pinned = false;
    toggle(false);
  }
  more.onclick = () => {
    pinned = !pinned;
    toggle(pinned);
  };
  box.onpointerenter = (e) => {
    if (e.pointerType === "mouse") toggle(true);
  };
  box.onpointerleave = () => {
    if (!pinned && !box.contains(document.activeElement)) close();
  };
  box.addEventListener("focusout", (e) => {
    if (!box.contains(e.relatedTarget)) close();
  });
  document.addEventListener("pointerdown", (e) => {
    if (!box.contains(e.target)) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !menu.hidden) {
      close();
      more.focus();
    }
  });
  for (const selector of ["#layout", "#fit"]) {
    const field = $(selector),
      key = "knowledge-os.view." + field.id;
    try {
      const value = window.records.getItem(key);
      if (Array.from(field.options).some((o) => o.value === value))
        field.value = value;
    } catch {}
    field.onchange = () => {
      try {
        window.records.setItem(key, field.value);
      } catch {}
      resize();
      close();
    };
  }
  $("#full").onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      current().notice("Tela cheia indisponível neste navegador.");
    }
    close();
  };
  document.addEventListener(
    "fullscreenchange",
    () =>
      ($("#full").textContent = document.fullscreenElement
        ? "Sair da tela cheia"
        : "Tela cheia"),
  );
  function exportNotes(all) {
    const c = current();
    try {
      const docs = all ? store.documents() : [{ name: c.name, items: c.items }];
      if (docs.some((d) => d.items.length)) downloadMarkdown(docs);
      else c.notice("Nenhum destaque para exportar.");
    } catch {
      c.notice("Falha ao exportar os destaques.");
    }
    close();
  }
  $("#export").onclick = () => exportNotes(false);
  $("#export-all").onclick = () => exportNotes(true);
  function refresh() {
    const c = current(),
      api = tracker();
    if (!c.id || !api) return;
    const s = api.status(c.id);
    const indicator = $("#elapsed");
    indicator.hidden = !s.same;
    indicator.disabled = s.done;
    indicator.title = s.same
      ? (s.running ? "Pausar" : "Continuar") + " · Tempo lido: " + s.elapsed
      : "";
    indicator.textContent = s.same
      ? (s.running ? "● " : "Ⅱ ") + s.phase + " · " + s.remaining
      : "";
    $("#session").disabled = s.done;
    $("#session").textContent = s.same
      ? s.running
        ? "Pausar sessão"
        : "Continuar sessão"
      : "Iniciar sessão de leitura";
    $("#end-session").hidden = !s.same;
  }
  $("#session").onclick = async () => {
    await trackerReady;
    const c = current(),
      api = tracker(),
      s = api.status(c.id);
    if (s.busy && !s.same) {
      c.notice("Finalize a sessão atual no ReadTrack antes de iniciar outra.");
      return;
    }
    api.visit(c.id, c.name, c.total, c.page);
    if (s.running) api.pause();
    else api.start(c.id);
    refresh();
    close();
  };
  $("#elapsed").onclick = () => $("#session").click();
  $("#end-session").onclick = () => {
    tracker().finish(current().page);
    refresh();
    close();
  };
  $("#dashboard").onclick = async () => {
    close();
    await trackerReady;
    tracker().dashboard();
    $("#tracker").showModal();
  };
  $("#back").onclick = () => {$("#tracker").close();if(tracker()?.focusActive()&&!document.body.classList.contains("reader-focus"))$("#reader-focus").click()};
  setInterval(refresh, 500);
}
