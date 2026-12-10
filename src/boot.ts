interface RecordCache {
  getItem(key:string):string|null;
  setItem(key:string,value:string):void;
  removeItem(key:string):void;
  keys():string[];
  snapshot():Record<string,string>;
}
declare global {interface Window {studyDB:IDBDatabase;records:RecordCache}}
export {};
async function boot() {
  navigator.storage?.persist?.().catch(() => {});
  const db = await new Promise<IDBDatabase>((ok, no) => {
    const r = indexedDB.open("knowledge-os", 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("records");
      r.result.createObjectStore("settings");
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
  const cache:Record<string,string> = Object.create(null);
  const tx = db.transaction("records"),
    s = tx.objectStore("records");
  await new Promise<void>((resolve) => {
    const r = s.openCursor();
    r.onsuccess = () => {
      const c = r.result;
      if (c) {
        cache[String(c.key)] = c.value;
        c.continue();
      } else resolve();
    };
  });
  function write(k:string, v:string|null) {
    const t = db.transaction("records", "readwrite");
    const store = t.objectStore("records");
    if (v === null) {
      delete cache[k];
      store.delete(k);
    } else {
      cache[k] = v;
      store.put(v, k);
    }
    t.oncomplete = () => dispatchEvent(new Event("studychange"));
    t.onerror = () => alert("Falha ao gravar no IndexedDB. Exporte um backup.");
  }
  window.studyDB = db;
  window.records = Object.assign(Object.create(null), {
    getItem: (k:string) => cache[k] ?? null,
    setItem: write,
    removeItem: (k:string) => write(k, null),
    keys: () => Object.keys(cache),
    snapshot: () => ({ ...cache }),
  });
  if (!cache["schema"]) {
    for (const k of Object.keys(localStorage))
      if (/^(knowledge-os\.|readtrack_)/.test(k))
        write(k, localStorage.getItem(k));
    write("schema", "1");
  }
  await import("./app.js");
}
boot().catch(
  (e) => {document.querySelector("#startup")?.remove();
    (document.querySelector("#reader")!.textContent =
      "Não foi possível iniciar o armazenamento local: " + e.message);},
);
