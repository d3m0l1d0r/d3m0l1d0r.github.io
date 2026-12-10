import { drawWriting, setupWriting } from "./page-writing.js";
import { savePdf } from "./save-pdf.js";
import { focusDock } from "./focus-dock.js";
import {setupFind} from "./find.js";
import { icon } from "./icons.js";
import {pageCache} from "./page-cache.js";
import { openPdf } from "./reader.js";
import { colorValue, palette, readSelection, paint } from "./annotations.js";
import * as store from "./storage.js";
import { showActions, leaveHighlight } from "./quick-actions.js";
import { editNote } from "./editor.js";
import { continuous } from "./flow.js";
import { setupOptions, trackerReady, tracker } from "./options.js";
import { inspectAttachment, attachedFile, base64File } from "./attachments.js";
import { studyTools } from "./study.js";
const $ = (s) => document.querySelector(s),
  reader = $("#reader"),
  aside = $("aside");
let doc,
  id,
  items = [],
  page = 1,
  zoom = 100,
  color = "Amarelo",
  revision = 0,
  opening = 0,
  noticeTimer,
  flow,
  imported = false;
function paintPage(el, num) {
  paint(el.querySelector(".marks"), items, num);
  drawWriting(el, num, id);
}
function repaint() {
  for (const el of reader.querySelectorAll(".paper"))
    paintPage(el,+el.dataset.page);
}
function position(n) {
  page = n;
  controls();
  if (imported || tracker()?.status(id).same)
    tracker()?.visit(id, $("#name").textContent, doc.numPages, page);
}
setupOptions(
  () => ({
    id,
    page,
    name: $("#name").textContent,
    total: doc?.numPages,
    items,
    notice,
  }),
  () => {
    zoom = 100;
    show(page, true);
  },
);

function notice(text) {
  clearTimeout(noticeTimer);
  $("#message").textContent = text;
  $("#message").hidden = false;
  noticeTimer = setTimeout(() => ($("#message").hidden = true), 5000);
}
let commentsOnly = false;
function panel(open, comments = false) {
  commentsOnly = comments;
  $(".asidehead h2").textContent = comments ? "Comentários" : "Destaques";
  $(".pick").hidden = comments;
  notes();
  aside.hidden = !open;

}
const navPopup=$("#nav-popup"),navWrap=$("#nav-wrap");
function navMenu(open){navPopup.hidden=!open;$("#toggle").setAttribute("aria-expanded",open)}
navWrap.onpointerenter=e=>{if(e.pointerType==="mouse")navMenu(true)};
navWrap.onpointerleave=()=>navMenu(false);
$("#toggle").onclick=()=>navMenu(true);
$("#highlights-tab").onclick=()=>{panel(true);navMenu(false)};
navPopup.addEventListener("click",()=>navMenu(false));
document.addEventListener("pointerdown",e=>{if(!navWrap.contains(e.target))navMenu(false)});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!navPopup.hidden){navMenu(false);$("#toggle").focus()}});
$("#close").onclick = () => panel(false);
panel(false);navMenu(false);
function markerMode(active) {
  $("#focus-dot").style.background = colorValue(color);
  $("#marker").setAttribute("aria-pressed", active);
  $("#marker").title = active
    ? "Desativar modo de destaque"
    : "Ativar modo de destaque";
}
$("#marker").onclick = () =>
  markerMode($("#marker").getAttribute("aria-pressed") !== "true");
