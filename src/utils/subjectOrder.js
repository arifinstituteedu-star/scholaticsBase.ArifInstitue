/**
 * Shared Subject Serial Ordering Utility for ScholasticBase
 *
 * Single source of truth: Class/Group Subject Section (`groupSubjects` & `subjectOrders`).
 * Never sorts alphabetically, by subject ID, by Firebase doc ID, or by marks.
 */

export const normalizeSubjectKey = (name) => String(name || '').trim().toLowerCase();

export const extractGroupName = (group) => {
  if (typeof group === 'object' && group !== null) {
    return String(group.name || group.id || group.label || '').trim();
  }
  return String(group || '').trim();
};

/**
 * Finds the matching group key in a class's groupSubjects / groupSubjectOrders map.
 */
export const findGroupMapEntry = (mapObj, groupName) => {
  if (!mapObj || typeof mapObj !== 'object') return null;
  const cleanGroup = extractGroupName(groupName);
  if (!cleanGroup) return null;
  if (mapObj[cleanGroup] !== undefined) return mapObj[cleanGroup];
  const lower = cleanGroup.toLowerCase();
  for (const [k, v] of Object.entries(mapObj)) {
    if (String(k || '').trim().toLowerCase() === lower) {
      return v;
    }
  }
  return null;
};

/**
 * Ensures a subjectOrders map exists for an array of subjects, preserving existing order.
 * Returns { subjects, subjectOrders, nextSubjectOrder, migrated }.
 */
