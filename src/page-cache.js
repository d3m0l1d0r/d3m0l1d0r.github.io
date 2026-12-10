// Keep only the current page and its neighbors, sharing in-flight renders.
import { renderPage } from "./reader.js";

export function pageCache(doc, widthFor) {
  const pages = new Map();
  let center = 0;
  function select(n) {
    center = n;
    for (const key of pages.keys()) if (Math.abs(key - n) > 1) pages.delete(key);
  }
  function get(n) {
    if (!pages.has(n)) {
      const task = doc.getPage(n).then(page => {
        const viewport = page.getViewport({scale: 1});
        return renderPage(doc, n, widthFor(viewport.height / viewport.width));
      });
      pages.set(n,task);
      task.catch(() => { if (pages.get(n) === task) pages.delete(n); });
    }
    return pages.get(n);
  }
  async function prepare(n, direction) {
    for (const candidate of [n + direction,n - direction]) {
      if (center !== n) return;
      if (candidate < 1 || candidate > doc.numPages) continue;
      try { await get(candidate); } catch { /* Retry if the reader requests it. */ }
    }
  }
  return {select,get,prepare,clear(){center=0;pages.clear();}};
}
