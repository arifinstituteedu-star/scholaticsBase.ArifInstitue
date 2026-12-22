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
  query as fsQuery,
  where as fsWhere,
  writeBatch as fsWriteBatch,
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

const DEFAULT_SCHOOL_IDS = new Set(['progga_default', 'scholasticbase_default']);

function matchesSchoolScope(collectionName, item, schoolId) {
  if (!item || typeof item !== 'object') return false;
  const reqSchool = String(schoolId || '').trim().toLowerCase();
  if (
    GLOBAL_COLLECTIONS.has(collectionName) ||
    !reqSchool ||
    DEFAULT_SCHOOL_IDS.has(reqSchool)
  ) {
    return true;
  }
  const itemSchool = String(item.schoolId || '').trim().toLowerCase();
  return !itemSchool || DEFAULT_SCHOOL_IDS.has(itemSchool) || itemSchool === reqSchool;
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
        // Keep cross-tab storage ping small to avoid multi-MB Base64 payloads exhausting WebView localStorage
        const rawPing = JSON.stringify({ type, payload, t: Date.now() });
        if (rawPing.length <= 65536) {
          window.localStorage.setItem('__scholastic_realtime_ping__', rawPing);
        } else {
          window.localStorage.setItem(
            '__scholastic_realtime_ping__',
            JSON.stringify({
              type,
              payload: { collection: payload?.collection, docId: payload?.docId },
              t: Date.now(),
            })
          );
        }
      } catch {}
    }
  }
}

/**
 * Lightweight streaming 64-bit structural fingerprint (2x FNV-1a + count).
 * Avoids retaining multi-megabyte serialized JSON strings per active listener
 * and safely handles circular Firestore DocumentReference / Timestamp values.
 */
function computeValueFingerprint(docsArray) {
  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5;
  const visited = typeof WeakSet !== 'undefined' ? new WeakSet() : null;

  const mixCode = (code) => {
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= (code + 0x9e3779b9) >>> 0;
    h2 = Math.imul(h2, 0x01000193);
  };

  const mixStr = (str) => {
    for (let i = 0; i < str.length; i++) {
      mixCode(str.charCodeAt(i));
    }
    mixCode(0xff);
  };

  const walk = (val, depth = 0) => {
    if (val === null || val === undefined) {
      mixCode(val === null ? 1 : 2);
      return;
    }
    const t = typeof val;
    if (t !== 'object') {
      mixStr(t === 'string' ? val : String(val));
      return;
    }
    if (depth > 8) {
      mixCode(3);
      return;
    }
    if (visited) {
      if (visited.has(val)) {
        mixCode(4);
        return;
      }
      visited.add(val);
    }
    if (typeof val.seconds === 'number' && typeof val.nanoseconds === 'number') {
      mixStr(`ts:${val.seconds}:${val.nanoseconds}`);
      return;
    }
    if (typeof val.path === 'string' && (val.firestore || typeof val.id === 'string')) {
      mixStr(`ref:${val.path}`);
      return;
    }
    if (val instanceof Date) {
      mixStr(`date:${val.getTime()}`);
      return;
    }
    if (Array.isArray(val)) {
      mixCode(91);
      mixCode(val.length);
      for (let i = 0; i < val.length; i++) {
        walk(val[i], depth + 1);
      }
      mixCode(93);
      return;
    }
    const keys = Object.keys(val).filter((k) => val[k] !== undefined).sort();
    mixCode(123);
    mixCode(keys.length);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      mixStr(k);
      walk(val[k], depth + 1);
    }
    mixCode(125);
  };

  walk(docsArray, 0);
  const len = Array.isArray(docsArray) ? docsArray.length : 1;
  return `${len}:${(h1 >>> 0).toString(36)}:${(h2 >>> 0).toString(36)}`;
}

/**
 * Extracts full structured diagnostic details from any Firebase / storage error
 * without collapsing distinct error types into a generic message.
 */
