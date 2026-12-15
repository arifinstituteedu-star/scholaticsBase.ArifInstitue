/**
 * examSubjectSync.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure, circular-dependency-free helpers for:
 *  1. Stripping deleted compulsory/optional subjects from an exam (including
 *     subjectRules, subjectOrder, optionalSnapshot.optionalSubjects,
 *     optionalSnapshot.studentAssignments, subjectCounts, and unassignedCount).
 *  2. Reconciling previously created unpublished exams against the group's
 *     current Optional Subject configuration and deletion tombstones.
 *  3. Identifying orphaned optional result records for unpublished exams.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { cleanId } from '../api/dataSchema.js';
import { normalizeSubjectKey, extractGroupName, findGroupMapEntry } from './subjectOrder.js';
import { getBranchKeyByClass, isSameClass } from './schoolResolver.js';
import { findClassForExam, getExamGroupScope, resolveClassGroupEntry } from './examStudentFilter.js';

const DEFAULT_SESSION = '2026';

export function normalizeBranchKey(rawBranch, className = '') {
  const b = String(rawBranch || '').trim().toLowerCase();
  if (b === 'high-school' || b === 'high_school' || b === 'secondary') return 'secondary';
  if (b === 'primary' || b === 'college') return b;
  if (className) return getBranchKeyByClass(className) || 'primary';
  return b || 'primary';
}

const getBranchCandidates = (rawBranch, className = '') => {
  const primaryKey = normalizeBranchKey(rawBranch, className);
  const set = new Set([primaryKey]);
  const rawLower = String(rawBranch || '').trim().toLowerCase();
  if (rawLower) set.add(rawLower);
  if (primaryKey === 'secondary') {
    set.add('high-school');
    set.add('high_school');
  }
  return Array.from(set);
};

const matchesGroupSubjectDocToClass = (docEntry, classObj, classes = []) => {
  if (!docEntry || !classObj) return false;
  if (classObj.classId && docEntry.classId && String(docEntry.classId) === String(classObj.classId)) return true;
  if (classObj.classNum != null && docEntry.classId != null && String(docEntry.classId) === String(classObj.classNum)) return true;
  if (classObj.className && docEntry.className && (String(docEntry.className).trim().toLowerCase() === String(docEntry.className).trim().toLowerCase() || isSameClass(docEntry.className, classObj.className))) {
    return true;
  }
  if (!docEntry.classId && !docEntry.className && docEntry.classIdx != null && Array.isArray(classes)) {
    return classes[Number(docEntry.classIdx)] === classObj;
  }
  return false;
};

/**
 * Authoritative resolver for active Class & Group normal subjects across
 * `classObj.groupSubjects` and Firestore `COLLECTIONS.groupSubjects` (`groupSubjectsDocs`).
 * Only includes groups that actively exist in `classObj.groups` (when groups are configured),
 * and excludes tombstoned subjects in `classObj.removedGroupSubjects`.
 */
