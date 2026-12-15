/**
 * Firebase Firestore, Storage & Realtime Client for ScholasticBase
 */
import {
  db as firestoreDb,
  storage as firebaseStorage,
  isFirebaseConfigured,
  ensureFirebaseAnonymousAuth,
} from './firebaseClient.js';
import {
  collection as fsCollection,
  doc as fsDoc,
  getDoc as fsGetDoc,
  getDocFromServer as fsGetDocFromServer,
  getDocs as fsGetDocs,
  getDocsFromServer as fsGetDocsFromServer,
  setDoc as fsSetDoc,
  deleteDoc as fsDeleteDoc,
  onSnapshot as fsOnSnapshot,
} from 'firebase/firestore';
import {
  ref as storageRef,
  uploadBytes as storageUploadBytes,
  getDownloadURL as storageGetDownloadURL,
} from 'firebase/storage';

export const isFirebaseActive = isFirebaseConfigured && Boolean(firestoreDb);

const GLOBAL_COLLECTIONS = new Set(['schools', 'users']);

function sanitizeForFirestore(value) {
  if (value === undefined) return null;
  if (value === null || typeof value !== 'object') return value;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) {
    return value.map((item) => (item === undefined ? null : sanitizeForFirestore(item)));
  }
  const clean = {};
  for (const [k, v] of Object.entries(value)) {
    if (v !== undefined) {
      clean[k] = sanitizeForFirestore(v);
    }
  }
  return clean;
}

function matchesSchoolScope(collectionName, item, schoolId) {
  if (!item || typeof item !== 'object') return false;
  if (
    GLOBAL_COLLECTIONS.has(collectionName) ||
    !schoolId ||
    schoolId === 'PROGGA_DEFAULT' ||
    schoolId === 'SCHOLASTICBASE_DEFAULT'
  ) {
    return true;
  }
  return !item.schoolId || item.schoolId === schoolId || item.schoolId === 'PROGGA_DEFAULT';
}

// In-memory event bus + Cross-Tab BroadcastChannel + StorageSync for 0ms Realtime reactivity
const subscribers = new Set();
let broadcastChannel = null;

if (typeof window !== 'undefined' && typeof window.BroadcastChannel !== 'undefined') {
  try {
    broadcastChannel = new BroadcastChannel('scholastic_realtime_hub');
    broadcastChannel.onmessage = (event) => {
      if (event && event.data) {
        const { type, payload } = event.data;
        notifySubscribers(type, payload, false);
      }
    };
  } catch (e) {
    console.warn('[BroadcastChannel Error]:', e);
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === '__scholastic_realtime_ping__' && event.newValue) {
      try {
        const parsed = JSON.parse(event.newValue);
        if (parsed && parsed.type && parsed.payload) {
          notifySubscribers(parsed.type, parsed.payload, false);
        }
      } catch {}
    }
  });
}

const inFlightRequests = new Map();
const readCache = new Map();
const CACHE_TTL_MS = 5000;
const pendingLocalMutations = new Map(); // `${collection}:${docId}` -> { type, timestamp, data }

export function markPendingMutation(collection, docId, type = 'save', data = null) {
  if (!collection || !docId) return;
  pendingLocalMutations.set(`${collection}:${String(docId)}`, {
    type,
    timestamp: Date.now(),
    data,
  });
}

export function clearPendingMutation(collection, docId) {
  if (!collection || !docId) return;
  pendingLocalMutations.delete(`${collection}:${String(docId)}`);
}

export function invalidateApiCache(collection, docId) {
  if (collection && docId) {
    readCache.delete(`doc:${collection}:${docId}`);
    for (const key of readCache.keys()) {
      if (key.startsWith(`docs:${collection}:`)) {
        readCache.delete(key);
      }
    }
  } else if (collection) {
    for (const key of readCache.keys()) {
      if (key.startsWith(`doc:${collection}:`) || key.startsWith(`docs:${collection}:`)) {
        readCache.delete(key);
      }
    }
  } else {
    readCache.clear();
  }
}

