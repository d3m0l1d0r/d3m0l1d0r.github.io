import {icon} from "./icons.js";
import { savePdf } from "./save-pdf.js";
import { createWorker } from "tesseract.js";
import { download, startBackup, chooseBackup, manual } from "./backup.js";
import { colorValue,palette } from "./annotations.js";
const $ = (s) => document.querySelector(s);
const read = (k, def) => JSON.parse(records.getItem(k) || JSON.stringify(def));
const put = (k, v) => records.setItem(k, JSON.stringify(v));
const result = $("#results"),
  dialog = $("#study-dialog");
function line(t) {
  const p = document.createElement("p");
  p.textContent = t;
  result.append(p);
}
function button(parent, t, fn) {
  const b = document.createElement("button");
  b.textContent = t;
  b.onclick = async () => {
    b.disabled = true;
    try {
      await fn();
    } catch (e) {
      if (e.name !== "AbortError") line(e.message);
    } finally {
      b.disabled = false;
    }
  };
  parent.append(b);
  return b;
}
function field(label, value = "") {
  const l = document.createElement("label"),
    el = document.createElement("textarea");
  l.textContent = label;
  el.value = value;
  l.append(el);
  result.append(l);
  return el;
}
export function studyTools(current) {
  const tools = $("#study-tools");
  const notice = (t) => current().notice(t);
  startBackup(notice);
  const actions=new Map();
  function present(group){
    result.replaceChildren();$("#study-heading").textContent=group;
    $("#pdf-settings").hidden=group!=="PDF";$("#file-exports").hidden=group!=="Exportações";
    for(const [name,b] of actions){
      const section=/Exportar|backup/i.test(name)?"Exportações":"PDF";
      b.hidden=section!==group||["Buscar","OCR da página","Sumário","Marcadores"].includes(name);
    }
    dialog.showModal();
  }
  window.addEventListener("study-settings",e=>present(e.detail));
  for(const trigger of document.querySelectorAll("[data-reader-tool]"))trigger.onclick=()=>{const name=trigger.dataset.readerTool;present(name);actions.get(name).click()};
  $("#study-close").onclick = () => dialog.close();
  function action(name, fn, needs = true) {
    actions.set(name,button(tools, name, async () => {
      result.replaceChildren();
      const c = current();
      if (needs && !c.doc) {
        line("Abra um PDF primeiro.");
        return;
      }
      await fn(c);
    }));
  }
  function jump(c, n) {
    dialog.close();
    c.show(n);
  }
  action(
    "Sobre o sistema",
    () =>
      line(
        "Knowledge OS reúne leitura de PDFs, destaques e comentários. Use o ReadTrack para acompanhar sessões de estudo, metas e seu calendário.",
      ),
    false,
  );
  action("Sumário", async (c) => {
    const entries = await c.doc.getOutline();
    if (!entries?.length) return line("Este PDF não contém sumário.");
    async function walk(entries,parent) {
      const list=document.createElement("ol");list.className="outline-list";parent.append(list);
      for(const entry of entries){
        const row=document.createElement("li");list.append(row);
        const dest=typeof entry.dest==="string"?await c.doc.getDestination(entry.dest):entry.dest;
        if(dest){
          const n=(typeof dest[0]==="number"?dest[0]:await c.doc.getPageIndex(dest[0]))+1;
          const link=button(row,entry.title,()=>jump(c,n));
          const page=document.createElement("small");page.textContent="Pág. "+n;link.append(page);
        }else row.append(document.createTextNode(entry.title));
        if(entry.items?.length)await walk(entry.items,row);
      }
    }
    await walk(entries,result);
  });
  action("Marcadores", (c) => {
    const k = "bookmarks." + c.id,
      marks = read(k, []);
    button(
      result,
      marks.includes(c.page) ? "Remover página atual" : "Marcar página atual",
      () => {
        put(
          k,
          marks.includes(c.page)
            ? marks.filter((n) => n !== c.page)
            : [...marks, c.page],
        );
        dialog.close();
      },
    );
    if(!marks.length)return line("Nenhuma página marcada.");
    const list=document.createElement("ol");list.className="outline-list";result.append(list);
    for(const n of [...marks].sort((a,b)=>a-b)){const row=document.createElement("li");list.append(row);button(row,"Página "+n,()=>jump(c,n))}

  });
  const appearance=$("#page-theme");
  function applyTheme(){const night=read("night",false);document.body.classList.toggle("night",night);appearance.innerHTML=icon(night?"moon":"sun");appearance.title=night?"Página escura · mudar para clara":"Página clara · mudar para escura";appearance.setAttribute("aria-pressed",String(night))}
  appearance.onclick=()=>{put("night",!read("night",false));applyTheme()};
  applyTheme();
  action("Comentários ao passar o mouse", (c) => {
    const k = "hover." + c.id;
    for (const value of ["Mostrar", "Mostrar até 100 caracteres", "Desativar"])
      button(
        result,
        (read(k, "Mostrar") === value ? "Selecionado · " : "") + value,
        () => {
          put(k, value);
          dialog.close();
        },
      );
  });
  $("#reader").addEventListener("mousemove", (e) => {
    const el = e.target.closest(".paper");
    const tip=$("#comment-tip");tip.hidden=true;
    if (!el) return;
    const c = current(),
      mode = read("hover." + c.id, "Mostrar"),
      box = el.getBoundingClientRect(),
      x = (e.clientX - box.left) / box.width,
      y = (e.clientY - box.top) / box.height;
    const note = c.items.findLast(
      (i) =>
        i.page === +el.dataset.page &&
        i.rects.some(
          ([a, b, w, h]) => x >= a && x <= a + w && y >= b && y <= b + h,
        ),
    );
    tip.textContent =
      mode === "Desativar" || $("#reader").classList.contains("hide-marks")
        ? ""
        : (note?.comment || "").slice(0, mode === "Mostrar" ? Infinity : 100);
    if(tip.textContent){tip.style.setProperty("--annotation",colorValue(note.color));tip.hidden=false;tip.style.left=Math.min(innerWidth-tip.offsetWidth-8,Math.max(8,e.clientX-16))+"px";tip.style.top=Math.max(6,e.clientY-tip.offsetHeight-12)+"px"}
  });
  for(const event of ["pointerleave","scroll","pointerdown","contextmenu"])$("#reader").addEventListener(event,()=>$("#comment-tip").hidden=true);
  action("Exportar Obsidian", (c) => {
    let text =
      "---\nsource: " + JSON.stringify(c.file.name) + "\ntype: estudo\n---\n";
    const ref = (n) => "[[" + c.file.name + "#page=" + n + "]]";
    for (const n of c.items)
      text +=
        "\n" +
        ref(n.page) +
        "\n> " +
        n.text.replace(/\n/g, "\n> ") +
        "\n" +
        (n.comment || "") +
        "\n";
    download(c.file.name + ".md", text, "text/markdown");
  });
  action("Exportar PDF destacado", savePdf);
  action("OCR da página", async (c) => {
    line("Reconhecendo texto em português…");
    const p = await c.doc.getPage(c.page),
      v = p.getViewport({ scale: 2 }),
      canvas = document.createElement("canvas");
    canvas.width = v.width;
    canvas.height = v.height;
    await p.render({ canvasContext: canvas.getContext("2d"), viewport: v })
      .promise;
    const base = new URL("./ocr/", location.href).href;
    const worker = await createWorker("por", 1, {
      workerPath: base + "worker.min.js",
      corePath: base + "tesseract-core-lstm.wasm.js",
      langPath: base,
    });
    try {
      const r = await worker.recognize(canvas);
      put("ocr." + c.id + "." + c.page, r.data.text);
      result.replaceChildren();
      line(r.data.text || "Nenhum texto encontrado.");
    } finally {
      await worker.terminate();
    }
  });
  action("Backup automático", () => chooseBackup(notice), false);
  action("Baixar backup", manual, false);
  action(
    "Restaurar backup",
    () => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = ".json";
      result.append(input);
      input.onchange = async () => {
        try {
          const data = JSON.parse(await input.files[0].text());
          if (
            data.schema !== "1" ||
            Object.values(data).some((v) => typeof v !== "string")
          )
            throw Error();
          if (!confirm("Substituir os dados locais pelos do backup?")) return;
          const tx = studyDB.transaction("records", "readwrite"),
            s = tx.objectStore("records");
          s.clear();
          for (const [k, v] of Object.entries(data)) s.put(v, k);
          tx.oncomplete = () => location.reload();
        } catch {
          line("Backup inválido.");
        }
      };
    },
    false,
  );
}