export function getValidClassGroupSubjects(
  classObj,
  groupInput = null,
  groupSubjectsDocs = [],
  options = {}
) {
  const { classes = [], allowFlatClassFallback = true } = options || {};
  if (!classObj) return [];

  const configuredGroups = Array.isArray(classObj.groups) ? classObj.groups : [];
  const validGroupMap = new Map(); // normGroupName -> { name, subjects }

  const activeGroupNamesSet = new Set();
  configuredGroups.forEach((g) => {
    const resolved = resolveClassGroupEntry(classObj, g);
    const gName = resolved.name || extractGroupName(g);
    if (gName) activeGroupNamesSet.add(gName.toLowerCase());
  });

  const hasConfiguredGroups = activeGroupNamesSet.size > 0;
  const isGroupValid = (rawGroupName) => {
    const clean = extractGroupName(rawGroupName);
    if (!clean) return false;
    if (!hasConfiguredGroups) return true;
    const resolved = resolveClassGroupEntry(classObj, clean);
    const resolvedLower = (resolved.name || clean).toLowerCase();
    return activeGroupNamesSet.has(clean.toLowerCase()) || activeGroupNamesSet.has(resolvedLower);
  };

  // 1. Seed from classObj.groupSubjects
  if (classObj.groupSubjects && typeof classObj.groupSubjects === 'object') {
    for (const [gKey, subList] of Object.entries(classObj.groupSubjects)) {
      if (!isGroupValid(gKey) || !Array.isArray(subList)) continue;
      const gClean = extractGroupName(gKey);
      const removedList = findGroupMapEntry(classObj.removedGroupSubjects, gClean);
      const removedSet = new Set((Array.isArray(removedList) ? removedList : []).map(normalizeSubjectKey).filter(Boolean));
      const cleanSubs = subList
        .map((s) => String(s || '').trim())
        .filter((s) => s && !removedSet.has(normalizeSubjectKey(s)));
      validGroupMap.set(gClean.toLowerCase(), { name: gClean, subjects: cleanSubs });
    }
  }

  // 2. Overlay authoritative Firestore groupSubjectsDocs (when available)
  if (Array.isArray(groupSubjectsDocs) && groupSubjectsDocs.length > 0) {
    for (const docEntry of groupSubjectsDocs) {
      if (!docEntry?.groupName || !matchesGroupSubjectDocToClass(docEntry, classObj, classes)) continue;
      if (!isGroupValid(docEntry.groupName)) continue;
      const gClean = extractGroupName(docEntry.groupName);
      if (!Array.isArray(docEntry.subjects)) continue;
      const docTime = docEntry.updatedAt ? Date.parse(docEntry.updatedAt) : 0;
      const clsTime = classObj.updatedAt ? Date.parse(classObj.updatedAt) : 0;
      const existing = validGroupMap.get(gClean.toLowerCase());
      if (!existing || !clsTime || docTime >= clsTime) {
        const removedList = findGroupMapEntry(classObj.removedGroupSubjects, gClean);
        const removedSet = new Set((Array.isArray(removedList) ? removedList : []).map(normalizeSubjectKey).filter(Boolean));
        const cleanSubs = docEntry.subjects
          .map((s) => String(s || '').trim())
          .filter((s) => s && !removedSet.has(normalizeSubjectKey(s)));
        validGroupMap.set(gClean.toLowerCase(), { name: gClean, subjects: cleanSubs });
      }
    }
  }

  const seen = new Set();
  const result = [];
  const addUnique = (sub) => {
    const clean = String(sub || '').trim();
    const k = normalizeSubjectKey(clean);
    if (!k || seen.has(k)) return;
    seen.add(k);
    result.push(clean);
  };

  const targetGroupRaw = extractGroupName(groupInput);
  const targetGroupLower = targetGroupRaw.toLowerCase();

  if (targetGroupLower && targetGroupLower !== 'all' && targetGroupLower !== 'general') {
    const resolvedTarget = resolveClassGroupEntry(classObj, groupInput);
    const candidateNames = [resolvedTarget.name, targetGroupRaw].filter(Boolean);
    let matched = null;
    for (const cand of candidateNames) {
      if (validGroupMap.has(cand.toLowerCase())) {
        matched = validGroupMap.get(cand.toLowerCase());
        break;
      }
    }
    if (matched) {
      matched.subjects.forEach(addUnique);
      return result;
    }
    if (hasConfiguredGroups || validGroupMap.size > 0) {
      return [];
    }
  } else if (validGroupMap.size > 0 || hasConfiguredGroups) {
    for (const entry of validGroupMap.values()) {
      entry.subjects.forEach(addUnique);
    }
    return result;
  }

  // 3. Fallback to legacy flat classObj.subjects ONLY when no groups and no groupSubjects exist
  if (allowFlatClassFallback && !hasConfiguredGroups && validGroupMap.size === 0 && Array.isArray(classObj.subjects)) {
    classObj.subjects.forEach(addUnique);
  }

  return result;
}

const buildClassCtxKey = ({ branchKey, classKey, sessionId = DEFAULT_SESSION }) => {
  const b = cleanId(branchKey || 'general', 'general');
  const c = cleanId(classKey || 'class', 'class');
  const s = cleanId(sessionId || DEFAULT_SESSION, DEFAULT_SESSION);
  return `${s}::${b}::${c}`;
};

const buildGroupCtxKey = ({ branchKey, classKey, groupName, sessionId = DEFAULT_SESSION }) => {
  const classCtx = buildClassCtxKey({ branchKey, classKey, sessionId });
  const g = cleanId(groupName || 'general', 'general');
  return `${classCtx}::${g}`;
};

