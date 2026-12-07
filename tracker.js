// This adapter runs in the attached ReadTrack document and uses its native state and timer.
const findPdf = (key) =>
  [...S.books, ...S.articles].find((book) => book.pdfKey === key);
window.pdfReader = {
  focusActive:()=>focus,
  startDate(key){return findPdf(key)?.startDate||""},
  position(key) {
    return findPdf(key)?.pdfPage || 1;
  },
  visit(key, name, total, page) {
    let book = findPdf(key);
    if (!book) {
      book = {
        id: uid(),
        pdfKey: key,
        title: name.replace(/\.pdf$/i, ""),
        author: "",
        category: "",
        totalPages: total,
        currentPage: 0,
        status: "doing",
        startDate: dk(Date.now()),
        finishDate: "",
        createdAt: Date.now(),
        cover: "",
        notes: "",
      };
      S.books.push(book);
    }
    if (
      !book.startDate || S.lastPdf !== book.id ||
      !book.lastReadAt ||
      book.pdfPage !== page ||
      book.currentPage !== page ||
      book.totalPages !== total
    ) {
      book.startDate ||= dk(Date.now());
      S.lastPdf = book.id;
      book.lastReadAt = Date.now();
      book.pdfPage = page;
      book.totalPages = total;
      book.currentPage = page;
      save();
    }
  },
  status(key) {
    const same = !!T && !!findPdf(key) && T.bookId === findPdf(key).id;
    return {
      same,
      busy: !!T,
      running: same && T.running,
      done: same && T.done,
      elapsed: same ? clock(rdMs()) : "",
      remaining: same ? clock(T.running ? T.end - Date.now() : T.rem) : "",
      phase: same
        ? T.done
          ? "Concluído"
          : T.mode === "work"
            ? "Leitura"
            : "Descanso"
        : "",
    };
  },
  start(key) {
    const book = findPdf(key);
    if (!book || (T && T.bookId !== book.id)) return;
    if (!T) tNew(book.id);
    tStart();
    render();
  },
  pause() {
    tPause();
    render();
  },
  finish(page) {
    tSave(page);
    render();
  },
  dashboard() {
    render();
  },
};

const api = window.pdfReader;
const heldFiles = new Map();
api.persistBook = (record) => {
  const books = S.books.slice(),
    index = books.findIndex((b) => b.id === record.id);
  if (index < 0) books.push(record);
  else books[index] = record;
  const state = { ...S, books };
  try {
    parent.records.setItem(KEY, JSON.stringify(state));
  } catch {
    delete record.pdfData;
    try {
      parent.records.setItem(KEY, JSON.stringify(state));
    } catch {
      throw Error(
        "Armazenamento local cheio. Não foi possível salvar o cadastro.",
      );
    }
  }
  S = state;
  if (record.pdfData) heldFiles.delete(record.pdfKey);
};
api.cacheOpenFile = async (key, file, cover) => {
  const book = findPdf(key);
  if (!book)return false;
  if(book.pdfData){if(!book.cover){book.cover=cover;save()}return true}
  heldFiles.set(key, file);
  const data = await api.encode(file);
  const current = findPdf(key);
  if (!current) return false;
  const record = { ...current, cover:current.cover||cover, pdfName: file.name, pdfData: data };
  api.persistBook(record);
  return !!record.pdfData;
};
api.prepare = async (file, bookId) => {
  let meta;
  try {
    meta = await api.inspect(file);
  } catch {
    throw Error("PDF inválido ou protegido. Escolha outro arquivo.");
  }
  const existing = findPdf(meta.pdfKey);
  if (existing && existing.id !== bookId)
    throw Error(
      "Este PDF já está vinculado a " +
        existing.title +
        ". Edite a ficha desse livro.",
    );
  const pdfData = await api.encode(file);
  heldFiles.set(meta.pdfKey, file);
  return { ...meta, pdfData };
};
api.syncTheme = () => {
  const style = document.documentElement.style;
  api.onTheme?.(
    Object.fromEntries(
      ["bg", "card", "card2", "ac", "mu", "tx", "bd"].map((k) => [
        k,
        style.getPropertyValue("--" + k),
      ]),
    ),
  );
};
function readingActions(book,pomodoro=false) {
  if(pomodoro)return book?.pdfKey?'<div class="row" style="justify-content:center"><button id="resume-pdf">Ler no Knowledge OS</button></div>':"";
  if (!book) return "";
  const message = !book.pdfKey
    ? "PDF não encontrado. Vincule um arquivo ou leia fora do aplicativo."
    : !book.pdfData
      ? "PDF vinculado por referência. Pode ser necessário localizá-lo novamente."
      : "";
  return (
    '<section class="card"><div class="row"><button class="pri" id="resume-pdf">Ler no Knowledge OS</button></div><p class="mu" role="status" id="pdf-status">' +
    message +
    '</p><label id="locate-pdf" hidden>Vincular ou localizar PDF<input id="locate-file" type="file" accept=".pdf,application/pdf"></label></section>'
  );
}
const bookView = V.book,
  dashView = V.dash;
V.book = () => readingActions(findItem(ob)) + bookView();

V.dash = () => {
  const last = S.books
    .filter((b) => b.lastReadAt)
    .sort((a, b) => b.lastReadAt - a.lastReadAt)[0];
  return dashView(last?'<section class="last"><h3>Última leitura</h3>'+bcard(last,false)+'</section>':'');
};
let outside = false;
function contextBook() {
  return findItem(!focus && cur === "book" ? ob : T?.bookId);
}
function readBook(book) {
  const file = heldFiles.get(book.pdfKey);
  if (api.onRead?.(book, file, outside)) return;
  if(!document.querySelector("#pdf-status")){ob=book.id;focus=false;go("book")}
  document.querySelector("#pdf-status").textContent =
    "PDF não encontrado. Selecione o arquivo para continuar.";
  document.querySelector("#locate-pdf").hidden = false;
}
document.addEventListener("click", (e) => {
  const button = e.target.closest("#resume-pdf,#outside-pdf");
  if (!button) return;
  outside = button.id === "outside-pdf";
  const book = contextBook();
  if (!book) return;
  if (outside && !book.pdfKey) {
    sel = book.id;
    go("read");
    return;
  }
  readBook(book);
});
document.addEventListener("change", async (e) => {
  if (e.target.id !== "locate-file") return;
  const file = e.target.files[0],
    book = contextBook(),
    status = document.querySelector("#pdf-status");
  if (!file || !book) return;
  try {
    const data = await api.prepare(file, book.id);
    if (book.pdfKey && book.pdfKey !== data.pdfKey)
      throw Error(
        "Este PDF não corresponde ao livro. Use Editar para trocar o vínculo.",
      );
    const updated = { ...book, ...data, pdfPage: book.currentPage || 1 };
    api.persistBook(updated);
    if (outside) {
      render();
      if(!document.querySelector("#pdf-status")){ob=book.id;focus=false;go("book")}
  document.querySelector("#pdf-status").textContent =
        "Arquivo localizado. Clique em Ler fora.";
      return;
    }
    readBook(updated);
  } catch (err) {
    status.textContent = err.message;
    e.target.value = "";
  }
});