export function syncCacheAfterTransaction(collection, docId, data, schoolId = 'PROGGA_DEFAULT') {
  if (!collection || !docId) return;
  const safeDocId = String(docId);
  readCache.set(`doc:${collection}:${safeDocId}`, { data: { id: safeDocId, ...data }, time: Date.now() });
  notifySubscribers('save', { collection, docId: safeDocId, schoolId, data });
}

function notifySubscribers(type, payload, shouldBroadcast = true) {
  if (payload?.collection) {
    invalidateApiCache(payload.collection, payload.docId);
  }

  subscribers.forEach((fn) => {
    try {
      fn(type, payload);
    } catch (e) {
      console.error('[EventHub Error]:', e);
    }
  });

  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(new CustomEvent('scholastic_realtime_sync', { detail: { type, payload } }));

      const { collection, docId, data } = payload || {};
      if (collection === 'schoolData' && docId === 'schoolProfile' && data) {
        window.dispatchEvent(new CustomEvent('schoolDataUpdate', { detail: data }));
      }
      if (collection === 'users') {
        window.dispatchEvent(new CustomEvent('schoolUsersUpdate', { detail: data }));
      }
      if (collection === 'schoolData' && typeof docId === 'string' && docId.startsWith('notices')) {
        window.dispatchEvent(new CustomEvent('schoolNoticeUpdate', { detail: data?.notices || data }));
      }
      if (collection === 'schoolData' && docId === 'feeData') {
        window.dispatchEvent(new CustomEvent('schoolFeeUpdate', { detail: data }));
      }
      if (collection === 'schoolData' && typeof docId === 'string' && docId.startsWith('teacherPanel')) {
        window.dispatchEvent(new CustomEvent('schoolTeacherPanelUpdate', { detail: data }));
      }
      if (collection === 'exams') {
        window.dispatchEvent(new CustomEvent('schoolExamsUpdate', { detail: data }));
      }
    } catch {}

    if (shouldBroadcast) {
      if (broadcastChannel) {
        try {
          broadcastChannel.postMessage({ type, payload });
        } catch {}
      }
      try {
        window.localStorage.setItem('__scholastic_realtime_ping__', JSON.stringify({ type, payload, t: Date.now() }));
      } catch {}
    }
  }
}

function reportDbSyncError(err, operation = 'sync') {
  if (typeof window === 'undefined' || !err) return;
  try {
    const code = String(err?.code || '').toLowerCase();
    const msg = String(err?.message || '');
    window.dispatchEvent(
      new CustomEvent('scholastic_db_error', {
        detail: {
          code,
          message: msg,
          operation,
          isPermissionError:
            code.includes('permission-denied') ||
            code.includes('unauthenticated') ||
            msg.toLowerCase().includes('insufficient permissions'),
        },
      })
    );
  } catch {}
}

function reportDbSyncHealthy() {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent('scholastic_db_healthy'));
  } catch {}
}

/**
 * Fetch a single document directly from Firebase Firestore server (with offline fallback only)
 */
export async function getDoc(collection, docId, schoolId = 'PROGGA_DEFAULT') {
  if (!collection || !docId || !isFirebaseActive) return null;
  const cacheKey = `doc:${collection}:${docId}`;

  const cached = readCache.get(cacheKey);
  if (cached && Date.now() - cached.time < CACHE_TTL_MS) {
    return cached.data;
  }

  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey);
  }

  const fetchPromise = (async () => {
    try {
      await ensureFirebaseAnonymousAuth();
      const docRef = fsDoc(firestoreDb, collection, String(docId));
      let snap;
      try {
        snap = await fsGetDocFromServer(docRef);
      } catch (serverErr) {
        const code = String(serverErr?.code || '').toLowerCase();
        if (code.includes('unavailable') || (typeof navigator !== 'undefined' && !navigator.onLine)) {
          snap = await fsGetDoc(docRef);
        } else {
          throw serverErr;
        }
      }
      reportDbSyncHealthy();
      if (snap.exists()) {
        const docData = { id: snap.id, ...snap.data() };
        readCache.set(cacheKey, { data: docData, time: Date.now() });
        return docData;
      }
      return null;
    } catch (err) {
      reportDbSyncError(err, `getDoc(${collection}/${docId})`);
      console.warn(`[Firebase Firestore getDoc warning (${collection}/${docId})]:`, err);
      return null;
    } finally {
      inFlightRequests.delete(cacheKey);
    }
  })();

  inFlightRequests.set(cacheKey, fetchPromise);
  return fetchPromise;
}

