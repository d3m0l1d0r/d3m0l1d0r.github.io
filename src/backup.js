export function download(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type })),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
let handle,
  timer,
  running = false,
  dirty = false;
export function startBackup(notice) {
  const r = studyDB
    .transaction("settings")
    .objectStore("settings")
    .get("backup");
  r.onsuccess = () => (handle = r.result);
  addEventListener("studychange", () => {
    dirty = true;
    clearTimeout(timer);
    timer = setTimeout(() => save(notice), 1500);
  });
}
async function save(notice) {
  if (!handle || running || !dirty) return;
  running = true;
  dirty = false;
  try {
    if ((await handle.queryPermission({ mode: "readwrite" })) !== "granted")
      throw Error();
    const stream = await handle.createWritable();
    await stream.write(JSON.stringify(records.snapshot()));
    await stream.close();
  } catch {
    handle = null;
    notice("Reconecte o arquivo de backup ou exporte uma cópia.");
  } finally {
    running = false;
    if (dirty) save(notice);
  }
}
export async function chooseBackup(notice) {
  if (!window.showSaveFilePicker) { manual(); notice("Download do backup iniciado."); return; }
  try{handle = await showSaveFilePicker({ suggestedName: "knowledge-os.json" })}catch(e){if(e.name==="AbortError")return;return manual()}
  studyDB
    .transaction("settings", "readwrite")
    .objectStore("settings")
    .put(handle, "backup");
  dirty = true;
  await save(notice);
  if (handle) notice("Arquivo de backup conectado.");
}
export function manual() {
  download(
    "knowledge-os.json",
    JSON.stringify(records.snapshot()),
    "application/json",
  );
}
