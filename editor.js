import { colorValue,palette } from "./annotations.js";
const editor = document.querySelector("#editor");
const comment = editor.querySelector("#comment");
const excerpt = editor.querySelector("#excerpt");
const source = editor.querySelector("#source");
const feedback = editor.querySelector("#feedback");
const colorField = editor.querySelector("#note-color");
for (const [name, value] of Object.entries(palette)) {
  const option = new Option(name, name);
  colorField.add(option);
}
colorField.onchange = () =>
  (excerpt.style.borderColor = colorValue(colorField.value));
let commit;
export function editNote(item, filename, color, onCommit) {
  excerpt.textContent = item.text;
  excerpt.style.borderColor = color;
  source.textContent = filename + ", p. " + item.page;
  colorField.querySelector("[data-custom]")?.remove();
  if(item.color.startsWith("#")){const o=new Option(item.color,item.color);o.dataset.custom="";colorField.add(o)}
  colorField.value = item.color;
  comment.value = item.comment || "";
  feedback.textContent = "";
  commit = onCommit;
  editor.showModal();
}
function finish(value) {
  try {
    commit(value, colorField.value);
    editor.close();
  } catch {
    feedback.textContent = "Falha ao salvar a alteração neste navegador.";
  }
}
editor.querySelector("#edit-form").onsubmit = (e) => {
  e.preventDefault();
  finish(comment.value.trim());
};
editor.querySelector("#dismiss").onclick = () => editor.close();
editor.querySelector("#remove").onclick = () => finish(null);
editor.querySelector("#copy").onclick = async () => {
  const quote = "“" + excerpt.textContent + "” (" + source.textContent + ")";
  try {
    if (!navigator.clipboard) throw Error();
    await navigator.clipboard.writeText(quote);
    feedback.textContent = "Citação copiada.";
  } catch {
    const field = document.createElement("textarea");
    field.readOnly = true;
    field.value = quote;
    editor.append(field);
    field.select();
    if (document.execCommand("copy")) {
      field.remove();
      feedback.textContent = "Citação copiada.";
    } else {
      feedback.textContent = "Copie a citação selecionada.";
      editor.addEventListener("close", () => field.remove(), { once: true });
    }
  }
};