/**
 * Resolves all candidate class & group context keys for an exam
 * (handles branchKey aliases, classId/classNum/className variants, and sessionIds).
 */
export function resolveExamOptionalContextKeys(exam, optionalConfig, classes = []) {
  if (!exam || !optionalConfig) return null;

  const classObj = findClassForExam(exam, classes);
  const scope = getExamGroupScope(exam, classObj);
  const rawBranch = exam.branchKey || classObj?.branchKey || classObj?.branchId || classObj?.branch || '';
  const branchKey = normalizeBranchKey(rawBranch, exam.targetClass || classObj?.className);
  const branchCandidates = getBranchCandidates(rawBranch, exam.targetClass || classObj?.className);

  const sessionCandidates = Array.from(
    new Set(
      [
        exam.optionalSnapshot?.sessionId,
        optionalConfig?.activeSession,
        DEFAULT_SESSION,
      ]
        .map((v) => String(v || '').trim())
        .filter(Boolean)
    )
  );
  const sessionId = sessionCandidates[0] || DEFAULT_SESSION;

  const groupName = scope.isGroupScoped
    ? scope.groupName
    : (exam.optionalSnapshot?.groupName || (extractGroupName(exam.targetGroup) !== 'All' ? extractGroupName(exam.targetGroup) : '') || 'General');

  const classIndex = classObj && Array.isArray(classes) ? classes.indexOf(classObj) : -1;
  const classKeyCandidates = Array.from(
    new Set(
      [
        exam.optionalSnapshot?.classKey,
        exam.targetClassId,
        classObj?.classId,
        classObj?.classNum != null ? String(classObj.classNum) : '',
        classObj?.className,
        exam.targetClass,
        classIndex >= 0 ? String(classIndex) : '',
      ]
        .map((v) => String(v || '').trim())
        .filter(Boolean)
    )
  );

  // If exam is combined ('All') without a fixed optional group, include all valid groups of classObj too
  const groupCandidates = new Set([groupName]);
  if (!scope.isGroupScoped && Array.isArray(classObj?.groups)) {
    classObj.groups.forEach((g) => {
      const resolved = resolveClassGroupEntry(classObj, g);
      const label = resolved.name || extractGroupName(g);
      if (label) groupCandidates.add(label);
    });
  }

  const classCtxKeysSet = new Set();
  const groupCtxKeysSet = new Set();

  for (const sId of sessionCandidates) {
    for (const bKey of branchCandidates) {
      for (const ck of classKeyCandidates) {
        classCtxKeysSet.add(buildClassCtxKey({ branchKey: bKey, classKey: ck, sessionId: sId }));
        for (const gn of groupCandidates) {
          groupCtxKeysSet.add(buildGroupCtxKey({ branchKey: bKey, classKey: ck, groupName: gn, sessionId: sId }));
        }
      }
    }
  }

  return {
    classObj,
    scope,
    branchKey,
    sessionId,
    groupName,
    classKeyCandidates,
    classCtxKeys: Array.from(classCtxKeysSet),
    groupCtxKeys: Array.from(groupCtxKeysSet),
  };
}

/**
 * Returns active optional subject definitions from `optionalConfig` matching the exam's class and group scope.
 */
export function getActiveOptionalSubjectsForExam(exam, optionalConfig, classes = []) {
  if (!exam || !optionalConfig) return [];
  const ctx = resolveExamOptionalContextKeys(exam, optionalConfig, classes);
  if (!ctx) return [];

  const matchedSettings = ctx.classCtxKeys
    .map((k) => optionalConfig?.classSettings?.[k])
    .filter(Boolean);

  if (matchedSettings.length === 0 || !matchedSettings.some((s) => s.optionalSubjectEnabled === true)) {
    return [];
  }

  const seen = new Set();
  const list = [];
  for (const gk of ctx.groupCtxKeys) {
    const entries = optionalConfig?.groupOptionalSubjects?.[gk];
    if (!Array.isArray(entries)) continue;
    entries.forEach((opt) => {
      if (!opt || opt.status === 'Inactive') return;
      const name = String(opt.subjectName || opt.name || '').trim();
      const k = normalizeSubjectKey(name);
      if (!k || seen.has(k)) return;
      seen.add(k);
      list.push(opt);
    });
  }
  return list;
}