$("#visibility").onclick = () => {
  const hidden = reader.classList.toggle("hide-marks");
  $("#visibility").setAttribute("aria-pressed", !hidden);
  $("#visibility").title = hidden
    ? "Mostrar marcas no PDF"
    : "Ocultar marcas no PDF";
};
function saveChange(item) {
  const documentId = id;
  return (comment, color) => {
    const updated = store.update(documentId, item.id, comment, color);
    if (documentId !== id) return;
    items = updated;
    notes();
    repaint();
  };
}
function edit(item) {
  editNote(item, $("#name").textContent, colorValue(item.color), saveChange(item));
}
function colors() {
  for (const [name, value] of Object.entries(palette)) {
    const b = document.createElement("button");
    b.style.setProperty("--color", value);
    b.title = name;
    b.setAttribute("aria-label", "Destacar em " + name.toLowerCase());
    b.dataset.color = name;
    markerMode(true);
    b.onclick = () => {
      color = name;
      markerMode(true);
      for (const el of $("#colors").children) {
        const active = el === b;
        el.setAttribute("aria-pressed", active);
        el.innerHTML = active ? icon("check") : "";
      }
    };
    $("#colors").append(b);
    if (name === color) b.click();
    else b.setAttribute("aria-pressed", false);
  }
}
function notes() {
  const visible = commentsOnly ? items.filter(item => item.comment) : items;
  $("#count").textContent = visible.length;
  const list = $("#notes");
  list.replaceChildren();
  if (commentsOnly && !visible.length) { list.textContent = "Nenhum comentário neste PDF."; return; }
  if (!visible.length) {
    list.innerHTML =
      '<div class="empty"><i>' +
      icon("note") +
      "</i><h2>Nenhum destaque ainda</h2><p>Escolha uma cor e selecione um trecho do PDF para destacá-lo.</p></div>";
    return;
  }
  let group,lastPage;
  for (const item of [...visible].sort(
    (a, b) => a.page - b.page || a.rects[0][1] - b.rects[0][1],
  )) {
    const b = document.createElement("button"),
      label = document.createElement("small");
    b.className = "note";
    b.style.setProperty("--color", colorValue(item.color));
    if(lastPage!==item.page){
      const heading=document.createElement("h2");heading.textContent="Página "+item.page;
      group=document.createElement("ul");group.className="outline-list note-list";group.setAttribute("aria-label",heading.textContent);list.append(heading,group);lastPage=item.page;
    }
    b.append(document.createTextNode(item.text));
    if (item.comment) {
      const preview = document.createElement("span");
      preview.className = "comment-preview";
      preview.textContent = item.comment;
      b.append(preview);
    }
    b.onclick = async () => {
      const previousId = id;
      let el = reader.querySelector('.paper[data-page="' + item.page + '"]');
      if (!el) el = await show(item.page);
      if (!el || previousId !== id) return;
      reader.scrollTop +=
        el.getBoundingClientRect().top -
        reader.getBoundingClientRect().top +
        item.rects[0][1] * el.offsetHeight -
        reader.clientHeight / 3;
      edit(item);
    };
    const row=document.createElement("li");row.append(b);group.append(row);
  }
}
function controls() {
  $("#page").value = page;
  $("#total").textContent = doc.numPages;
  $("#zoom").textContent = zoom + "%";
  $("#prev").disabled = page <= 1;
  $("#next").disabled = page >= doc.numPages;
  $("#minus").disabled = zoom <= 50;
  $("#plus").disabled = zoom >= 250;
  $("#focus-zoom").textContent = $("#zoom").textContent;
  for (const id of ["prev","next","minus","plus"]) document.querySelector('[data-forward="'+id+'"]').disabled = $("#"+id).disabled;
  $("#position").textContent = "Página " + page + " de " + doc.numPages+" · "+Math.round(100*page/doc.numPages)+"%";
}
let cachedPages, cacheKey;
async function show(n = page, rebuild = false) {
  if (!doc) return;
  n = Math.min(doc.numPages, Math.max(1, n));
  if (flow && !rebuild && $("#layout").value === "flow") {
    position(n);
    return flow.jump(n);
  }
  flow?.destroy();
  flow = null;
  const ticket = ++revision;
  const direction = n < page ? -1 : 1;
  position(n);
  const style = getComputedStyle(reader),
    space =
      reader.clientWidth -
      parseFloat(style.paddingLeft) -
      parseFloat(style.paddingRight),
    height =
      reader.clientHeight -
      parseFloat(style.paddingTop) -
      parseFloat(style.paddingBottom);
  const fit = $("#fit").value;
  const scale = zoom / 100;
  const widthFor = (ratio) =>
    Math.max(
      1,
      ((fit === "page"
        ? Math.min(space, height / ratio)
        : fit === "width"
          ? space
          : Math.min(740, space)) *
        scale),
    );
  try {
    if ($("#layout").value === "flow") {
      cachedPages?.clear();cachedPages=null;
      const viewport = (await doc.getPage(n)).getViewport({ scale: 1 });
      if (ticket !== revision) return;
      flow = continuous(
        reader,
        doc,
        viewport.height / viewport.width,
        widthFor,
        (number) => {
          if (number !== page) position(number);
        },
        paintPage,
        () => {
          if (ticket === revision) notice("Falha ao renderizar página.");
        },
      );
      return await flow.jump(n);
    }
    const key = [space,height,fit,scale,devicePixelRatio].join("/");
    if (!cachedPages || key !== cacheKey) {
      cachedPages?.clear();
      cachedPages = pageCache(doc,widthFor);
      cacheKey = key;
    }
    cachedPages.select(n);
    const el = await cachedPages.get(n);
    if (ticket !== revision) return;
    el.id = "paper";
    paintPage(el,n);
    reader.replaceChildren(el);
    reader.scrollTo(0, 0);
    requestAnimationFrame(()=>{if(ticket===revision) cachedPages?.prepare(n,direction)});
    return el;
  } catch {
    if (ticket === revision) notice("Não foi possível renderizar esta página.");
  }
}
async function open(data, name, ticket, isFile = true, expected = null) {
  let pdf;
  const file = new File([data], name, { type: "application/pdf" });
  try {
    pdf = await openPdf(data);
    await trackerReady;
    if (ticket !== opening) {
      await pdf.destroy();
      return;
    }
    const old = doc;
    if (expected && pdf.fingerprints[0] !== expected) {
      await pdf.destroy();
      notice("Escolha o PDF correspondente ao item do ReadTrack.");
      return;
    }
    if (old && id !== pdf.fingerprints[0] && tracker()?.status(id).same)
      tracker().finish(page);
    flow?.destroy();
    flow = null;
    cachedPages?.clear();cachedPages=null;
    imported = isFile;
    reader.replaceChildren();
    activeFile = file;
    resetFind();doc = pdf;
    setReaderFocus(tracker()?.focusActive() || records.getItem("reader.autoFocus")==="true");
    for (const el of document.querySelectorAll("[data-needs-pdf]"))
      el.disabled = false;
    id = doc.fingerprints[0];
    page =
      isFile || tracker()?.status(id).same ? tracker()?.position(id) || 1 : 1;
    zoom = 100;
    try {
      store.remember(id, name);
    } catch {
      notice("Nome do PDF indisponível para exportação da biblioteca.");
    }
    try {
      items = store.load(id);
    } catch {
      items = [];
      notice("Não foi possível ler os destaques locais.");
    }
    $("#name").textContent = $("#footname").textContent = name;
    notes();
    const saved = JSON.parse(records.getItem("offset." + id) || "null");

    if (saved?.zoom) zoom = saved.zoom;
    await show();
    if (saved?.page===page) {
      const el = reader.querySelector('.paper[data-page="' + page + '"]');
      if (el)
        reader.scrollTop +=
          el.getBoundingClientRect().top -
          reader.getBoundingClientRect().top +
          saved.y * el.offsetHeight;
      reader.scrollLeft = saved.x * reader.scrollWidth;
    }
    if (old) await old.destroy();
    if (isFile && ticket === opening) {
      try {
        const coverPage=await pdf.getPage(1),view=coverPage.getViewport({scale:144/coverPage.getViewport({scale:1}).width}),thumb=document.createElement('canvas');
        thumb.width=view.width;thumb.height=view.height;
        await coverPage.render({canvasContext:thumb.getContext('2d'),viewport:view}).promise;
        if(ticket!==opening)return;
        if (!(await tracker().cacheOpenFile(id, file,thumb.toDataURL('image/jpeg',.72))))
          notice(
            "Livro salvo por referência. Ao reabrir, selecione novamente o PDF.",
          );
      } catch {
        notice("O PDF abriu, mas não foi possível guardar uma cópia local.");
      }
    }
  } catch (e) {
    if (ticket === opening)
      notice(
        e.name === "PasswordException"
          ? "Este PDF requer senha. Abra uma cópia desbloqueada."
          : "Não foi possível abrir o arquivo PDF.",
      );
  }
}
let activeFile;
trackerReady.then(() => {
  const api = tracker();
  if (!api) return;
  api.inspect = inspectAttachment;
  api.encode = base64File;
  api.onRead = (book, held, outside) => {
    const same = book.pdfKey === id;
    const file = same ? activeFile : held || attachedFile(book);
    if (!file) return false;
    if (outside) {
      const link = document.createElement("a");
      const url = URL.createObjectURL(file);
      link.href = url + "#page=" + (book.currentPage || 1);
      link.target = "_blank";
      link.rel = "noopener";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 120000);
      return true;
    }
    $("#tracker").close();
    if (same) {
      if(api.focusActive())setReaderFocus(true);
      imported = true;
      show(book.pdfPage || book.currentPage || page);
      reader.focus();
      return true;
    }
    const ticket = ++opening;
    file
      .arrayBuffer()
      .then((data) =>
        open(new Uint8Array(data), file.name, ticket, true, book.pdfKey),
      )
      .catch(() => notice("Não foi possível ler o PDF vinculado."));
    return true;
  };
});
$("#open").onclick = () => {
  $("#file").click();
};

