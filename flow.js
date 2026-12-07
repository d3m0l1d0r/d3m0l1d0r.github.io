import { renderPage } from "./reader.js";
// Slots keep the scroll range stable while canvases near the viewport are rendered.
export function continuous(
  reader,
  doc,
  initialRatio,
  widthFor,
  onPage,
  onPaint,
  onError,
) {
  const slots = [],
    pending = new Map(),
    near = new Set();
  let alive = true,
    frame = 0;
  function size(slot, ratio) {
    const width = widthFor(ratio);
    slot.style.width = width + "px";
    slot.style.height = width * ratio + "px";
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) {
          near.add(target);
          mount(target).catch(onError);
        } else {
          near.delete(target);
          if (!target.contains(document.getSelection()?.anchorNode))
            target.replaceChildren();
        }
      }
    },
    { root: reader, rootMargin: "85% 0px" },
  );
  function mount(slot) {
    if (slot.firstChild) return Promise.resolve(slot.firstChild);
    if (pending.has(slot)) return pending.get(slot);
    const n = +slot.dataset.page;
    const task = (async () => {
      const page = await doc.getPage(n);
      const v = page.getViewport({ scale: 1 }),
        ratio = v.height / v.width;
      if (!alive || !near.has(slot)) return;
      size(slot, ratio);
      const el = await renderPage(doc, n, widthFor(ratio));
      if (alive && near.has(slot)) {
        onPaint(el, n);
        slot.replaceChildren(el);
        return el;
      }
    })().finally(() => pending.delete(slot));
    pending.set(slot, task);
    return task;
  }
  const fragment = document.createDocumentFragment();
  for (let n = 1; n <= doc.numPages; n++) {
    const slot = document.createElement("div");
    slot.className = "slot";
    slot.dataset.page = n;
    size(slot, initialRatio);
    slots.push(slot);
    fragment.append(slot);
  }
  reader.replaceChildren(fragment);
  slots.forEach((slot) => observer.observe(slot));
  const top = (slot) =>
    slot.getBoundingClientRect().top -
    reader.getBoundingClientRect().top +
    reader.scrollTop;
  function scroll() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (!alive) return;
      const point = reader.scrollTop + reader.clientHeight * 0.38;
      let lo = 0,
        hi = slots.length - 1;
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        if (top(slots[mid]) <= point) lo = mid;
        else hi = mid - 1;
      }
      if (reader.scrollHeight - reader.scrollTop - reader.clientHeight < 2)
        lo = slots.length - 1;
      onPage(lo + 1);
    });
  }
  reader.addEventListener("scroll", scroll, { passive: true });
  return {
    async jump(n) {
      const slot = slots[n - 1];
      near.add(slot);
      reader.scrollTop =
        top(slot) - parseFloat(getComputedStyle(reader).paddingTop);
      return await mount(slot);
    },
    destroy() {
      alive = false;
      observer.disconnect();
      cancelAnimationFrame(frame);
      reader.removeEventListener("scroll", scroll);
    },
  };
}