export function extractFirebaseErrorDetails(err, context = {}) {
  const rawCode = String(err?.code || '').trim();
  const code = rawCode.toLowerCase();
  const message = String(err?.message || err || 'Unknown error');
  const name = String(err?.name || 'Error');
  const httpStatus =
    err?.status ??
    err?.httpStatus ??
    err?.customData?.httpStatus ??
    err?.customData?.serverResponse?.status ??
    null;

  const operation = context.operation || 'sync';
  const collection = context.collection || null;
  const docId = context.docId != null ? String(context.docId) : null;
  const docPath = collection && docId ? `${collection}/${docId}` : collection || null;
  const projectId = firestoreDb?.app?.options?.projectId || null;

  let service = context.service || 'Cloud Firestore';
  if (!context.service) {
    if (code.startsWith('auth/')) service = 'Firebase Authentication';
    else if (code.startsWith('storage/')) service = 'Firebase Storage';
    else if (code.startsWith('functions/')) service = 'Cloud Functions';
    else if (name === 'QuotaExceededError') service = 'Browser localStorage';
  }

  let category = 'unknown';
  if (name === 'QuotaExceededError' || message.toLowerCase().includes('localstorage')) {
    category = 'local-storage-quota';
  } else if (code.includes('permission-denied') || message.toLowerCase().includes('insufficient permissions')) {
    category = 'permission-denied';
  } else if (code.includes('unauthenticated')) {
    category = 'unauthenticated';
  } else if (code.includes('resource-exhausted')) {
    category = 'resource-exhausted';
  } else if (code.includes('quota-exceeded') || code.includes('auth/quota-exceeded')) {
    category = 'quota-exceeded';
  } else if (httpStatus === 429 || message.includes('429')) {
    category = 'http-429';
  } else if (code.includes('unavailable')) {
    category = 'unavailable';
  } else if (code.includes('failed-precondition')) {
    category = 'failed-precondition';
  } else if (code.includes('invalid-argument')) {
    category = 'invalid-argument';
  } else if (rawCode) {
    category = rawCode;
  }

  return {
    code: rawCode || category,
    message,
    name,
    httpStatus,
    operation,
    collection,
    docId,
    docPath,
    service,
    projectId,
    category,
    isPermissionError: category === 'permission-denied' || category === 'unauthenticated',
    isQuotaError:
      category === 'resource-exhausted' ||
      category === 'quota-exceeded' ||
      category === 'http-429' ||
      category === 'local-storage-quota',
  };
}

