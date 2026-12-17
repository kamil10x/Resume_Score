// Saves the in-progress check so it survives a page reload.
// Text goes in sessionStorage (this tab only); the PDF goes in IndexedDB,
// which can hold files. Everything is cleared on sign-out.

const TEXT_KEY = "resumeDraft";
const DB_NAME = "resume-scorer";
const STORE = "files";
const FILE_KEY = "resume";

export const loadDraftText = () => {
  try {
    return JSON.parse(sessionStorage.getItem(TEXT_KEY)) || {};
  } catch {
    return {};
  }
};

export const saveDraftText = (draft) => {
  try {
    sessionStorage.setItem(TEXT_KEY, JSON.stringify(draft));
  } catch {
    // Storage full or blocked: keep working in memory only.
  }
};

const openDb = () =>
  new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

const withStore = async (mode, fn) => {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const result = fn(tx.objectStore(STORE));
    tx.oncomplete = () => {
      db.close();
      resolve(result?.result);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
};

export const saveDraftFile = (file) =>
  withStore("readwrite", (s) => (file ? s.put(file, FILE_KEY) : s.delete(FILE_KEY))).catch(() => {});

export const loadDraftFile = async () => {
  try {
    const saved = await withStore("readonly", (s) => s.get(FILE_KEY));
    if (!saved) return null;
    // Some browsers return a Blob; rebuild a File so the name is kept.
    return saved instanceof File ? saved : new File([saved], saved.name || "resume.pdf", { type: "application/pdf" });
  } catch {
    return null;
  }
};

export const clearDraft = () => {
  sessionStorage.removeItem(TEXT_KEY);
  return saveDraftFile(null);
};