/**
 * Removes deleted subject keys/IDs from a single exam object
 * (subjectRules, subjectOrder, optionalSnapshot.optionalSubjects,
 *  optionalSnapshot.studentAssignments, subjectCounts, unassignedCount).
 * Returns { exam, changed, removedSubjects }.
 */
export function stripSubjectsFromExam(
  exam,
  deletedSubjectKeysSet,
  actorName = 'Administrator',
  options = {}
) {
  const {
    deletedSubjectIdsSet = null,
    preserveCompulsory = false,
    compulsoryNamesSet = null,
    auditAction = 'subject_cascade_removed',
  } = options || {};

  const hasNames = deletedSubjectKeysSet && deletedSubjectKeysSet.size > 0;
  const hasIds = deletedSubjectIdsSet && deletedSubjectIdsSet.size > 0;
  if (!exam || (!hasNames && !hasIds)) {
    return { exam, changed: false, removedSubjects: [] };
  }

  const isDeletedName = (name) => {
    const key = normalizeSubjectKey(name);
    if (!key) return false;
    if (preserveCompulsory && compulsoryNamesSet && compulsoryNamesSet.has(key)) return false;
    return hasNames ? deletedSubjectKeysSet.has(key) : false;
  };

  const isDeletedOptDef = (opt) => {
    if (!opt) return false;
    const subName = opt.subjectName || opt.name || '';
    const subKey = normalizeSubjectKey(subName);
    if (preserveCompulsory && compulsoryNamesSet && compulsoryNamesSet.has(subKey)) return false;
    const subId = String(opt.subjectId || opt.id || '').trim().toLowerCase();
    if (hasIds && subId && deletedSubjectIdsSet.has(subId)) return true;
    return hasNames && subKey ? deletedSubjectKeysSet.has(subKey) : false;
  };

  // Collect exact names of removed optional definitions so subjectRules/subjectOrder also match when deletion was triggered by ID
  const expandedDeletedKeys = new Set(deletedSubjectKeysSet ? Array.from(deletedSubjectKeysSet) : []);
  if (Array.isArray(exam.optionalSnapshot?.optionalSubjects)) {
    exam.optionalSnapshot.optionalSubjects.forEach((opt) => {
      if (isDeletedOptDef(opt)) {
        const k = normalizeSubjectKey(opt.subjectName || opt.name);
        if (k) expandedDeletedKeys.add(k);
      }
    });
  }

  const isDeletedSubjectName = (name) => {
    const key = normalizeSubjectKey(name);
    if (!key) return false;
    if (preserveCompulsory && compulsoryNamesSet && compulsoryNamesSet.has(key)) return false;
    return expandedDeletedKeys.has(key);
  };

  let changed = false;
  const removedNames = new Set();
  const nextExam = { ...exam };

  if (exam.subjectRules && typeof exam.subjectRules === 'object') {
    const nextRules = {};
    let rulesChanged = false;
    for (const [subName, rule] of Object.entries(exam.subjectRules)) {
      if (isDeletedSubjectName(subName)) {
        rulesChanged = true;
        removedNames.add(subName);
      } else {
        nextRules[subName] = rule;
      }
    }
    if (rulesChanged) {
      nextExam.subjectRules = nextRules;
      changed = true;
    }
  }

  if (Array.isArray(exam.subjectOrder)) {
    const nextOrder = exam.subjectOrder.filter((subName) => {
      if (isDeletedSubjectName(subName)) {
        removedNames.add(subName);
        return false;
      }
      return true;
    });
    if (nextOrder.length !== exam.subjectOrder.length) {
      nextExam.subjectOrder = nextOrder;
      changed = true;
    }
  }

  if (exam.optionalSnapshot && typeof exam.optionalSnapshot === 'object') {
    const snap = exam.optionalSnapshot;
    const nextSnap = { ...snap };
    let snapChanged = false;

    if (Array.isArray(snap.compulsorySubjects)) {
      const nextComp = snap.compulsorySubjects.filter((s) => {
        if (isDeletedSubjectName(s)) {
          removedNames.add(s);
          return false;
        }
        return true;
      });
      if (nextComp.length !== snap.compulsorySubjects.length) {
        nextSnap.compulsorySubjects = nextComp;
        snapChanged = true;
      }
    }

    if (Array.isArray(snap.optionalSubjects)) {
      const nextOpt = snap.optionalSubjects.filter((o) => {
        if (isDeletedOptDef(o) || isDeletedSubjectName(o?.subjectName || o?.name)) {
          const n = o?.subjectName || o?.name;
          if (n) removedNames.add(n);
          return false;
        }
        return true;
      });
      if (nextOpt.length !== snap.optionalSubjects.length) {
        nextSnap.optionalSubjects = nextOpt;
        snapChanged = true;
      }
    }

    // Clean studentAssignments (the live exam snapshot field) and legacy studentAllocations if present
    const assignmentFields = ['studentAssignments', 'studentAllocations'];
    for (const field of assignmentFields) {
      if (snap[field] && typeof snap[field] === 'object') {
        const nextMap = {};
        let mapChanged = false;
        for (const [stuKey, entry] of Object.entries(snap[field])) {
          if (!entry || typeof entry !== 'object') {
            nextMap[stuKey] = entry;
            continue;
          }
          const listField = Array.isArray(entry.optionalSubjects)
            ? 'optionalSubjects'
            : (Array.isArray(entry.subjects) ? 'subjects' : null);

          if (!listField) {
            nextMap[stuKey] = entry;
            continue;
          }

          const origSubs = entry[listField];
          const nextSubs = origSubs.filter((s) => {
            if (isDeletedSubjectName(s)) {
              removedNames.add(s);
              return false;
            }
            return true;
          });

          if (nextSubs.length !== origSubs.length) {
            mapChanged = true;
            if (nextSubs.length > 0) {
              nextMap[stuKey] = { ...entry, [listField]: nextSubs };
            }
            // If nextSubs.length === 0, omit stuKey so unassignedCount stays accurate
          } else {
            nextMap[stuKey] = entry;
          }
        }
        if (mapChanged) {
          nextSnap[field] = nextMap;
          snapChanged = true;
        }
      }
    }

    if (snapChanged) {
      // Recompute subjectCounts & unassignedCount accurately from remaining studentAssignments
      if (nextSnap.subjectCounts && typeof nextSnap.subjectCounts === 'object') {
        const nextCounts = {};
        (nextSnap.optionalSubjects || []).forEach((o) => {
          if (o?.subjectName) nextCounts[o.subjectName] = 0;
        });
        const assignmentsObj = nextSnap.studentAssignments || {};
        Object.values(assignmentsObj).forEach((entry) => {
          (entry?.optionalSubjects || []).forEach((subName) => {
            nextCounts[subName] = (nextCounts[subName] || 0) + 1;
          });
        });
        nextSnap.subjectCounts = nextCounts;
      }

      if (typeof nextSnap.totalStudents === 'number') {
        const assignedTotal = Object.keys(nextSnap.studentAssignments || {}).length;
        nextSnap.unassignedCount = Math.max(0, nextSnap.totalStudents - assignedTotal);
      }

      if (preserveCompulsory && removedNames.size > 0) {
        const prevDeleted = Array.isArray(snap.deletedOptionalSubjects) ? snap.deletedOptionalSubjects : [];
        nextSnap.deletedOptionalSubjects = Array.from(new Set([...prevDeleted, ...Array.from(removedNames)]));
      }

      nextSnap.auditHistory = [
        {
          action: auditAction,
          removedSubjects: Array.from(removedNames),
          timestamp: new Date().toISOString(),
          updatedBy: actorName,
        },
        ...(Array.isArray(snap.auditHistory) ? snap.auditHistory : []),
      ].slice(0, 50);

      nextExam.optionalSnapshot = nextSnap;
      changed = true;
    }
  }

  if (changed) {
    const now = new Date().toISOString();
    nextExam.updatedAt = now;
    nextExam.updatedBy = actorName;
    nextExam.auditHistory = [
      {
        action: auditAction,
        removedSubjects: Array.from(removedNames.size > 0 ? removedNames : expandedDeletedKeys),
        timestamp: now,
        updatedBy: actorName,
      },
      ...(Array.isArray(exam.auditHistory) ? exam.auditHistory : []),
    ].slice(0, 50);
  }

  return { exam: nextExam, changed, removedSubjects: Array.from(removedNames) };
}

