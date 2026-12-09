import {normalizeHex} from "./hex-color.js";
export const palette = {
  Amarelo: "#e9c66e",
  Verde: "#8ebda1",
  Azul: "#90b2d8",
  Lavanda:"#c4a9eb",
  Laranja:"#efb384",
  Turquesa:"#80c6c1",
  Coral:"#ed9a91",
  Rosa: "#dba0b2",
};
export function colorValue(key){return normalizeHex(key)||palette[key]||palette.Amarelo}
export function readSelection(paper, page, color) {
  const s = getSelection();
  if (!s.rangeCount || s.isCollapsed) return;
  const range = s.getRangeAt(0),
    layer = paper.querySelector(".textLayer");
  if (!layer?.contains(range.commonAncestorContainer)) return;
  const text = s.toString().trim();
  if (!text) return;
  const box = paper.getBoundingClientRect(),
    rects = [];
  for (const span of layer.querySelectorAll("span[role=presentation]")) {
    if (!span.firstChild || !range.intersectsNode(span)) continue;
    const part = document.createRange();
    part.selectNodeContents(span);
    if (span.contains(range.startContainer))
      part.setStart(range.startContainer, range.startOffset);
    if (span.contains(range.endContainer))
      part.setEnd(range.endContainer, range.endOffset);
    for (const r of part.getClientRects())
      if (r.width > 0 && r.height > 0)
        rects.push([
          (r.left - box.left) / box.width,
          (r.top - box.top) / box.height,
          r.width / box.width,
          r.height / box.height,
        ]);
  }
  if (rects.length) return { page, color, text, rects };
}
export function paint(marks, items, page) {
  marks.replaceChildren();
  for (const item of items.filter((i) => i.page === page))
    for (const [x, y, w, h] of item.rects) {
      const el = document.createElement("b");
      Object.assign(el.style, {
        left: x * 100 + "%",
        top: y * 100 + "%",
        width: w * 100 + "%",
        height: h * 100 + "%",
        background: colorValue(item.color),
      });
      marks.append(el);
    }
}
