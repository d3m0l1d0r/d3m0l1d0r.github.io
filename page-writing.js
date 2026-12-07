const dialog = document.querySelector("#write-dialog");
const field = dialog.querySelector("textarea");
let draft;
let armed = false;
export function writings(id) {
  return JSON.parse(records.getItem("page-writing." + id) || "[]");
}
export function textLines(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  const ctx = canvas.getContext("2d");
  ctx.font = "32px Arial";
  const lines = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const token of paragraph.split(/(\s+)/u)) {
      if (line && ctx.measureText(line + token).width > 596) {
        lines.push(line.trimEnd());
        line = "";
      }
      for (const character of token) {
        if (ctx.measureText(line + character).width > 596) {
          lines.push(line);
          line = "";
        }
        line += character;
      }
    }
    lines.push(line);
  }
  return lines;
}
export function textImage(text) {
  const lines = textLines(text);
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = lines.length * 40;
  const ctx = canvas.getContext("2d");
  ctx.font = "32px Arial";
  ctx.fillStyle = "#151515";
  lines.forEach((line, i) => ctx.fillText(line, 1, 31 + i * 40));
  return canvas;
}
export function drawWriting(paper, page, id) {
  paper.querySelectorAll(".page-writing").forEach(el => el.remove());
  for (const note of writings(id).filter(n => n.page === page)) {
    const b = document.createElement("button");
    b.className = "page-writing";
    b.style.cssText = 'left:'+note.x*100+'%;top:'+note.y*100+'%;width:'+note.w*100+'%';
    b.setAttribute("aria-label", "Editar texto: " + note.text);
    b.append(textImage(note.text));
    b.onclick = () => edit({...note}, true);
    paper.append(b);
  }
}
function edit(note, existing) {
  draft = note;
  field.value = note.text;
  dialog.querySelector("[data-remove]").hidden = !existing;
  dialog.showModal();
  field.focus();
}
export function setupWriting(current, repaint, notice) {
  function arm(value) {
    armed = value;
    document.body.classList.toggle("placing-text", value);
  }
  for (const button of document.querySelectorAll("[data-write]")) {
    button.onclick = () => {
      if (!current()) return notice("Abra um PDF primeiro.");
      document.querySelector("#options").hidden = true;
      arm(true);
      notice("Toque na página onde deseja escrever.");
    };
  }
  document.addEventListener("keydown", e => { if (e.key === "Escape") arm(false); });
  document.querySelector("#reader").addEventListener("click", e => {
    if (!armed) return;
    const paper = e.target.closest(".paper");
    if (!paper) return;
    e.stopImmediatePropagation();
    arm(false);
    const box = paper.getBoundingClientRect();
    edit({key:crypto.randomUUID(), page:+paper.dataset.page, text:"", w:0.30,
      x:Math.min(.70, Math.max(0,(e.clientX-box.left)/box.width)),
      y:Math.max(0,(e.clientY-box.top)/box.height)}, false);
  }, true);
  dialog.querySelector("form").onsubmit = e => {
    e.preventDefault();
    if (e.submitter?.hasAttribute("data-cancel")) return dialog.close();
    const notes = writings(current()).filter(n => n.key !== draft.key);
    if (!e.submitter?.hasAttribute("data-remove")) {
      const text = field.value.trim();
      if (!text) return field.focus();
      const paper = document.querySelector('.paper[data-page="'+draft.page+'"]');
      const canvas = textImage(text);
      const height = canvas.height / canvas.width * draft.w * parseFloat(paper.style.width) / parseFloat(paper.style.height);
      if (height > 1) return notice("Divida o texto em notas menores para caber na página.");
      notes.push({...draft, text, y:Math.min(draft.y, 1-height)});
    }
    records.setItem("page-writing."+current(), JSON.stringify(notes));
    dialog.close();
    repaint();
  };
}
