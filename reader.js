import {
  getDocument,
  GlobalWorkerOptions,
  TextLayer,
} from "pdfjs-dist/build/pdf.mjs";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs" with { type: "text" };
import assets from "./assets.json";
GlobalWorkerOptions.workerSrc = URL.createObjectURL(
  new Blob([worker], { type: "text/javascript" }),
);
function bytes(name) {
  return Uint8Array.from(atob(assets[name]), (c) => c.charCodeAt(0));
}
class CMaps {
  async fetch({ name }) {
    return { cMapData: bytes(name + ".bcmap"), compressionType: 1 };
  }
}
class Fonts {
  async fetch({ filename }) {
    return bytes(filename);
  }
}
export function openPdf(data) {
  return getDocument({
    data,
    isEvalSupported: false,
    useWorkerFetch: false,
    CMapReaderFactory: CMaps,
    StandardFontDataFactory: Fonts,
  }).promise;
}
export async function renderPage(doc, n, width) {
  const page = await doc.getPage(n);
  const viewport = page.getViewport({
    scale: width / page.getViewport({ scale: 1 }).width,
  });
  const wrap = document.createElement("div");
  wrap.className = "paper";
  wrap.dataset.page = n;
  wrap.style.width = viewport.width + "px";
  wrap.style.height = viewport.height + "px";
  wrap.style.setProperty("--scale-factor", viewport.scale);
  const canvas = document.createElement("canvas");
  const ratio = Math.min(
    devicePixelRatio || 1,
    2,
    Math.sqrt(16000000 / (viewport.width * viewport.height)),
  );
  canvas.width = Math.max(1, Math.floor(viewport.width * ratio));
  canvas.height = Math.max(1, Math.floor(viewport.height * ratio));
  const marks = document.createElement("div");
  marks.className = "marks";
  const layer = document.createElement("div");
  layer.className = "textLayer";
  wrap.append(canvas, marks, layer);
  await Promise.all([
    page.render({
      canvasContext: canvas.getContext("2d"),
      viewport,
      transform: [ratio, 0, 0, ratio, 0, 0],
    }).promise,
    new TextLayer({
      container: layer,
      viewport,
      textContentSource: page.streamTextContent(),
    }).render(),
  ]);
  return wrap;
}
