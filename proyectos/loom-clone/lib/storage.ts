// Almacenamiento local de grabaciones con IndexedDB.
// En el MVP guardamos los videos en el navegador. En fase 2 esto se reemplaza
// por subida a la nube (ver replica/architecture.md, rutas /api/videos).

export type Recording = {
  id: string;
  title: string;
  durationSec: number;
  createdAt: number;
  mimeType: string;
  blob: Blob;
  thumbnail?: string; // data URL de un frame del video (opcional)
};

const DB_NAME = "loom-clone";
const STORE = "recordings";

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveRecording(rec: Recording): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(rec);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function getRecording(id: string): Promise<Recording | undefined> {
  const db = await openDB();
  const rec = await new Promise<Recording | undefined>((resolve, reject) => {
    const req = db.transaction(STORE, "readonly").objectStore(STORE).get(id);
    req.onsuccess = () => resolve(req.result as Recording | undefined);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return rec;
}

export async function listRecordings(): Promise<Recording[]> {
  const db = await openDB();
  const all = await new Promise<Recording[]>((resolve, reject) => {
    const req = db.transaction(STORE, "readonly").objectStore(STORE).getAll();
    req.onsuccess = () => resolve(req.result as Recording[]);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

export async function updateTitle(id: string, title: string): Promise<void> {
  const rec = await getRecording(id);
  if (!rec) return;
  await saveRecording({ ...rec, title });
}

export async function deleteRecording(id: string): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}
