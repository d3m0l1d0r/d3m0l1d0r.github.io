import { PDFDocument, rgb, BlendMode, degrees, PDFHexString, StandardFonts } from "pdf-lib";
import { colorValue } from "./annotations.js";
import { writings, textImage, textLines } from "./page-writing.js";
import { download } from "./backup.js";
export async function savePdf(c) {
    const name = "Anotado - " + c.file.name;
    let handle;
    if (window.showSaveFilePicker) {
      try {
        handle = await window.showSaveFilePicker({suggestedName:name,types:[{description:"PDF",accept:{"application/pdf":[".pdf"]}}]});
      } catch (e) {
        if (e.name !== "SecurityError" && e.name !== "NotAllowedError") throw e;
      }
    }
    const out = await PDFDocument.load(await c.file.arrayBuffer());
    for (const note of c.items) {
      const p = out.getPage(note.page - 1),
        v = (await c.doc.getPage(note.page)).getViewport({ scale: 1 }),
        color = colorValue(note.color)
          .slice(1)
          .match(/../g)
          .map((s) => parseInt(s, 16) / 255);
      for (const [x, y, w, h] of note.rects) {
        const [a, b] = v.convertToPdfPoint(x * v.width, y * v.height),
          [d, e] = v.convertToPdfPoint((x + w) * v.width, (y + h) * v.height);
        p.drawRectangle({
          x: Math.min(a, d),
          y: Math.min(b, e),
          width: Math.abs(a - d),
          height: Math.abs(b - e),
          color: rgb(...color),
          opacity: 0.45,
          blendMode: BlendMode.Multiply,
        });
      }
    }
    const font = await out.embedFont(StandardFonts.Helvetica);
    const supported = new Set(font.getCharacterSet());
    for (const note of writings(c.id)) {
      const page = out.getPage(note.page-1);
      const viewport = (await c.doc.getPage(note.page)).getViewport({scale:1});
      const width = note.w * viewport.width;
      const unit = width / 600;
      const left = note.x * viewport.width;
      const top = note.y * viewport.height;
      const lines = textLines(note.text);
      if (lines.every(line => [...line].every(ch => supported.has(ch.codePointAt(0))))) {
        lines.forEach((line,i) => {
          const [x,y] = viewport.convertToPdfPoint(left+unit, top+(31+40*i)*unit);
          page.drawText(line,{x,y,font,size:32*unit/viewport.scale,rotate:degrees(viewport.rotation),color:rgb(.08,.08,.08)});
        });
        continue;
      }
      const image = await out.embedPng(textImage(note.text).toDataURL());
      const height = width * image.height / image.width;
      const [x,y] = viewport.convertToPdfPoint(note.x*viewport.width,note.y*viewport.height+height);
      page.drawImage(image,{x,y,width:width/viewport.scale,height:height/viewport.scale,rotate:degrees(viewport.rotation)});
    }
    const fingerprint = PDFHexString.of(crypto.randomUUID().replaceAll("-",""));
    out.context.trailerInfo.ID = out.context.obj([fingerprint,fingerprint]);
    const bytes = await out.save();
    if (handle) {
      const stream = await handle.createWritable();
      await stream.write(bytes);
      await stream.close();
    } else download(name,bytes,"application/pdf");
}