/**
 * Inspects an exam against optionalConfig to determine which optional subjects
 * have been deleted or removed from the group's current optional subject configuration.
 */
export function getObsoleteOptionalSubjectsForExam(
  exam,
  optionalConfig,
  classes = [],
  groupSubjectsDocs = [],
  resultsForExam = []
) {
  const empty = { obsoleteIds: new Set(), obsoleteNames: new Set(), compulsoryNamesSet: new Set(), hasLoadedScope: false };
  if (!exam || exam.isPublished || exam.status === 'deleted') {
    return empty;
  }

  const classObj = findClassForExam(exam, classes);
  const scope = getExamGroupScope(exam, classObj);
  const effectiveOptionalConfig = optionalConfig || {};
  const ctx = optionalConfig ? resolveExamOptionalContextKeys(exam, effectiveOptionalConfig, classes) : null;
  const classCtxKeys = ctx?.classCtxKeys || [];
  const groupCtxKeys = ctx?.groupCtxKeys || [];

  // Determine whether current Class/Group normal subject catalog is loaded
  const hasGroupDocsForClass =
    classObj &&
    Array.isArray(groupSubjectsDocs) &&
    groupSubjectsDocs.some((d) => matchesGroupSubjectDocToClass(d, classObj, classes));
  const hasLoadedClassCatalog = Boolean(
    classObj &&
    (
      (Array.isArray(classObj.groups) && classObj.groups.length > 0) ||
      (classObj.groupSubjects && Object.keys(classObj.groupSubjects).length > 0) ||
      hasGroupDocsForClass ||
      Array.isArray(classObj.subjects)
    )
  );

  // Authoritative valid normal/compulsory subjects currently assigned to this exam's Class & Group scope
  const targetGroupArg = scope.isGroupScoped ? scope.groupName : 'All';
  const validNormalSubjects = hasLoadedClassCatalog
    ? getValidClassGroupSubjects(classObj, targetGroupArg, groupSubjectsDocs, { classes })
    : [];
  const validNormalNamesSet = new Set(validNormalSubjects.map(normalizeSubjectKey).filter(Boolean));

  // Verify whether optionalConfig carries explicit settings/subjects for this class/group
  const matchedClassCtxList = classCtxKeys.filter(
    (k) => effectiveOptionalConfig?.classSettings && k in effectiveOptionalConfig.classSettings
  );
  const matchedGroupCtxList = groupCtxKeys.filter(
    (k) =>
      (effectiveOptionalConfig?.groupOptionalSubjects && k in effectiveOptionalConfig.groupOptionalSubjects) ||
      (effectiveOptionalConfig?.deletedGroupOptionalSubjects && k in effectiveOptionalConfig.deletedGroupOptionalSubjects)
  );

  const hasLoadedOptScope = Boolean(matchedClassCtxList.length > 0 || matchedGroupCtxList.length > 0);
  if (!hasLoadedClassCatalog && !hasLoadedOptScope) {
    return empty;
  }

  // Only treat exam snapshot's compulsorySubjects as authoritative when class catalog is unavailable;
  // when the class catalog is loaded, validate compulsory subjects strictly against live Group assignments.
  const compulsoryNamesSet = new Set(validNormalNamesSet);
  if (!hasLoadedClassCatalog) {
    (exam.optionalSnapshot?.compulsorySubjects || []).forEach((s) => {
      const k = normalizeSubjectKey(s);
      if (k) compulsoryNamesSet.add(k);
    });
  }

  const obsoleteIds = new Set();
  const obsoleteNames = new Set();

  // Live optional subjects for this exam (respecting optionalSubjectEnabled across matching classSettings)
  const isClassOptEnabled = matchedClassCtxList.some(
    (k) => effectiveOptionalConfig?.classSettings?.[k]?.optionalSubjectEnabled === true
  );
  const isClassOptExplicitlyDisabled =
    matchedClassCtxList.length > 0 && !isClassOptEnabled;

  const liveOptionalList = [];
  if (!isClassOptExplicitlyDisabled && (matchedClassCtxList.length === 0 || isClassOptEnabled)) {
    groupCtxKeys.forEach((gk) => {
      const list = effectiveOptionalConfig?.groupOptionalSubjects?.[gk];
      if (Array.isArray(list)) {
        list.forEach((o) => {
          if (o && o.status !== 'Inactive') liveOptionalList.push(o);
        });
      }
    });
  }

  const liveOptionalIds = new Set(
    liveOptionalList.map((o) => String(o?.subjectId || '').trim().toLowerCase()).filter(Boolean)
  );
  const liveOptionalNames = new Set(
    liveOptionalList.map((o) => normalizeSubjectKey(o?.subjectName || o?.name)).filter(Boolean)
  );

  // Entered result subjects for this exam (to preserve genuine historical marks on old unpublished exams
  // unless explicitly deleted via tombstone)
  const enteredResultSubjectsSet = new Set();
  if (Array.isArray(resultsForExam)) {
    resultsForExam.forEach((r) => {
      const k = normalizeSubjectKey(r?.subject);
      if (k) enteredResultSubjectsSet.add(k);
    });
  }

  // 1. Explicit deletion tombstones from optionalConfig, exam snapshot, and class removedGroupSubjects
  for (const gk of groupCtxKeys) {
    const tombstones = effectiveOptionalConfig?.deletedGroupOptionalSubjects?.[gk];
    if (Array.isArray(tombstones)) {
      tombstones.forEach((t) => {
        const tid = String(t?.subjectId || '').trim().toLowerCase();
        const tname = normalizeSubjectKey(t?.subjectName || t?.name);
        if (tname && (compulsoryNamesSet.has(tname) || liveOptionalNames.has(tname))) return;
        if (tid) obsoleteIds.add(tid);
        if (tname) obsoleteNames.add(tname);
      });
    }
  }

  if (Array.isArray(exam.optionalSnapshot?.deletedOptionalSubjects)) {
    exam.optionalSnapshot.deletedOptionalSubjects.forEach((s) => {
      const k = normalizeSubjectKey(s);
      if (k && !compulsoryNamesSet.has(k) && !liveOptionalNames.has(k)) {
        obsoleteNames.add(k);
      }
    });
  }

  if (classObj?.removedGroupSubjects && typeof classObj.removedGroupSubjects === 'object') {
    const removedLists = scope.isGroupScoped
      ? [findGroupMapEntry(classObj.removedGroupSubjects, scope.groupName)]
      : Object.values(classObj.removedGroupSubjects);
    removedLists.forEach((list) => {
      if (!Array.isArray(list)) return;
      list.forEach((s) => {
        const k = normalizeSubjectKey(s);
        if (k && !validNormalNamesSet.has(k) && !liveOptionalNames.has(k)) {
          obsoleteNames.add(k);
        }
      });
    });
  }

  // 2. Compare optionalSnapshot.optionalSubjects against live active optional subjects
  if (Array.isArray(exam.optionalSnapshot?.optionalSubjects)) {
    exam.optionalSnapshot.optionalSubjects.forEach((snapOpt) => {
      const sId = String(snapOpt?.subjectId || '').trim().toLowerCase();
      const sName = normalizeSubjectKey(snapOpt?.subjectName || snapOpt?.name);
      if (!sName || compulsoryNamesSet.has(sName)) return;

      const stillExistsInGroup =
        !isClassOptExplicitlyDisabled &&
        ((sId && liveOptionalIds.has(sId)) || liveOptionalNames.has(sName));

      if (!stillExistsInGroup && !enteredResultSubjectsSet.has(sName)) {
        if (sId) obsoleteIds.add(sId);
        if (sName) obsoleteNames.add(sName);
      } else if (!stillExistsInGroup && hasLoadedOptScope && (matchedGroupCtxList.length > 0 || isClassOptExplicitlyDisabled)) {
        // Explicit optional config for this group no longer contains this optional subject
        if (sId) obsoleteIds.add(sId);
        if (sName) obsoleteNames.add(sName);
      }
    });
  }

  // 3. When the Class's valid Group subjects catalog is loaded, validate EVERY subject referenced
  //    in subjectRules, subjectOrder, compulsorySubjects, or studentAssignments (catches stale subjects
  //    that were deleted before tombstones existed or leaked into compulsorySubjects/subjectRules)
  if (hasLoadedClassCatalog) {
    const checkExamSubjectCandidate = (rawName) => {
      const sName = normalizeSubjectKey(rawName);
      if (!sName) return;
      if (validNormalNamesSet.has(sName)) return;
      if (liveOptionalNames.has(sName)) return;
      if (enteredResultSubjectsSet.has(sName)) return;
      obsoleteNames.add(sName);
    };

    if (exam.subjectRules && typeof exam.subjectRules === 'object') {
      Object.keys(exam.subjectRules).forEach(checkExamSubjectCandidate);
    }
    if (Array.isArray(exam.subjectOrder)) {
      exam.subjectOrder.forEach(checkExamSubjectCandidate);
    }
    if (Array.isArray(exam.optionalSnapshot?.compulsorySubjects)) {
      exam.optionalSnapshot.compulsorySubjects.forEach(checkExamSubjectCandidate);
    }
    if (exam.optionalSnapshot?.studentAssignments && typeof exam.optionalSnapshot.studentAssignments === 'object') {
      Object.values(exam.optionalSnapshot.studentAssignments).forEach((entry) => {
        (entry?.optionalSubjects || entry?.subjects || []).forEach(checkExamSubjectCandidate);
      });
    }
  }

  return {
    obsoleteIds,
    obsoleteNames,
    compulsoryNamesSet,
    hasLoadedScope: true,
  };
}