/**
 * Fetch a single document directly from Firestore server (bypasses micro-cache & IndexedDB cache).
 */
export async function getDocFresh(collection, docId) {
  if (!collection || !docId || !isFirebaseActive) return null;
  const cacheKey = `doc:${collection}:${docId}`;
  readCache.delete(cacheKey);

  await ensureFirebaseAnonymousAuth();
  const docRef = fsDoc(firestoreDb, collection, String(docId));
  try {
    const snap = await fsGetDocFromServer(docRef);
    if (snap.exists()) {
      const docData = { id: snap.id, ...snap.data() };
      readCache.set(cacheKey, { data: docData, time: Date.now() });
      return docData;
    }
    return null;
  } catch (err) {
    const code = String(err?.code || '').toLowerCase();
    const msg = String(err?.message || '').toLowerCase();
    if (code.includes('unavailable') || msg.includes('offline') || msg.includes('failed to get document')) {
      const cachedSnap = await fsGetDoc(docRef).catch(() => null);
      if (cachedSnap && cachedSnap.exists()) {
        return { id: cachedSnap.id, ...cachedSnap.data() };
      }
    }
    throw err;
  }
}

/**
 * Fetch all documents in a collection directly from Firebase Firestore server (with offline fallback only)
 */
export async function getDocs(collection, schoolId = 'PROGGA_DEFAULT') {
  if (!collection || !isFirebaseActive) return [];
  const cacheKey = `docs:${collection}:${schoolId}`;

  const cached = readCache.get(cacheKey);
  if (cached && Date.now() - cached.time < CACHE_TTL_MS) {
    return cached.data;
  }

  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey);
  }

  const fetchPromise = (async () => {
    try {
      await ensureFirebaseAnonymousAuth();
      const colRef = fsCollection(firestoreDb, collection);
      let snap;
      try {
        snap = await fsGetDocsFromServer(colRef);
      } catch (serverErr) {
        const code = String(serverErr?.code || '').toLowerCase();
        if (code.includes('unavailable') || (typeof navigator !== 'undefined' && !navigator.onLine)) {
          snap = await fsGetDocs(colRef);
        } else {
          throw serverErr;
        }
      }
      reportDbSyncHealthy();
      const list = snap.docs
        .map((d) => ({ id: d.id, _docId: d.id, ...d.data() }))
        .filter((item) => matchesSchoolScope(collection, item, schoolId));
      readCache.set(cacheKey, { data: list, time: Date.now() });
      return list;
    } catch (err) {
      reportDbSyncError(err, `getDocs(${collection})`);
      console.warn(`[Firebase Firestore getDocs warning (${collection})]:`, err);
      return [];
    } finally {
      inFlightRequests.delete(cacheKey);
    }
  })();

  inFlightRequests.set(cacheKey, fetchPromise);
  return fetchPromise;
}

/**
 * Save or update (merge) a document in Firebase Firestore
 */
export async function saveDoc(collection, docId, data, schoolId = 'PROGGA_DEFAULT', options = {}) {
  if (!collection || !docId || data === undefined || !isFirebaseActive) return false;
  const { merge = true } = options || {};

  const payloadData = {
    ...data,
    updatedAt: new Date().toISOString(),
  };

  await ensureFirebaseAnonymousAuth();
  const firestorePayload = sanitizeForFirestore({
    ...payloadData,
    schoolId: payloadData.schoolId || schoolId || 'PROGGA_DEFAULT',
  });
  const safeDocId = String(docId);
  markPendingMutation(collection, safeDocId, 'save', { id: safeDocId, _docId: safeDocId, ...firestorePayload });
  // Instant optimistic cache & subscriber notification before network round-trip settles
  readCache.set(`doc:${collection}:${safeDocId}`, { data: { id: safeDocId, ...firestorePayload }, time: Date.now() });
  notifySubscribers('save', { collection, docId: safeDocId, schoolId, data: firestorePayload });
  try {
    const docRef = fsDoc(firestoreDb, collection, safeDocId);
    if (merge === false) {
      await fsSetDoc(docRef, firestorePayload);
    } else {
      await fsSetDoc(docRef, firestorePayload, { merge: true });
    }
    reportDbSyncHealthy();
    clearPendingMutation(collection, safeDocId);
    return true;
  } catch (err) {
    clearPendingMutation(collection, safeDocId);
    invalidateApiCache(collection, safeDocId);
    reportDbSyncError(err, `saveDoc(${collection}/${docId})`);
    throw err;
  }
}

