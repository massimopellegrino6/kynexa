// Local IndexedDB asset storage for demo litter/puppy photo uploads
// Keeps localStorage lean (avoids Base64 quota bloat) and falls back cleanly in Node/SSR/private environments.

const DB_NAME = 'kynexa_media_v1';
const STORE_NAME = 'litter_images';

const openMediaDb = (): Promise<IDBDatabase | null> => {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
};

export const saveLitterMediaBlob = async (
  key: string,
  file: Blob
): Promise<string | null> => {
  const db = await openMediaDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(file, key);
      tx.oncomplete = () => resolve(`idb:${key}`);
      tx.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
};

export const loadLitterMediaUrl = async (
  ref: string
): Promise<string | null> => {
  if (!ref.startsWith('idb:')) return ref || null;
  const key = ref.slice(4);
  const db = await openMediaDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        const blob = req.result as Blob | undefined;
        if (blob && typeof URL !== 'undefined') {
          resolve(URL.createObjectURL(blob));
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
};

export const deleteLitterMediaBlob = async (ref: string): Promise<void> => {
  if (!ref.startsWith('idb:')) return;
  const key = ref.slice(4);
  const db = await openMediaDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(key);
  } catch {
    // ignore cleanup failures
  }
};
