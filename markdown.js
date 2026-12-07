function escapeText(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/([\\`*_\[\]#!|~])/g, "\\$1");
}
export function downloadMarkdown(documents) {
  const lines = [];
  for (const { name, items } of documents) {
    lines.push("# " + escapeText(name), "");
    let current;
    for (const note of [...items].sort(
      (a, b) =>
        a.page - b.page ||
        a.rects[0][1] - b.rects[0][1] ||
        a.rects[0][0] - b.rects[0][0],
    )) {
      if (note.page !== current) {
        current = note.page;
        lines.push("## Página " + current, "");
      }
      lines.push(
        ...escapeText(note.text)
          .split(/\r?\n/)
          .map((line) => "> " + line),
        "",
        "**Cor:** " + escapeText(note.color),
        "",
      );
      if (note.comment)
        lines.push(
          "**Comentário**",
          "",
          ...escapeText(note.comment)
            .split(/\r?\n/)
            .map((line) => "> " + line),
          "",
        );
    }
  }
  const link = document.createElement("a");
  link.download =
    (documents.length === 1
      ? documents[0].name.replace(/\.pdf$/i, "")
      : "Biblioteca") + " — destaques.md";
  link.href = URL.createObjectURL(
    new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" }),
  );
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