$("#file").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const ticket = ++opening;
  e.target.value = "";
  try {
    await open(
      new Uint8Array(await file.arrayBuffer()),
      file.name,
      ticket,
      true,
    );
  } catch {
    notice("Falha ao ler o arquivo.");
  }
};
$("#prev").onclick = () => show(page - 1);
$("#next").onclick = () => show(page + 1);
$("#page").onchange = (e) => {
  const n = Number(e.target.value);
  show(Number.isInteger(n) && n > 0 ? n : page);
};
$("#page").onkeydown = (e) => {
  if (e.key === "Enter") e.target.blur();
};
for (const [selector, delta] of [
  ["#plus", 25],
  ["#minus", -25],
])
  $(selector).onclick = () => {
    zoom = Math.max(50, Math.min(250, zoom + delta));
    show(page, true);
  };
function highlight() {
  if (!doc || $("#marker").getAttribute("aria-pressed") !== "true") return;
  const paper = getSelection()?.anchorNode?.parentElement?.closest(".paper");
  if (!paper || !reader.contains(paper)) return;
  const selection = readSelection(paper, +paper.dataset.page, color);
  if (!selection) return;
  try {
    items = store.append(id, selection);
    getSelection().removeAllRanges();
    notes();
    repaint();
  } catch {
    notice("Não foi possível salvar o destaque neste navegador.");
  }
}
function highlightActions(e) {
  if (
    (e.type === "click" && !getSelection().isCollapsed) ||
    reader.classList.contains("hide-marks")
  )
    return;
  const paper = e.target.closest(".paper");
  if (!paper) return leaveHighlight();
  const box = paper.getBoundingClientRect(),
    x = (e.clientX - box.left) / box.width,
    y = (e.clientY - box.top) / box.height;
  const item = items.findLast(
    (note) =>
      note.page === +paper.dataset.page &&
      note.rects.some(
        ([l, t, w, h]) => x >= l && x <= l + w && y >= t && y <= t + h,
      ),
  );
  if (!item) return leaveHighlight();
  e.preventDefault();
  showActions(item, e.clientX, e.clientY, saveChange(item), notice, e.type === "pointermove");
}
reader.addEventListener("pointermove",e=>{if(e.pointerType==="mouse" && !e.buttons && getSelection().isCollapsed) highlightActions(e)});
reader.addEventListener("pointerleave",leaveHighlight);
reader.addEventListener("contextmenu", highlightActions);
reader.addEventListener("click", highlightActions);
reader.addEventListener("pointerup", (e) => {
  if (e.button === 0) setTimeout(highlight, 0);
});
reader.addEventListener("keyup", (e) => {
  if (e.key === "Shift") highlight();
});
let width = reader.clientWidth,
  height = reader.clientHeight;
