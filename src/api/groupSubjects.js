import { doc as fsDoc, runTransaction } from 'firebase/firestore';
import { db as firestoreDb, ensureFirebaseAnonymousAuth, isFirebaseConfigured } from './firebaseClient.js';
import { syncCacheAfterTransaction } from './firebaseDb.js';
import {
  COLLECTIONS,
  buildGroupSubjectDocId,
  loadGroupSubjectRecords,
  saveGroupSubjectRecord,
  subscribeToCollection,
} from './dataSchema.js';
import { ensureSubjectOrderMetadata, normalizeSubjectKey } from '../utils/subjectOrder.js';

export const classifyFirebaseError = (err) => {
  const code = String(err?.code || '').toLowerCase();
  const message = String(err?.message || err || '').toLowerCase();

  if (code.includes('permission-denied') || code.includes('unauthenticated') || message.includes('permission') || message.includes('insufficient')) {
    return {
      category: 'permission-denied',
      userMessage: 'Permission denied: You do not have permission to modify group subjects. Please sign in again.',
    };
  }
  if (code.includes('unavailable') || message.includes('offline') || message.includes('failed to get document')) {
    return {
      category: 'unavailable',
      userMessage: 'Firebase service is temporarily unavailable or you are offline. Please check your connection and try again.',
    };
  }
  if (code.includes('not-found')) {
    return {
      category: 'not-found',
      userMessage: 'Target group subject record was not found in the database.',
    };
  }
  if (code.includes('invalid-argument') || message.includes('invalid') || message.includes('document reference')) {
    return {
      category: 'invalid-reference',
      userMessage: 'Invalid class or group reference. Please refresh and try again.',
    };
  }
  if (message.includes('network') || message.includes('fetch') || message.includes('timeout')) {
    return {
      category: 'network',
      userMessage: 'Network error while saving to Firebase. Please check your internet connection and retry.',
    };
  }
  return {
    category: 'unknown',
    userMessage: err?.message || 'Failed to synchronize group subjects with Firebase.',
  };
};