export const ensureSubjectOrderMetadata = (subjects = [], existingOrders = null, existingNextOrder = null) => {
  const cleanSubjects = [];
  const seen = new Set();
  for (const s of Array.isArray(subjects) ? subjects : []) {
    const clean = String(s || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleanSubjects.push(clean);
  }

  const orders = {};
  let maxOrder = 0;
  let hasAnyExistingOrder = false;

  if (existingOrders && typeof existingOrders === 'object') {
    for (const [k, v] of Object.entries(existingOrders)) {
      const num = Number(v);
      const key = normalizeSubjectKey(k);
      if (key && Number.isFinite(num) && num > 0) {
        orders[key] = num;
        if (num > maxOrder) maxOrder = num;
        hasAnyExistingOrder = true;
      }
    }
  }

  let nextOrder = Number.isFinite(Number(existingNextOrder)) && Number(existingNextOrder) > maxOrder
    ? Number(existingNextOrder)
    : maxOrder + 1;

  let migrated = false;
  for (const sub of cleanSubjects) {
    const key = normalizeSubjectKey(sub);
    if (orders[key] == null) {
      orders[key] = nextOrder;
      nextOrder += 1;
      migrated = true;
    }
  }

  // Sort cleanSubjects by their persistent subjectOrder ascending
  const orderedSubjects = [...cleanSubjects].sort((a, b) => {
    const oa = orders[normalizeSubjectKey(a)] ?? Number.MAX_SAFE_INTEGER;
    const ob = orders[normalizeSubjectKey(b)] ?? Number.MAX_SAFE_INTEGER;
    return oa - ob;
  });

  return {
    subjects: orderedSubjects,
    subjectOrders: orders,
    nextSubjectOrder: nextOrder,
    migrated: migrated || (!hasAnyExistingOrder && cleanSubjects.length > 0),
  };
};

/**
 * Builds an ordered Map<lowercaseSubjectName, serialNumber> for a given Class + Group.
 */
export const buildSubjectOrderMap = ({
  classData = null,
  groupName = '',
  examSession = null,
  groupSubjectsDocs = null,
} = {}) => {
  const orderMap = new Map();
  let nextFallbackRank = 1;

  const assignRank = (subName, explicitRank = null) => {
    const key = normalizeSubjectKey(subName);
    if (!key || orderMap.has(key)) return;
    if (explicitRank != null && Number.isFinite(Number(explicitRank))) {
      orderMap.set(key, Number(explicitRank));
      if (Number(explicitRank) >= nextFallbackRank) {
        nextFallbackRank = Number(explicitRank) + 1;
      }
    } else {
      orderMap.set(key, nextFallbackRank);
      nextFallbackRank += 1;
    }
  };

  const cleanGroup = extractGroupName(groupName);

  // 1. Primary source: Class/Group Subject Section orders on classData
  if (classData) {
    if (cleanGroup && cleanGroup.toLowerCase() !== 'all') {
      const groupOrders = findGroupMapEntry(classData.groupSubjectOrders, cleanGroup);
      if (groupOrders && typeof groupOrders === 'object') {
        const entries = Object.entries(groupOrders)
          .filter(([, v]) => Number.isFinite(Number(v)))
          .sort((a, b) => Number(a[1]) - Number(b[1]));
        entries.forEach(([subKey, rank]) => assignRank(subKey, Number(rank)));
      }

      const groupSubs = findGroupMapEntry(classData.groupSubjects, cleanGroup);
      if (Array.isArray(groupSubs)) {
        groupSubs.forEach((sub) => assignRank(sub));
      }
    } else if (classData.groupSubjects && typeof classData.groupSubjects === 'object') {
      // If no specific group is selected, preserve group-by-group configured order
      for (const [grpKey, subList] of Object.entries(classData.groupSubjects)) {
        const grpOrders = findGroupMapEntry(classData.groupSubjectOrders, grpKey);
        if (grpOrders && typeof grpOrders === 'object') {
          Object.entries(grpOrders)
            .filter(([, v]) => Number.isFinite(Number(v)))
            .sort((a, b) => Number(a[1]) - Number(b[1]))
            .forEach(([subKey, rank]) => assignRank(subKey, Number(rank)));
        }
        if (Array.isArray(subList)) {
          subList.forEach((sub) => assignRank(sub));
        }
      }
    }
  }

  // 2. Secondary source: groupSubjects Firestore collection docs (if provided)
  if (Array.isArray(groupSubjectsDocs) && groupSubjectsDocs.length > 0 && classData) {
    for (const entry of groupSubjectsDocs) {
      if (!entry) continue;
      const matchesClass =
        (classData.classId && entry.classId && String(entry.classId) === String(classData.classId)) ||
        (classData.classNum != null && entry.classId != null && String(entry.classId) === String(classData.classNum)) ||
        (classData.className && entry.className && normalizeSubjectKey(entry.className) === normalizeSubjectKey(classData.className));
      if (!matchesClass) continue;
      if (cleanGroup && cleanGroup.toLowerCase() !== 'all' && normalizeSubjectKey(entry.groupName) !== normalizeSubjectKey(cleanGroup)) {
        continue;
      }
      if (entry.subjectOrders && typeof entry.subjectOrders === 'object') {
        Object.entries(entry.subjectOrders)
          .filter(([, v]) => Number.isFinite(Number(v)))
          .sort((a, b) => Number(a[1]) - Number(b[1]))
          .forEach(([subKey, rank]) => assignRank(subKey, Number(rank)));
      }
      if (Array.isArray(entry.subjects)) {
        entry.subjects.forEach((sub) => assignRank(sub));
      }
    }
  }

  // 3. Exam-level subjectOrder array (only assigns rank to subjects not already in Class/Group Subject Section)
  if (Array.isArray(examSession?.subjectOrder)) {
    examSession.subjectOrder.forEach((sub) => assignRank(sub));
  }

  // 4. Optional snapshot compulsory & optional subjects (only for subjects not already ranked)
  if (examSession?.optionalSnapshot?.optionalSubjectEnabled) {
    (examSession.optionalSnapshot.compulsorySubjects || []).forEach((sub) => assignRank(sub));
    (examSession.optionalSnapshot.optionalSubjects || []).forEach((opt) => assignRank(opt?.subjectName));
  }

  return orderMap;
};

/**
 * Sorts an array of subject names (strings) OR subject result objects ({ subject, ... })
 * strictly according to the Class/Group persistent subjectOrder.
 * Subjects not present in the Class/Group configuration keep their relative input order at the end.
 */
export const sortSubjectsByOrder = (items = [], context = {}) => {
  if (!Array.isArray(items) || items.length <= 1) return Array.isArray(items) ? [...items] : [];
  const orderMap = buildSubjectOrderMap(context);
  if (orderMap.size === 0) return [...items];

  return items
    .map((item, idx) => {
      const name = typeof item === 'string' ? item : (item?.subject || item?.subjectName || item?.name || '');
      const rank = orderMap.get(normalizeSubjectKey(name));
      return {
        item,
        idx,
        rank: rank !== undefined ? rank : Number.MAX_SAFE_INTEGER,
      };
    })
    .sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank;
      return a.idx - b.idx;
    })
    .map((entry) => entry.item);
};