/**
 * Reconciles an unpublished exam against optionalConfig and live Class/Group subject assignments,
 * removing obsolete/unassigned subjects while preserving compulsory subjects and published exams.
 */
export function sanitizeExamAgainstOptionalConfig(
  exam,
  optionalConfig,
  classes = [],
  groupSubjectsDocs = [],
  resultsForExam = []
) {
  if (!exam || exam.isPublished || exam.status === 'deleted') {
    return { exam, changed: false, removedSubjects: [] };
  }

  const { obsoleteIds, obsoleteNames, compulsoryNamesSet, hasLoadedScope } =
    getObsoleteOptionalSubjectsForExam(exam, optionalConfig, classes, groupSubjectsDocs, resultsForExam);

  if (!hasLoadedScope || (obsoleteIds.size === 0 && obsoleteNames.size === 0)) {
    return { exam, changed: false, removedSubjects: [] };
  }

  return stripSubjectsFromExam(exam, obsoleteNames, 'System Sync', {
    deletedSubjectIdsSet: obsoleteIds,
    preserveCompulsory: true,
    compulsoryNamesSet,
    auditAction: 'optional_subject_synced',
  });
}

/**
 * Checks whether a saved result record belongs to an obsolete/deleted optional subject
 * for an unpublished exam (so orphaned result rows do not resurrect deleted columns).
 */
