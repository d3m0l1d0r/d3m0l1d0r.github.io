const prefix = "knowledge-os.highlights.v1.";
function save(id, items) {
  window.records.setItem(prefix + id, JSON.stringify(items));
  return items;
}
function newId() {
  return Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) =>
    n.toString(16).padStart(8, "0"),
  ).join("");
}
export function load(id) {
  const items = JSON.parse(window.records.getItem(prefix + id) || "[]");
  if (!Array.isArray(items)) throw Error("Dados locais inválidos");
  // Older highlights had no identifiers. Persist them before editing individual notes.
  if (items.some((item) => !item.id)) {
    for (const item of items) item.id ||= newId();
    save(id, items);
  }
  return items;
}
export function append(id, note) {
  return save(id, [...load(id), { ...note, id: newId() }]);
}
export function update(id, noteId, comment, color) {
  const items = load(id);
  const index = items.findIndex((item) => item.id === noteId);
  if (index < 0) throw Error("Destaque indisponível");
  if (comment === null) items.splice(index, 1);
  else {
    if (comment !== undefined) items[index].comment = comment;
    if (color !== undefined) items[index].color = color;
  }
  return save(id, items);
}
export function remember(id, name) {
  window.records.setItem("knowledge-os.filename." + id, name);
}
export function documents() {
  return window.records.keys()
    .filter((key) => key.startsWith(prefix))
    .map((key) => {
      const id = key.slice(prefix.length);
      return {
        name:
          window.records.getItem("knowledge-os.filename." + id) || "PDF " + id,
        items: load(id),
      };
    })
    .filter((doc) => doc.items.length);
}