new ResizeObserver(() => {
  if (reader.clientWidth !== width || reader.clientHeight !== height) {
    width = reader.clientWidth;
    height = reader.clientHeight;
    show(page, true);
  }
}).observe(reader);
colors();
studyTools(() => ({ doc, id, page, items, file: activeFile, show, notice }));
$("#intro-open").onclick = () => $("#file").click();

reader.addEventListener("scroll", () => {
  const el = reader.querySelector('.paper[data-page="' + page + '"]');
  if (el && id)
    records.setItem(
      "offset." + id,
      JSON.stringify({
        page,
        zoom,
        x: reader.scrollLeft / reader.scrollWidth,
        y:
          (reader.getBoundingClientRect().top -
            el.getBoundingClientRect().top) /
          el.offsetHeight,
      }),
    );
});

for (const sel of [
  "#session",
  "#next",
  "#prev",
  "#page",
  "#plus",
  "#minus",
  "#marker",
]) {
  const el = $(sel);
  el.dataset.needsPdf = "";
  el.disabled = true;
}

const toggleDock = focusDock(() => panel(true,true));
setupWriting(() => id, repaint, notice);
for (const b of document.querySelectorAll("[data-save-pdf]")) b.onclick = async () => {
  if (!doc) return notice("Abra um PDF primeiro.");
  $("#options").hidden = true;
  b.disabled = true;
  try { await savePdf({doc,id,items,file:activeFile}); notice("PDF anotado salvo."); }
  catch(e) { if(e.name !== "AbortError") notice("Falha ao salvar o PDF: "+e.message); }
  finally { b.disabled = false; }
};
function setReaderFocus(enabled){
  panel(false);
  toggleDock(Boolean(enabled));
  document.body.classList.toggle("reader-focus",enabled);
  $("#exit-reader-focus").hidden=!enabled;
  $("#reader-focus").setAttribute("aria-pressed",String(enabled));
  $("#reader-focus").textContent=enabled?"Sair do foco":"Modo foco";
}
$("#reader-focus").onclick=()=>{setReaderFocus(!document.body.classList.contains("reader-focus"));$("#options").hidden=true;$("#more").setAttribute("aria-expanded","false");reader.focus()};
$("#exit-reader-focus").onclick=()=>{setReaderFocus(false);$("#more").focus()};
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!document.querySelector("dialog[open]")&&document.body.classList.contains("reader-focus"))$("#exit-reader-focus").click()});
for(const [selector,key] of [["#auto-focus-pdf","reader.autoFocus"],["#pdf-dates","reader.dates"]]){
 const field=$(selector);field.checked=records.getItem(key)==="true";field.onchange=()=>{records.setItem(key,String(field.checked));updateReadingDates()};
}
function updateReadingDates(){
 const dates=$("#reading-dates");dates.hidden=!id||!$("#pdf-dates").checked;
 if(dates.hidden)return;
 const start=tracker()?.startDate(id),today=new Date().toLocaleDateString("pt-BR");
 dates.textContent=(start?"Início: "+start.split("-").reverse().join("/")+" · ":"")+"Hoje: "+today;
}
setInterval(updateReadingDates,1000);

const resetFind=setupFind(()=>({doc,id,page,show}));

$("#menu-search").onclick = () => { $("#options").hidden=true; $("#more").setAttribute("aria-expanded","false"); $("#find-open").click(); };