export const normalizeGroupSubjectList = (subjects) => {
  if (!Array.isArray(subjects)) return [];
  const seen = new Set();
  const result = [];
  for (const raw of subjects) {
    const clean = String(raw || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
  }
  return result;
};

export const loadGroupSubjects = async (schoolId) => {
  try {
    return await loadGroupSubjectRecords(schoolId);
  } catch (err) {
    const classified = classifyFirebaseError(err);
    console.warn(`[groupSubjects] Load error (${classified.category}):`, err?.message || err);
    return {};
  }
};
export const loadGroupSubjectsFromFirestore = loadGroupSubjects;

export const subscribeToGroupSubjects = (onNext, onError, schoolId) => {
  return subscribeToCollection(
    COLLECTIONS.groupSubjects,
    (docs) => {
      if (typeof onNext === 'function') {
        onNext(Array.isArray(docs) ? docs : []);
      }
    },
    (err) => {
      const classified = classifyFirebaseError(err);
      console.warn(`[groupSubjects] Subscription error (${classified.category}):`, err?.message || err);
      if (typeof onError === 'function') onError(err, classified);
    },
    1500,
    schoolId
  );
};

export const saveGroupSubjects = async (
  { classId, className, classIdx, groupName, subjects, subjectOrders: passedOrders = null, nextSubjectOrder: passedNextOrder = null },
  schoolId
) => {
  const cleanGroupName = String(groupName || '').trim();
  if (!cleanGroupName) {
    const err = new Error('Group name is required to save group subjects.');
    err.code = 'invalid-argument';
    throw err;
  }

  const normalizedSubjects = normalizeGroupSubjectList(subjects);
  const effectiveClassKey = classId ?? classIdx;
  if (effectiveClassKey === undefined || effectiveClassKey === null || effectiveClassKey === '') {
    const err = new Error('Class identifier is required to save group subjects.');
    err.code = 'invalid-argument';
    throw err;
  }

  const docId = buildGroupSubjectDocId(effectiveClassKey, cleanGroupName);
  const resolvedSchoolId = schoolId || 'PROGGA_DEFAULT';

  try {
    if (isFirebaseConfigured && firestoreDb) {
      await ensureFirebaseAnonymousAuth();
      const docRef = fsDoc(firestoreDb, COLLECTIONS.groupSubjects, String(docId));
      const result = await runTransaction(firestoreDb, async (tx) => {
        const snap = await tx.get(docRef);
        const existingData = snap.exists() ? snap.data() : {};

        // Migrate existing subjects once if subjectOrders is missing
        const existingBase = ensureSubjectOrderMetadata(
          existingData.subjects || [],
          existingData.subjectOrders || passedOrders || {},
          existingData.nextSubjectOrder ?? passedNextOrder
        );

        let nextOrder = existingBase.nextSubjectOrder;
        const nextOrdersMap = {};
        const nextSubjectsSet = new Set(normalizedSubjects.map((s) => normalizeSubjectKey(s)));

        // Keep existing serials for subjects that remain active; assign new monotonic serials for newly added subjects
        for (const sub of normalizedSubjects) {
          const key = normalizeSubjectKey(sub);
          if (existingBase.subjectOrders[key] != null) {
            nextOrdersMap[key] = existingBase.subjectOrders[key];
          } else if (passedOrders && passedOrders[key] != null && Number.isFinite(Number(passedOrders[key]))) {
            nextOrdersMap[key] = Number(passedOrders[key]);
            if (Number(passedOrders[key]) >= nextOrder) {
              nextOrder = Number(passedOrders[key]) + 1;
            }
          } else {
            nextOrdersMap[key] = nextOrder;
            nextOrder += 1;
          }
        }

        // Prune deleted keys from nextOrdersMap (implicit since we only copied active normalizedSubjects),
        // while preserving monotonic nextOrder so deleted serials are never reused.
        const sortedSubjects = [...normalizedSubjects].sort((a, b) => {
          const oa = nextOrdersMap[normalizeSubjectKey(a)] ?? Number.MAX_SAFE_INTEGER;
          const ob = nextOrdersMap[normalizeSubjectKey(b)] ?? Number.MAX_SAFE_INTEGER;
          return oa - ob;
        });

        const nowIso = new Date().toISOString();
        const payload = {
          id: docId,
          classId: effectiveClassKey,
          className: className || existingData.className || '',
          classIdx: classIdx ?? existingData.classIdx ?? null,
          groupName: cleanGroupName,
          subjects: sortedSubjects,
          subjectOrders: nextOrdersMap,
          nextSubjectOrder: nextOrder,
          orderMigratedAt: existingData.orderMigratedAt || nowIso,
          schoolId: existingData.schoolId || resolvedSchoolId,
          updatedAt: nowIso,
        };

        tx.set(docRef, payload, { merge: true });
        return payload;
      });

      syncCacheAfterTransaction(COLLECTIONS.groupSubjects, docId, result, resolvedSchoolId);
      return {
        docId,
        subjects: result.subjects,
        subjectOrders: result.subjectOrders,
        nextSubjectOrder: result.nextSubjectOrder,
      };
    }

    const fallbackMeta = ensureSubjectOrderMetadata(normalizedSubjects, passedOrders, passedNextOrder);
    const ok = await saveGroupSubjectRecord({
      classId: effectiveClassKey,
      className: className || '',
      classIdx,
      groupName: cleanGroupName,
      subjects: fallbackMeta.subjects,
      subjectOrders: fallbackMeta.subjectOrders,
      nextSubjectOrder: fallbackMeta.nextSubjectOrder,
      schoolId: resolvedSchoolId,
    });
    if (!ok) {
      const err = new Error('Firebase did not confirm the group subject update.');
      err.code = 'unavailable';
      throw err;
    }
    return {
      docId,
      subjects: fallbackMeta.subjects,
      subjectOrders: fallbackMeta.subjectOrders,
      nextSubjectOrder: fallbackMeta.nextSubjectOrder,
    };
  } catch (err) {
    const classified = classifyFirebaseError(err);
    console.error(`[groupSubjects] Save failed (${classified.category}) for ${docId}:`, err?.message || err);
    const wrapped = new Error(classified.userMessage);
    wrapped.code = err?.code || classified.category;
    wrapped.category = classified.category;
    wrapped.cause = err;
    throw wrapped;
  }
};
export const saveGroupSubjectsToFirestore = saveGroupSubjects;
