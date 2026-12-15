import {
  getDoc as dbGetDoc,
  getDocFresh as dbGetDocFresh,
  getDocs as dbGetDocs,
  queryDocs as dbQueryDocs,
  saveDoc as dbSaveDoc,
  deleteDoc as dbDeleteDoc,
  subscribeToDoc as dbSubscribeToDoc,
  subscribeToCollection as dbSubscribeToCollection,
  subscribeToQuery as dbSubscribeToQuery,
} from './firebaseDb.js';
import { ensureFirebaseAnonymousAuth } from './firebaseClient.js';
import { getBranchKeyByClass } from '../utils/schoolResolver.js';

export const subscribeToDoc = dbSubscribeToDoc;
export const subscribeToCollection = dbSubscribeToCollection;
export const subscribeToQuery = dbSubscribeToQuery;
export const queryDocs = dbQueryDocs;

export const COLLECTIONS = {
  users: 'users',
  students: 'students',
  teachers: 'teachers',
  classes: 'classes',
  subjects: 'subjects',
  groupSubjects: 'groupSubjects',
  exams: 'exams',
  results: 'results',
  grades: 'grades',
  positions: 'positions',
  schoolData: 'schoolData',
  schools: 'schools',
};

export const SCHOOL_PROFILE_DOC_ID = 'schoolProfile';
export const TEACHER_PANEL_DOC_ID = 'teacherPanel';

