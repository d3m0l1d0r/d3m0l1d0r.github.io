import { openPdf } from "./reader.js";
export async function inspectAttachment(file) {
  const pdf = await openPdf(new Uint8Array(await file.arrayBuffer()));
  try {
    return {
      pdfKey: pdf.fingerprints[0],
      totalPages: pdf.numPages,
      pdfName: file.name,
    };
  } finally {
    await pdf.destroy();
  }
}
export function base64File(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
export function attachedFile(book) {
  if (!book.pdfData) return null;
  const bytes = Uint8Array.from(atob(book.pdfData), (c) => c.charCodeAt(0));
  return new File([bytes], book.pdfName || book.title + ".pdf", {
    type: "application/pdf",
  });
}