/**
 * Delete a document from Firebase Firestore
 */
export async function deleteDoc(collection, docId, schoolId = null) {
  if (!collection || !docId || !isFirebaseActive) return false;

  await ensureFirebaseAnonymousAuth();
  const safeDocId = String(docId);
  markPendingMutation(collection, safeDocId, 'delete', null);
  readCache.delete(`doc:${collection}:${safeDocId}`);
  notifySubscribers('delete', { collection, docId: safeDocId, schoolId });
  try {
    await fsDeleteDoc(fsDoc(firestoreDb, collection, safeDocId));
    reportDbSyncHealthy();
    clearPendingMutation(collection, safeDocId);
    return true;
  } catch (err) {
    clearPendingMutation(collection, safeDocId);
    invalidateApiCache(collection, safeDocId);
    reportDbSyncError(err, `deleteDoc(${collection}/${docId})`);
    throw err;
  }
}

/**
 * Upload a file/photo to Firebase Storage (falls back to DataURL if Storage fails)
 */
export async function uploadFile(file, folder = 'uploads') {
  if (!file) return null;

  if (isFirebaseActive && firebaseStorage) {
    try {
      await ensureFirebaseAnonymousAuth();
      const fileExt = file.name ? file.name.split('.').pop() : 'png';
      const fileName = `${folder}/${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
      const fileRef = storageRef(firebaseStorage, fileName);
      await storageUploadBytes(fileRef, file);
      const downloadUrl = await storageGetDownloadURL(fileRef);
      if (downloadUrl) {
        return downloadUrl;
      }
    } catch (err) {
      console.warn('[Firebase Storage upload fallback to DataURL]:', err);
    }
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = (e) => reject(e);
    reader.readAsDataURL(file);
  });
}

/**
 * Subscribe to a single Firestore document in Realtime via onSnapshot
 */
export function subscribeToDoc(collection, docId, onNext, onError) {
  let isSubscribed = true;
  const safeDocId = String(docId);
  let lastDataSerialized = null;

  const localListener = (type, payload) => {
    if (!isSubscribed) return;
    if (payload && payload.collection === collection && String(payload.docId) === safeDocId) {
      if (type === 'save' && payload.data) {
        const serialized = JSON.stringify(payload.data);
        if (serialized !== lastDataSerialized) {
          lastDataSerialized = serialized;
          onNext(payload.data);
        }
      } else if (type === 'delete') {
        lastDataSerialized = null;
        onNext(null);
      }
    }
  };
  subscribers.add(localListener);

  if (!isFirebaseActive) {
    return () => {
      isSubscribed = false;
      subscribers.delete(localListener);
    };
  }

  let unsubFirestore = () => {};
  ensureFirebaseAnonymousAuth()
    .catch(() => {})
    .finally(() => {
      if (!isSubscribed) return;
      try {
        unsubFirestore = fsOnSnapshot(
          fsDoc(firestoreDb, collection, safeDocId),
          (snap) => {
            if (!isSubscribed) return;
            if (!snap.metadata?.fromCache) {
              reportDbSyncHealthy();
            }
            const pending = pendingLocalMutations.get(`${collection}:${safeDocId}`);
            if (pending && Date.now() - pending.timestamp < 5000) {
              return;
            }
            const data = snap.exists() ? { id: snap.id, ...snap.data() } : null;
            const serialized = JSON.stringify(data);
            if (serialized !== lastDataSerialized) {
              lastDataSerialized = serialized;
              if (onNext) onNext(data);
            }
          },
          (err) => {
            reportDbSyncError(err, `subscribeToDoc(${collection}/${safeDocId})`);
            if (isSubscribed && onError) onError(err);
          }
        );
      } catch (err) {
        if (isSubscribed && onError) onError(err);
      }
    });

  return () => {
    isSubscribed = false;
    subscribers.delete(localListener);
    try {
      unsubFirestore();
    } catch {}
  };
}

/**
 * Subscribe to a Firestore collection in Realtime via onSnapshot
 */
export function subscribeToCollection(collection, onNext, onError, _intervalMs = 8000, schoolId = 'PROGGA_DEFAULT') {
  let isSubscribed = true;
  let lastDocsSerialized = null;
  const currentDocsMap = new Map();

  const emitIfChanged = (docsArray) => {
    const serialized = JSON.stringify(docsArray);
    if (serialized !== lastDocsSerialized) {
      lastDocsSerialized = serialized;
      if (onNext) onNext(docsArray);
    }
  };

  const localListener = (type, payload) => {
    if (!isSubscribed || !payload || payload.collection !== collection) return;
    const docId = String(payload.docId || '');
    if (!docId) return;

    if (type === 'save' && payload.data) {
      const item = { id: docId, _docId: docId, ...payload.data };
      if (matchesSchoolScope(collection, item, schoolId)) {
        currentDocsMap.set(docId, item);
        emitIfChanged(Array.from(currentDocsMap.values()));
      }
    } else if (type === 'delete') {
      if (currentDocsMap.has(docId)) {
        currentDocsMap.delete(docId);
        emitIfChanged(Array.from(currentDocsMap.values()));
      }
    }
  };
  subscribers.add(localListener);

  if (!isFirebaseActive) {
    return () => {
      isSubscribed = false;
      subscribers.delete(localListener);
    };
  }

  let unsubFirestore = () => {};
  ensureFirebaseAnonymousAuth()
    .catch(() => {})
    .finally(() => {
      if (!isSubscribed) return;
      try {
        unsubFirestore = fsOnSnapshot(
          fsCollection(firestoreDb, collection),
          (snap) => {
            if (!isSubscribed) return;
            if (!snap.metadata?.fromCache) {
              reportDbSyncHealthy();
            }
            const nextMap = new Map();
            snap.docs.forEach((d) => {
              const item = { id: d.id, _docId: d.id, ...d.data() };
              if (matchesSchoolScope(collection, item, schoolId)) {
                // Reconcile against active in-flight local mutations to prevent stale snapshot flicker
                const pending = pendingLocalMutations.get(`${collection}:${d.id}`);
                if (pending && Date.now() - pending.timestamp < 5000) {
                  if (pending.type === 'delete') return;
                  if (pending.type === 'save' && pending.data) {
                    nextMap.set(d.id, pending.data);
                    return;
                  }
                }
                nextMap.set(d.id, item);
              }
            });

            // Also include any optimistically added items not yet echoed by server
            pendingLocalMutations.forEach((pending, key) => {
              if (key.startsWith(`${collection}:`) && Date.now() - pending.timestamp < 5000) {
                const docId = key.slice(collection.length + 1);
                if (pending.type === 'save' && pending.data && !nextMap.has(docId)) {
                  if (matchesSchoolScope(collection, pending.data, schoolId)) {
                    nextMap.set(docId, pending.data);
                  }
                }
              }
            });

            currentDocsMap.clear();
            nextMap.forEach((v, k) => currentDocsMap.set(k, v));
            emitIfChanged(Array.from(currentDocsMap.values()));
          },
          (err) => {
            reportDbSyncError(err, `subscribeToCollection(${collection})`);
            if (isSubscribed && onError) onError(err);
          }
        );
      } catch (err) {
        if (isSubscribed && onError) onError(err);
      }
    });

  return () => {
    isSubscribed = false;
    subscribers.delete(localListener);
    try {
      unsubFirestore();
    } catch {}
  };
}