export const cleanId = (value, fallback = 'item') => {
  if (value == null) return fallback;
  const str = String(value).trim().toLowerCase();
  if (!str) return fallback;

  const sanitized = str
    .replace(/[^\w\s\u0980-\u09FF-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

  return sanitized || fallback;
};

export const buildGroupSubjectDocId = (classId, groupName) => `${cleanId(classId, 'class')}-${cleanId(groupName, 'group')}`;
export const buildResultDocId = ({ studentId, subject, examId = 'current' }) => (
  `${cleanId(studentId, 'student')}-${cleanId(examId, 'current')}-${cleanId(subject, 'subject')}`
);
export const buildPositionDocId = ({ classId, groupName, examId = 'current', studentId }) => (
  `${cleanId(classId, 'class')}-${cleanId(groupName, 'group')}-${cleanId(examId, 'current')}-${cleanId(studentId, 'student')}`
);

export const getSchoolCollectionName = (baseCollection) => baseCollection;

export const refs = {
  user: (userId) => ({ collection: COLLECTIONS.users, docId: String(userId).trim() }),
  student: (studentId) => ({ collection: COLLECTIONS.students, docId: cleanId(studentId, 'student') }),
  teacher: (teacherId) => ({ collection: COLLECTIONS.teachers, docId: cleanId(teacherId, 'teacher') }),
  class: (classId) => ({ collection: COLLECTIONS.classes, docId: cleanId(classId, 'class') }),
  subject: (subjectId) => ({ collection: COLLECTIONS.subjects, docId: cleanId(subjectId, 'subject') }),
  groupSubject: (classId, groupName) => ({ collection: COLLECTIONS.groupSubjects, docId: buildGroupSubjectDocId(classId, groupName) }),
  exam: (examId) => ({ collection: COLLECTIONS.exams, docId: cleanId(examId, 'exam') }),
  result: (resultId) => ({ collection: COLLECTIONS.results, docId: cleanId(resultId, 'result') }),
  grade: (gradeId) => ({ collection: COLLECTIONS.grades, docId: cleanId(gradeId, 'grade') }),
  position: (positionId) => ({ collection: COLLECTIONS.positions, docId: cleanId(positionId, 'position') }),
  school: (schoolId) => ({ collection: COLLECTIONS.schools, docId: String(schoolId || 'PROGGA_DEFAULT').trim() }),
  schoolProfile: () => ({ collection: COLLECTIONS.schoolData, docId: SCHOOL_PROFILE_DOC_ID }),
  notices: (schoolId) => {
    const safeSid = String(schoolId || '').trim();
    const docId = (safeSid && safeSid !== 'PROGGA_DEFAULT' && safeSid !== 'SCHOLASTICBASE_DEFAULT')
      ? `notices_${safeSid}`
      : 'notices';
    return { collection: COLLECTIONS.schoolData, docId };
  },
  teacherPanel: (schoolId) => {
    const safeSid = String(schoolId || '').trim();
    const docId = (safeSid && safeSid !== 'PROGGA_DEFAULT' && safeSid !== 'SCHOLASTICBASE_DEFAULT')
      ? `${TEACHER_PANEL_DOC_ID}_${safeSid}`
      : TEACHER_PANEL_DOC_ID;
    return { collection: COLLECTIONS.schoolData, docId };
  },
};

export const withWriteMetadata = (data, extra = {}) => ({
  ...data,
  ...extra,
  updatedAt: new Date().toISOString(),
});

export const getDocumentData = async (docRef) => {
  if (!docRef) return null;
  const { collection, docId, schoolId } = docRef;
  const data = await dbGetDoc(collection, docId, schoolId);
  return data ? { id: docId, ...data } : null;
};

export const ensureFirebaseAuth = async () => {
  return ensureFirebaseAnonymousAuth();
};

export const saveDocument = async (docRef, data, options = {}) => {
  if (!docRef) return false;
  const { collection, docId, schoolId } = docRef;
  return dbSaveDoc(collection, docId, data, schoolId || 'PROGGA_DEFAULT', options);
};

export const deleteDocument = async (docRef) => {
  if (!docRef) return false;
  const { collection, docId, schoolId } = docRef;
  return dbDeleteDoc(collection, docId, schoolId);
};

export const getSchoolProfile = async (schoolId) => {
  if (schoolId && schoolId !== 'PROGGA_DEFAULT') {
    const isolatedSchool = await getDocumentData(refs.school(schoolId));
    if (isolatedSchool) return isolatedSchool;
  }
  return getDocumentData(refs.schoolProfile());
};

export const saveSchoolProfile = (profile, schoolId) => {
  const targetId = schoolId || profile?.schoolId || profile?.schoolCode || profile?.eiinNumber;
  const safeTargetId = targetId && targetId !== 'PROGGA_DEFAULT' ? String(targetId).trim() : 'PROGGA_DEFAULT';

  saveDocument(refs.school(safeTargetId), withWriteMetadata(profile)).catch(() => {});
  return saveDocument(refs.schoolProfile(), withWriteMetadata(profile));
};

export const subscribeToSchoolProfile = (onNext, onError, schoolId) => {
  const safeSchoolId = schoolId || 'PROGGA_DEFAULT';

  return dbSubscribeToDoc(
    COLLECTIONS.schoolData,
    SCHOOL_PROFILE_DOC_ID,
    (data) => {
      if (data && typeof onNext === 'function') {
        onNext(createDocSnapAdapter({ id: SCHOOL_PROFILE_DOC_ID, ...data }));
      }
    },
    onError,
    1500,
    safeSchoolId
  );
};

export const fetchSchoolProfileByEiin = async (eiinOrId) => {
  if (!eiinOrId) return null;
  const cleanKey = String(eiinOrId).trim();
  if (!cleanKey) return null;

  try {
    const directData = await dbGetDoc(COLLECTIONS.schools, cleanKey);
    if (directData) {
      return { id: cleanKey, ...directData };
    }

    const schools = await dbGetDocs(COLLECTIONS.schools);
    const matched = schools.find(s => 
      String(s?.eiinNumber || '').trim() === cleanKey ||
      String(s?.schoolCode || '').trim().toUpperCase() === cleanKey.toUpperCase() ||
      String(s?.schoolId || '').trim() === cleanKey
    );

    if (matched) return matched;

    const defaultProfile = await getDocumentData(refs.schoolProfile());
    if (defaultProfile) {
      const defEiin = String(defaultProfile.eiinNumber || '130743').trim();
      const defCode = String(defaultProfile.schoolCode || 'PROGGA').trim().toUpperCase();
      const defId = String(defaultProfile.schoolId || 'PROGGA_DEFAULT').trim();
      if (cleanKey === defEiin || cleanKey.toUpperCase() === defCode || cleanKey === defId) {
        return defaultProfile;
      }
    }
  } catch (err) {
    console.warn('Error fetching school profile by EIIN:', err);
  }
  return null;
};

export const getTeacherPanelData = async (schoolId) => {
  const targetRef = refs.teacherPanel(schoolId);
  const data = await getDocumentData(targetRef);
  return data ? {
    classes: data.classes || [],
    teachers: data.teachers || [],
    teacherRoutines: data.teacherRoutines || {},
    timeSlots: data.timeSlots || [
      "৯:০০-৯:৫০", "৯:৫০-১০:৩৫", "১০:৩৫-১১:২০",
      "১১:২০-১২:০৫", "১২:০৫-১২:৫০", "১:৩০-২:১০", "২:১০-২:৫০"
    ],
    examSessions: data.examSessions || [],
    storedResults: data.storedResults || [],
  } : null;
};

export const saveTeacherPanelData = (payload = {}, schoolId) => {
  const targetRef = refs.teacherPanel(schoolId);
  return saveDocument(targetRef, withWriteMetadata(payload));
};

export const saveNotices = (notices, schoolId) => {
  const targetRef = refs.notices(schoolId);
  return saveDocument(targetRef, withWriteMetadata({ notices: Array.isArray(notices) ? notices : [] }));
};
export const saveNoticesToFirestore = saveNotices;

export const subscribeToNotices = (callback, schoolId) => {
  const targetRef = refs.notices(schoolId);
  return dbSubscribeToDoc(
    targetRef.collection,
    targetRef.docId,
    (data) => {
      if (typeof callback === 'function') {
        callback(Array.isArray(data?.notices) ? data.notices : []);
      }
    },
    (err) => console.warn('[Notices Sub Error]:', err),
    1500,
    schoolId
  );
};
export const subscribeToNoticesFromFirestore = subscribeToNotices;

export const getUserAccount = async (userId) => {
  if (!userId) return null;
  const safeId = String(userId).trim();
  const data = await dbGetDoc(COLLECTIONS.users, safeId);
  if (data) return { id: safeId, userId: safeId, ...data };
  if (safeId !== safeId.toLowerCase()) {
    const lowerData = await dbGetDoc(COLLECTIONS.users, safeId.toLowerCase());
    if (lowerData) return { id: safeId.toLowerCase(), userId: safeId.toLowerCase(), ...lowerData };
  }
  return null;
};

export const getUserAccountFresh = async (userId) => {
  if (!userId) return null;
  const safeId = String(userId).trim();
  const data = await dbGetDocFresh(COLLECTIONS.users, safeId);
  if (data) return { id: safeId, userId: safeId, ...data };
  if (safeId !== safeId.toLowerCase()) {
    const lowerData = await dbGetDocFresh(COLLECTIONS.users, safeId.toLowerCase());
    if (lowerData) return { id: safeId.toLowerCase(), userId: safeId.toLowerCase(), ...lowerData };
  }
  return null;
};

export const saveUserAccount = (account) => {
  if (!account) return Promise.resolve(false);
  const userId = String(account.userId || account.id || account.uid || account.username || '').trim();
  if (!userId) return Promise.resolve(false);
  const normalizedAccount = {
    ...account,
    id: userId,
    userId: userId,
    userIdLower: userId.toLowerCase(),
  };
  return saveDocument(refs.user(userId), withWriteMetadata(normalizedAccount));
};

export const deleteUserAccount = (userId) => {
  if (!userId) return Promise.resolve(false);
  const cleanKey = String(userId).trim();
  return deleteDocument(refs.user(cleanKey));
};

const withSchoolRef = (docRef, schoolId) =>
  schoolId ? { ...docRef, schoolId } : docRef;

export const saveStudentProfile = (student, schoolId) => {
  if (!student) return Promise.resolve(false);
  const studentId = student.id || student.studentId || cleanId(student.name, 'student');
  const resolvedSchoolId = schoolId || student.schoolId;
  return saveDocument(
    withSchoolRef(refs.student(studentId), resolvedSchoolId),
    withWriteMetadata(student, resolvedSchoolId ? { schoolId: resolvedSchoolId } : {})
  );
};

export const saveTeacherProfile = (teacher, schoolId) => {
  if (!teacher) return Promise.resolve(false);
  const teacherId = teacher.id || teacher.teacherId || cleanId(teacher.name, 'teacher');
  const resolvedSchoolId = schoolId || teacher.schoolId;
  return saveDocument(
    withSchoolRef(refs.teacher(teacherId), resolvedSchoolId),
    withWriteMetadata(teacher, resolvedSchoolId ? { schoolId: resolvedSchoolId } : {})
  );
};

export const saveClassRecord = (classRecord, schoolId) => {
  if (!classRecord) return Promise.resolve(false);
  const classId = classRecord.id || classRecord.classId || cleanId(classRecord.className || classRecord.name, 'class');
  const resolvedSchoolId = schoolId || classRecord.schoolId;
  return saveDocument(
    withSchoolRef(refs.class(classId), resolvedSchoolId),
    withWriteMetadata(classRecord, resolvedSchoolId ? { schoolId: resolvedSchoolId } : {})
  );
};

export const saveSubjectRecord = (subjectName, schoolId) => {
  const subjectId = cleanId(subjectName, 'subject');
  return saveDocument(
    withSchoolRef(refs.subject(subjectId), schoolId),
    withWriteMetadata({ name: subjectName, id: subjectId }, schoolId ? { schoolId } : {})
  );
};

export const saveGroupSubjectRecord = ({
  classId,
  className,
  classIdx,
  groupName,
  subjects = [],
  subjectOrders = null,
  nextSubjectOrder = null,
  schoolId,
}) => {
  const effectiveClassKey = classId ?? classIdx;
  const docId = buildGroupSubjectDocId(effectiveClassKey, groupName);
  return saveDocument(
    withSchoolRef(refs.groupSubject(effectiveClassKey, groupName), schoolId),
    withWriteMetadata(
      {
        id: docId,
        classId: effectiveClassKey,
        className,
        classIdx,
        groupName,
        subjects,
        ...(subjectOrders ? { subjectOrders } : {}),
        ...(nextSubjectOrder != null ? { nextSubjectOrder } : {}),
      },
      schoolId ? { schoolId } : {}
    )
  );
};

export const loadGroupSubjectRecords = async (schoolId) => {
  const docs = await dbGetDocs(COLLECTIONS.groupSubjects, schoolId);
  return docs;
};

export const getStoredResultsFromLocal = (schoolId) => {
  try {
    const raw = localStorage.getItem(`scholasticbase_results_${schoolId || 'PROGGA_DEFAULT'}`);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
};

export const saveStoredResultToLocal = (result, schoolId) => {
  try {
    const existing = getStoredResultsFromLocal(schoolId);
    const updated = [result, ...existing.filter(r => r.id !== result.id)];
    localStorage.setItem(`scholasticbase_results_${schoolId || 'PROGGA_DEFAULT'}`, JSON.stringify(updated));
  } catch (e) {}
};

export const removeStoredResultFromLocal = (resultId, schoolId) => {
  try {
    const existing = getStoredResultsFromLocal(schoolId);
    const updated = existing.filter(r => r.id !== resultId);
    localStorage.setItem(`scholasticbase_results_${schoolId || 'PROGGA_DEFAULT'}`, JSON.stringify(updated));
  } catch (e) {}
};

export const saveResultEntry = async (result, schoolId) => {
  if (!result) return false;
  const resolvedSchoolId = schoolId || result.schoolId;

  // Enforce exam -> class -> group -> subject relationship before persisting
  if (result.examId && result.examId !== 'current') {
    const examDoc = await getDocumentData(withSchoolRef(refs.exam(result.examId), resolvedSchoolId)).catch(() => null);
    if (examDoc && examDoc.status !== 'deleted') {
      const norm = (v) => String(v || '').trim().toLowerCase();
      if (examDoc.targetClass && result.class && norm(examDoc.targetClass) !== norm(result.class)) {
        throw new Error(`Invalid class "${result.class}" for exam "${examDoc.name || result.examId}".`);
      }
      const examGroup = norm(examDoc.targetGroup);
      const examGroupId = norm(examDoc.targetGroupId);
      const resGroup = norm(result.group || result.section);
      const resGroupId = norm(result.groupId);
      const isExamGroupScoped = Boolean(examGroupId || (examGroup && examGroup !== 'all' && examGroup !== 'general'));
      if (isExamGroupScoped && (resGroup || resGroupId)) {
        const idMatch = Boolean(examGroupId && resGroupId && examGroupId === resGroupId);
        const nameMatch = Boolean(examGroup && resGroup && examGroup === resGroup);
        if (!idMatch && !nameMatch) {
          throw new Error(`Invalid group "${result.group || result.section || result.groupId}" for exam "${examDoc.name || result.examId}" (expected "${examDoc.targetGroup}").`);
        }
      }
      const allowedSet = new Set();
      if (examDoc.subjectRules && typeof examDoc.subjectRules === 'object') {
        Object.entries(examDoc.subjectRules).forEach(([sub, rule]) => {
          if (sub && rule && rule.included !== false) allowedSet.add(norm(sub));
        });
      }
      if (allowedSet.size === 0 && Array.isArray(examDoc.subjectOrder)) {
        examDoc.subjectOrder.forEach((sub) => sub && allowedSet.add(norm(sub)));
      }
      if (examDoc.optionalSnapshot?.optionalSubjectEnabled) {
        (examDoc.optionalSnapshot.compulsorySubjects || []).forEach((s) => s && allowedSet.add(norm(s)));
        (examDoc.optionalSnapshot.optionalSubjects || []).forEach((o) => {
          if (o?.subjectName && o.status !== 'Inactive') allowedSet.add(norm(o.subjectName));
        });
      }
      if (allowedSet.size > 0 && result.subject && !allowedSet.has(norm(result.subject))) {
        throw new Error(`Subject "${result.subject}" is not configured in exam "${examDoc.name || result.examId}".`);
      }
    }
  }

  const resultId = result.id || result.resultId || buildResultDocId(result);
  const updatedResult = { ...result, id: resultId, ...(resolvedSchoolId ? { schoolId: resolvedSchoolId } : {}) };
  saveStoredResultToLocal(updatedResult, resolvedSchoolId);
  return saveDocument(withSchoolRef(refs.result(resultId), resolvedSchoolId), withWriteMetadata(updatedResult));
};

export const deleteResultEntry = (resultId, schoolId) => {
  removeStoredResultFromLocal(resultId, schoolId);
  return deleteDocument(withSchoolRef(refs.result(resultId), schoolId));
};

export const getResultsForStudent = async (studentId, schoolId) => {
  const allResults = await dbGetDocs(COLLECTIONS.results, schoolId);
  return allResults.filter(r => String(r.studentId) === String(studentId));
};

export const purgeResultsForStudents = async (deletedStudents = [], schoolId) => {
  if (!Array.isArray(deletedStudents) || deletedStudents.length === 0) return;
  const allResults = await dbGetDocs(COLLECTIONS.results, schoolId);
  const deletedIds = new Set(deletedStudents.map(s => String(s.id || s.studentId)));

  for (const r of allResults) {
    if (deletedIds.has(String(r.studentId))) {
      await deleteResultEntry(r.id, schoolId);
    }
  }
};

export const saveExamSession = async (examSession, schoolId) => {
  if (!examSession) return false;
  const examId = examSession.id || examSession.examId || cleanId(examSession.name || examSession.title, 'exam');
  const resolvedSchoolId = schoolId || examSession.schoolId;
  return saveDocument(
    withSchoolRef(refs.exam(examId), resolvedSchoolId),
    withWriteMetadata({ ...examSession, id: examId, ...(resolvedSchoolId ? { schoolId: resolvedSchoolId } : {}) }),
    { merge: false }
  );
};

export const deleteExamSession = (examId, schoolId) => deleteDocument(withSchoolRef(refs.exam(examId), schoolId));

export const createDocSnapAdapter = (data) => {
  if (data == null) {
    return {
      exists: () => false,
      data: () => null,
    };
  }
  const payload = typeof data === 'object' ? data : { value: data };
  return {
    ...payload,
    exists: () => true,
    data: () => payload,
  };
};

export const createQuerySnapAdapter = (docs = []) => {
  const list = Array.isArray(docs) ? docs : [];
  const docSnaps = list.map((item, idx) => {
    const id = String(item?.id || item?._docId || item?.examId || item?.resultId || `doc_${idx}`);
    return {
      id,
      exists: () => true,
      data: () => item,
    };
  });
  return {
    docs: docSnaps,
    empty: docSnaps.length === 0,
    size: docSnaps.length,
    forEach: (cb) => docSnaps.forEach(cb),
  };
};

export const subscribeToExams = (onNext, onError, schoolId) => {
  return dbSubscribeToCollection(
    COLLECTIONS.exams,
    (exams) => {
      if (typeof onNext === 'function') onNext(createQuerySnapAdapter(exams));
    },
    onError,
    1500,
    schoolId
  );
};

export const subscribeToResults = (onNext, onError, schoolId) => {
  return dbSubscribeToCollection(
    COLLECTIONS.results,
    (results) => {
      if (typeof onNext === 'function') onNext(createQuerySnapAdapter(results));
    },
    onError,
    1500,
    schoolId
  );
};

export const subscribeToExamResults = (examId, onNext, onError, schoolId) => {
  const cleanExamId = String(examId || '').trim();
  if (!cleanExamId) return () => {};
  return dbSubscribeToQuery(
    COLLECTIONS.results,
    [{ field: 'examId', op: '==', value: cleanExamId }],
    (results) => {
      if (typeof onNext === 'function') onNext(createQuerySnapAdapter(results));
    },
    onError,
    schoolId
  );
};

export const queryResultsByExam = async (examId, schoolId) => {
  const cleanExamId = String(examId || '').trim();
  if (!cleanExamId) return [];
  return dbQueryDocs(
    COLLECTIONS.results,
    [{ field: 'examId', op: '==', value: cleanExamId }],
    schoolId
  );
};

export const subscribeToTeacherPanelData = (onNext, onError, schoolId) => {
  const targetRef = refs.teacherPanel(schoolId);
  return dbSubscribeToDoc(
    targetRef.collection,
    targetRef.docId,
    (data) => {
      if (typeof onNext === 'function') {
        const payload = data ? {
          classes: data.classes || [],
          teachers: data.teachers || [],
          teacherRoutines: data.teacherRoutines || {},
          timeSlots: data.timeSlots || [
            "৯:০০-৯:৫০", "৯:৫০-১০:৩৫", "১০:৩৫-১১:২০",
            "১১:২০-১২:০৫", "১২:০৫-১২:৫০", "১:৩০-২:১০", "২:১০-২:৫০"
          ],
          examSessions: data.examSessions || [],
          storedResults: data.storedResults || [],
          ...data
        } : null;
        onNext(createDocSnapAdapter(payload));
      }
    },
    onError,
    1500,
    schoolId
  );
};

export const provisionNewSchoolPortal = async ({ googleUser, schoolDetails }) => {
  const schoolId = String(schoolDetails?.schoolId || schoolDetails?.eiinNumber || cleanId(schoolDetails?.schoolName, 'school')).trim();
  const schoolProfileData = withWriteMetadata({
    ...schoolDetails,
    schoolId,
    setupCompleted: true,
    createdAt: new Date().toISOString()
  });

  await saveDocument(refs.school(schoolId), schoolProfileData);
  await saveDocument(refs.schoolProfile(), schoolProfileData);

  if (googleUser) {
    const userAccount = withWriteMetadata({
      uid: googleUser.uid || `user_${Date.now()}`,
      id: googleUser.uid || `user_${Date.now()}`,
      email: googleUser.email,
      displayName: googleUser.displayName || schoolDetails.principalName,
      schoolId,
      role: 'principal'
    });
    await saveDocument(refs.user(userAccount.id), userAccount);
  }

  return schoolId;
};

export const getRegisteredSchools = async () => {
  return dbGetDocs(COLLECTIONS.schools);
};
export const getRegisteredSchoolsFromFirestore = getRegisteredSchools;

export const deleteSchoolPortal = async (schoolId) => {
  await deleteDocument(refs.school(schoolId));
  return true;
};
export const deleteSchoolPortalFromFirestore = deleteSchoolPortal;