export function isResultObsoleteOptionalForExam(
  result,
  exam,
  optionalConfig,
  classes = [],
  groupSubjectsDocs = []
) {
  if (!result || !exam || exam.isPublished) return false;
  const subKey = normalizeSubjectKey(result.subject);
  if (!subKey) return false;

  const { obsoleteNames, compulsoryNamesSet } = getObsoleteOptionalSubjectsForExam(
    exam,
    optionalConfig,
    classes,
    groupSubjectsDocs
  );

  if (compulsoryNamesSet && compulsoryNamesSet.has(subKey)) return false;
  if (obsoleteNames.has(subKey)) return true;

  const effectiveCompulsory = new Set(compulsoryNamesSet || []);
  if (effectiveCompulsory.size === 0) {
    (exam.optionalSnapshot?.compulsorySubjects || []).forEach((s) => {
      const k = normalizeSubjectKey(s);
      if (k) effectiveCompulsory.add(k);
    });
  }

  if (effectiveCompulsory.has(subKey)) return false;

  const snap = exam.optionalSnapshot;
  if (
    Array.isArray(snap?.deletedOptionalSubjects) &&
    snap.deletedOptionalSubjects.some((n) => normalizeSubjectKey(n) === subKey)
  ) {
    return true;
  }

  if (snap?.optionalSubjectEnabled) {
    const activeOptNames = new Set(
      (snap.optionalSubjects || [])
        .map((o) => normalizeSubjectKey(o?.subjectName || o?.name))
        .filter(Boolean)
    );
    const inRules = exam.subjectRules && Object.keys(exam.subjectRules).some(
      (k) => normalizeSubjectKey(k) === subKey && exam.subjectRules[k]?.included !== false
    );
    if (
      String(result.subjectType || '').toLowerCase() === 'optional' &&
      !activeOptNames.has(subKey)
    ) {
      return true;
    }
    if (effectiveCompulsory.size > 0 && !activeOptNames.has(subKey) && !inRules) {
      return true;
    }
  }

  return false;
}