function reportDbSyncError(err, operation = 'sync', meta = {}) {
  if (!err) return null;
  const details = extractFirebaseErrorDetails(err, { operation, ...meta });
  console.error('[Firebase Sync Error]', details, err);
  if (typeof window === 'undefined') return details;
  try {
    window.dispatchEvent(new CustomEvent('scholastic_db_error', { detail: details }));
  } catch {}
  return details;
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
      reportDbSyncError(err, `getDoc(${collection}/${docId})`, { collection, docId: String(docId) });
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

function extractConstraintComparableValue(val) {
  if (val && typeof val === 'object') {
    if (typeof val.id === 'string') return val.id;
    if (typeof val.path === 'string') return val.path;
  }
  return val;
}

function matchesQueryConstraints(item, constraints = []) {
  if (!item || typeof item !== 'object') return false;
  return (constraints || []).every((c) => {
    if (!c || !c.field) return true;
    const rawVal = item[c.field];
    const comparable = extractConstraintComparableValue(rawVal);
    if (c.op === '==' || !c.op) {
      return rawVal === c.value || comparable === c.value;
    }
    if (c.op === 'in' && Array.isArray(c.value)) {
      return c.value.includes(rawVal) || c.value.includes(comparable);
    }
    return true;
  });
}

function buildFirestoreQuery(collectionName, constraints = []) {
  const colRef = fsCollection(firestoreDb, collectionName);
  const whereClauses = (constraints || [])
    .filter((c) => c && c.field && c.value !== undefined)
    .map((c) => fsWhere(c.field, c.op || '==', c.value));
  return whereClauses.length > 0 ? fsQuery(colRef, ...whereClauses) : colRef;
}

/**
 * Fetch documents matching targeted Firestore query constraints (avoids full collection reads)
 */
export async function queryDocs(collection, constraints = [], schoolId = 'PROGGA_DEFAULT', options = {}) {
  const { throwOnError = false } = options || {};
  if (!collection || !isFirebaseActive) return [];
  const constraintKey = JSON.stringify(constraints || []);
  const cacheKey = `docs:${collection}:${schoolId}:q:${constraintKey}`;

  const cached = readCache.get(cacheKey);
  if (cached && Date.now() - cached.time < CACHE_TTL_MS) {
    return cached.data;
  }

  let fetchPromise = inFlightRequests.get(cacheKey);
  if (!fetchPromise) {
    fetchPromise = (async () => {
      try {
        await ensureFirebaseAnonymousAuth();
        const targetQuery = buildFirestoreQuery(collection, constraints);
        let snap;
        try {
          snap = await fsGetDocsFromServer(targetQuery);
        } catch (serverErr) {
          const code = String(serverErr?.code || '').toLowerCase();
          if (code.includes('unavailable') || (typeof navigator !== 'undefined' && !navigator.onLine)) {
            snap = await fsGetDocs(targetQuery);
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
        reportDbSyncError(err, `queryDocs(${collection})`, { collection });
        console.warn(`[Firebase Firestore queryDocs warning (${collection})]:`, err);
        throw err;
      } finally {
        inFlightRequests.delete(cacheKey);
      }
    })();

    inFlightRequests.set(cacheKey, fetchPromise);
  }

  if (throwOnError) {
    return fetchPromise;
  }
  return fetchPromise.catch(() => []);
}

/**
 * Batch save multiple documents in Firestore (chunks of 450)
 */
export async function saveBatchDocs(collection, items = [], schoolId = 'PROGGA_DEFAULT') {
  if (!collection || !Array.isArray(items) || items.length === 0 || !isFirebaseActive) return true;
  await ensureFirebaseAnonymousAuth();
  const now = new Date().toISOString();
  const CHUNK_SIZE = 450;

  try {
    for (let i = 0; i < items.length; i += CHUNK_SIZE) {
      const chunk = items.slice(i, i + CHUNK_SIZE);
      const batch = fsWriteBatch(firestoreDb);
      chunk.forEach((entry) => {
        const docId = String(entry?.docId || entry?.id || '');
        const rawData = entry?.data || entry;
        if (!docId || !rawData) return;
        const firestorePayload = sanitizeForFirestore({
          ...rawData,
          updatedAt: now,
          schoolId: rawData.schoolId || schoolId || 'PROGGA_DEFAULT',
        });
        const optimisticDoc = { id: docId, ...firestorePayload };
        markPendingMutation(collection, docId, 'save', { _docId: docId, ...optimisticDoc });
        readCache.set(`doc:${collection}:${docId}`, { data: optimisticDoc, time: Date.now() });
        batch.set(fsDoc(firestoreDb, collection, docId), firestorePayload, { merge: true });
      });
      await batch.commit();
      chunk.forEach((entry) => {
        const docId = String(entry?.docId || entry?.id || '');
        if (docId) {
          clearPendingMutation(collection, docId);
          const cached = readCache.get(`doc:${collection}:${docId}`);
          notifySubscribers('save', { collection, docId, schoolId, data: cached?.data });
        }
      });
    }
    invalidateApiCache(collection);
    reportDbSyncHealthy();
    return true;
  } catch (err) {
    items.forEach((entry) => {
      const docId = String(entry?.docId || entry?.id || '');
      if (docId) clearPendingMutation(collection, docId);
    });
    invalidateApiCache(collection);
    reportDbSyncError(err, `saveBatchDocs(${collection})`, { collection });
    throw err;
  }
}

/**
 * Batch delete multiple documents from Firestore
 */
export async function deleteBatchDocs(collection, docIds = [], schoolId = null) {
  if (!collection || !Array.isArray(docIds) || docIds.length === 0 || !isFirebaseActive) return true;
  await ensureFirebaseAnonymousAuth();
  const CHUNK_SIZE = 450;

  try {
    for (let i = 0; i < docIds.length; i += CHUNK_SIZE) {
      const chunk = docIds.slice(i, i + CHUNK_SIZE).map((id) => String(id)).filter(Boolean);
      const batch = fsWriteBatch(firestoreDb);
      chunk.forEach((docId) => {
        markPendingMutation(collection, docId, 'delete', null);
        readCache.delete(`doc:${collection}:${docId}`);
        batch.delete(fsDoc(firestoreDb, collection, docId));
      });
      await batch.commit();
      chunk.forEach((docId) => {
        clearPendingMutation(collection, docId);
        notifySubscribers('delete', { collection, docId, schoolId });
      });
    }
    invalidateApiCache(collection);
    reportDbSyncHealthy();
    return true;
  } catch (err) {
    docIds.forEach((id) => clearPendingMutation(collection, String(id)));
    invalidateApiCache(collection);
    reportDbSyncError(err, `deleteBatchDocs(${collection})`, { collection });
    throw err;
  }
}

/**
 * Fetch all documents in a collection directly from Firebase Firestore server (with offline fallback only)
 */
export async function getDocs(collection, schoolId = 'PROGGA_DEFAULT', options = {}) {
  const { throwOnError = false } = options || {};
  if (!collection || !isFirebaseActive) return [];
  const cacheKey = `docs:${collection}:${schoolId}`;

  const cached = readCache.get(cacheKey);
  if (cached && Date.now() - cached.time < CACHE_TTL_MS) {
    return cached.data;
  }

  let fetchPromise = inFlightRequests.get(cacheKey);
  if (!fetchPromise) {
    fetchPromise = (async () => {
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
        reportDbSyncError(err, `getDocs(${collection})`, { collection });
        console.warn(`[Firebase Firestore getDocs warning (${collection})]:`, err);
        throw err;
      } finally {
        inFlightRequests.delete(cacheKey);
      }
    })();

    inFlightRequests.set(cacheKey, fetchPromise);
  }

  if (throwOnError) {
    return fetchPromise;
  }
  return fetchPromise.catch(() => []);
}

/**
 * Save or update (merge) a document in Firebase Firestore
 */
export async function saveDoc(collection, docId, data, schoolId = 'PROGGA_DEFAULT') {
  if (!collection || !docId || data === undefined || !isFirebaseActive) return false;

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
  const optimisticDoc = { id: safeDocId, ...firestorePayload };
  markPendingMutation(collection, safeDocId, 'save', { _docId: safeDocId, ...optimisticDoc });
  // Instant optimistic cache & subscriber notification before network round-trip settles
  readCache.set(`doc:${collection}:${safeDocId}`, { data: optimisticDoc, time: Date.now() });
  notifySubscribers('save', { collection, docId: safeDocId, schoolId, data: optimisticDoc });
  try {
    await fsSetDoc(fsDoc(firestoreDb, collection, safeDocId), firestorePayload, { merge: true });
    reportDbSyncHealthy();
    clearPendingMutation(collection, safeDocId);
    return true;
  } catch (err) {
    clearPendingMutation(collection, safeDocId);
    invalidateApiCache(collection, safeDocId);
    reportDbSyncError(err, `saveDoc(${collection}/${safeDocId})`, { collection, docId: safeDocId });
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
    reportDbSyncError(err, `deleteDoc(${collection}/${safeDocId})`, { collection, docId: safeDocId });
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
  let lastDataSignature = null;

  const localListener = (type, payload) => {
    if (!isSubscribed) return;
    if (payload && payload.collection === collection && String(payload.docId) === safeDocId) {
      if (type === 'save' && payload.data) {
        const signature = computeValueFingerprint(payload.data);
        if (signature !== lastDataSignature) {
          lastDataSignature = signature;
          onNext(payload.data);
        }
      } else if (type === 'delete') {
        lastDataSignature = null;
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
            const signature = computeValueFingerprint(data);
            if (signature !== lastDataSignature) {
              lastDataSignature = signature;
              if (onNext) onNext(data);
            }
          },
          (err) => {
            reportDbSyncError(err, `subscribeToDoc(${collection}/${safeDocId})`, { collection, docId: safeDocId });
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
  let lastDocsSignature = null;
  const currentDocsMap = new Map();

  const emitIfChanged = (docsArray) => {
    const signature = computeValueFingerprint(docsArray);
    if (signature !== lastDocsSignature) {
      lastDocsSignature = signature;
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
            reportDbSyncError(err, `subscribeToCollection(${collection})`, { collection });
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
 * Subscribe to a targeted Firestore query in Realtime via onSnapshot (avoids full collection reads)
 */
export function subscribeToQuery(collection, constraints = [], onNext, onError, schoolId = 'PROGGA_DEFAULT') {
  let isSubscribed = true;
  let lastDocsSignature = null;
  const currentDocsMap = new Map();

  const emitIfChanged = (docsArray) => {
    const signature = computeValueFingerprint(docsArray);
    if (signature !== lastDocsSignature) {
      lastDocsSignature = signature;
      if (onNext) onNext(docsArray);
    }
  };

  const localListener = (type, payload) => {
    if (!isSubscribed || !payload || payload.collection !== collection) return;
    const docId = String(payload.docId || '');
    if (!docId) return;

    if (type === 'save' && payload.data) {
      const item = { id: docId, _docId: docId, ...payload.data };
      if (matchesSchoolScope(collection, item, schoolId) && matchesQueryConstraints(item, constraints)) {
        currentDocsMap.set(docId, item);
        emitIfChanged(Array.from(currentDocsMap.values()));
      } else if (currentDocsMap.has(docId)) {
        currentDocsMap.delete(docId);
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
        const targetQuery = buildFirestoreQuery(collection, constraints);
        unsubFirestore = fsOnSnapshot(
          targetQuery,
          (snap) => {
            if (!isSubscribed) return;
            if (!snap.metadata?.fromCache) {
              reportDbSyncHealthy();
            }
            const nextMap = new Map();
            snap.docs.forEach((d) => {
              const item = { id: d.id, _docId: d.id, ...d.data() };
              if (matchesSchoolScope(collection, item, schoolId) && matchesQueryConstraints(item, constraints)) {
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

            pendingLocalMutations.forEach((pending, key) => {
              if (key.startsWith(`${collection}:`) && Date.now() - pending.timestamp < 5000) {
                const docId = key.slice(collection.length + 1);
                if (pending.type === 'save' && pending.data && !nextMap.has(docId)) {
                  if (matchesSchoolScope(collection, pending.data, schoolId) && matchesQueryConstraints(pending.data, constraints)) {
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
            reportDbSyncError(err, `subscribeToQuery(${collection})`, { collection });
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
