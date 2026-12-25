// الحفظ المحلي: IndexedDB (سعة كبيرة) مع بديل localStorage.
// واجهة بسيطة get/set/del — لو أردنا لاحقاً مزامنة سحابية نضيف محوّلاً (adapter) آخر بنفس الواجهة.

const DB_NAME = 'englishpath';
const STORE = 'kv';
const LS_PREFIX = 'englishpath:';

let dbPromise = null;

function openDB() {
  if (!('indexedDB' in globalThis)) return Promise.reject(new Error('IndexedDB unavailable'));
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function run(mode, fn) {
  return openDB().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  }));
}

export const storage = {
  async get(key) {
    try {
      return await run('readonly', (s) => s.get(key));
    } catch {
      const raw = localStorage.getItem(LS_PREFIX + key);
      return raw ? JSON.parse(raw) : undefined;
    }
  },
  async set(key, value) {
    try {
      await run('readwrite', (s) => s.put(value, key));
    } catch {
      localStorage.setItem(LS_PREFIX + key, JSON.stringify(value));
    }
  },
  async del(key) {
    try {
      await run('readwrite', (s) => s.delete(key));
    } catch { /* ignore */ }
    localStorage.removeItem(LS_PREFIX + key);
  },
  /** نطلب من المتصفح ألا يحذف البيانات تلقائياً عند امتلاء القرص */
  async persist() {
    try { return await navigator.storage?.persist?.(); } catch { return false; }
  },
};
