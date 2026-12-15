import React, { useState, useMemo, useEffect } from 'react';
import {
  DEFAULT_ACADEMIC_SESSION,
  getClassOptionalSettings,
  getGroupOptionalSubjects,
  getGroupAllocations,
  getStudentStableKey,
  saveGroupOptionalSubjects,
  assignOptionalSubjectsToStudents,
} from '../api/optionalSubjects.js';
import { cleanId } from '../api/dataSchema.js';
import {
  inspectOptionalSubjectDeletionImpact,
  deleteOptionalSubjectCascade,
} from '../api/optionalSubjectCascade.js';
import { useAlert } from '../hooks/useAlert.js';
import useConfirm from '../hooks/useConfirm.js';
import './GroupOptionalSubjectPanel.css';

export default function GroupOptionalSubjectPanel({
  config,
  onConfigUpdated,
  schoolId,
  branchKey,
  classKey,
  className,
  groupName,
  students = [],
  compulsorySubjects = [],
  classes = [],
  isReadOnly = false,
  actorName = 'Administrator',
}) {
  const { showAlert } = useAlert();
  const confirm = useConfirm();
  const [deletingSubjectId, setDeletingSubjectId] = useState(null);
  const sessionId = config?.activeSession || DEFAULT_ACADEMIC_SESSION;

  const classSettings = useMemo(
    () => getClassOptionalSettings(config, { branchKey, classKey, sessionId }),
    [config, branchKey, classKey, sessionId]
  );

  const optionalSubjects = useMemo(
    () => getGroupOptionalSubjects(config, { branchKey, classKey, groupName, sessionId }),
    [config, branchKey, classKey, groupName, sessionId]
  );

  const allocations = useMemo(
    () => getGroupAllocations(config, { branchKey, classKey, groupName, sessionId }),
    [config, branchKey, classKey, groupName, sessionId]
  );

  // Collapsible enrollment state (collapsed by default)
  const [isEnrollmentOpen, setIsEnrollmentOpen] = useState(false);
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 768px)').matches : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mql = window.matchMedia('(max-width: 768px)');
    const onChange = (e) => setIsMobile(e.matches);
    setIsMobile(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  // Close mobile full-screen enrollment overlay on Escape key
  useEffect(() => {
    if (!isEnrollmentOpen || !isMobile) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setIsEnrollmentOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isEnrollmentOpen, isMobile]);

  // Add Optional Subject form state
  const [subName, setSubName] = useState('');
  const [subCode, setSubCode] = useState('');
  const [fullMarks, setFullMarks] = useState(100);
  const [passMarks, setPassMarks] = useState(33);
  const [credit, setCredit] = useState(1);
  const [weight, setWeight] = useState(1);
  const [showAddForm, setShowAddForm] = useState(false);

  // Enrollment search, filter, and bulk selection
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSubject, setFilterSubject] = useState('all'); // 'all' | 'assigned' | 'unassigned' | subjectName
  const [selectedStudentKeys, setSelectedStudentKeys] = useState(new Set());
  const [bulkSubject, setBulkSubject] = useState('');
  const [saving, setSaving] = useState(false);

  // Must be enabled at class level to display
  if (!classSettings.optionalSubjectEnabled) {
    return null;
  }

  const activeOptionalSubjects = optionalSubjects.filter((s) => s.status !== 'Inactive');
  const isMultipleMode = classSettings.allocationPolicy?.mode === 'multiple';

  // Compute summary metrics from actual database data
  const stats = useMemo(() => {
    const subjectCounts = {};
    optionalSubjects.forEach((s) => {
      subjectCounts[s.subjectName] = 0;
    });
    let assignedCount = 0;
    let unassignedCount = 0;

    students.forEach((student) => {
      const sKey = getStudentStableKey(student);
      const alloc = allocations[sKey];
      const assigned = Array.isArray(alloc?.subjects) ? alloc.subjects : [];
      if (assigned.length > 0) {
        assignedCount += 1;
        assigned.forEach((name) => {
          subjectCounts[name] = (subjectCounts[name] || 0) + 1;
        });
      } else {
        unassignedCount += 1;
      }
    });

    return {
      totalStudents: students.length,
      totalOptionalSubjects: optionalSubjects.length,
      assignedCount,
      unassignedCount,
      subjectCounts,
    };
  }, [students, optionalSubjects, allocations]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((student) => {
      const sKey = getStudentStableKey(student);
      const alloc = allocations[sKey];
      const assigned = Array.isArray(alloc?.subjects) ? alloc.subjects : [];

      if (filterSubject === 'assigned' && assigned.length === 0) return false;
      if (filterSubject === 'unassigned' && assigned.length > 0) return false;
      if (filterSubject !== 'all' && filterSubject !== 'assigned' && filterSubject !== 'unassigned') {
        if (!assigned.some((n) => n.toLowerCase() === filterSubject.toLowerCase())) return false;
      }

      if (!q) return true;
      return (
        String(student.name || '').toLowerCase().includes(q) ||
        String(student.roll || '').toLowerCase().includes(q) ||
        String(student.id || student.studentId || sKey).toLowerCase().includes(q)
      );
    });
  }, [students, allocations, searchQuery, filterSubject]);

  const handleAddOptionalSubject = async (e) => {
    e.preventDefault();
    const trimmed = subName.trim();
    if (!trimmed) {
      showAlert('Please enter an optional subject name.', 'Validation Error', 'warning');
      return;
    }
    if (optionalSubjects.some((s) => s.subjectName.toLowerCase() === trimmed.toLowerCase())) {
      showAlert(`"${trimmed}" is already configured as an optional subject in ${groupName}.`, 'Duplicate Subject', 'warning');
      return;
    }
    if (compulsorySubjects.some((c) => String(c || '').trim().toLowerCase() === trimmed.toLowerCase())) {
      showAlert(`"${trimmed}" is already a compulsory subject in ${groupName}.`, 'Subject Conflict', 'warning');
      return;
    }
    if (Number(passMarks) > Number(fullMarks)) {
      showAlert('Pass marks cannot exceed full marks.', 'Validation Error', 'warning');
      return;
    }

    setSaving(true);
    try {
      const nextList = [
        ...optionalSubjects,
        {
          subjectId: cleanId(trimmed, 'opt-sub'),
          subjectName: trimmed,
          subjectCode: subCode.trim(),
          subjectType: 'optional',
          fullMarks: Number(fullMarks) || 100,
          passMarks: Number(passMarks) || 33,
          cqTotal: Math.round((Number(fullMarks) || 100) * 0.7),
          cqPass: Math.round((Number(passMarks) || 33) * 0.7),
          mcqTotal: Math.round((Number(fullMarks) || 100) * 0.3),
          mcqPass: Math.round((Number(passMarks) || 33) * 0.3),
          hasMcq: true,
          credit: Number(credit) || 1,
          weight: Number(weight) || 1,
          gradeScaleId: classSettings.gradeScaleId || 'default_scale',
          status: 'Active',
        },
      ];
      const nextConfig = await saveGroupOptionalSubjects(
        config,
        { branchKey, classKey, groupName, sessionId },
        nextList,
        schoolId
      );
      onConfigUpdated?.(nextConfig);
      setSubName('');
      setSubCode('');
      setShowAddForm(false);
    } catch (err) {
      showAlert(err?.message || 'Could not save optional subject.', 'Error', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSubjectStatus = async (subjectId) => {
    const nextList = optionalSubjects.map((s) =>
      s.subjectId === subjectId
        ? { ...s, status: s.status === 'Inactive' ? 'Active' : 'Inactive' }
        : s
    );
    const nextConfig = await saveGroupOptionalSubjects(
      config,
      { branchKey, classKey, groupName, sessionId },
      nextList,
      schoolId
    );
    onConfigUpdated?.(nextConfig);
  };

  const handleRemoveOptionalSubject = async (subjectId, subjectName) => {
    if (saving || deletingSubjectId || isReadOnly) return;
    setDeletingSubjectId(subjectId);
    try {
      const impact = await inspectOptionalSubjectDeletionImpact({
        schoolId,
        config,
        branchKey,
        classKey,
        className,
        groupName,
        subjectId,
        subjectName,
        classes,
      });

      const details = [
        `Subject: ${subjectName}`,
        `Group: ${className ? `${className} — ` : ''}${groupName} Group`,
        `Affected Student Assignments: ${impact.affectedStudentAssignments}`,
        `Affected Examinations: ${impact.totalExamCount} (${impact.unpublishedExamCount} active, ${impact.publishedExamCount} published)`,
        `Historical Marks Found: ${impact.totalResultCount > 0 ? `Yes (${impact.unpublishedResultCount} active, ${impact.publishedResultCount} published)` : 'No'}`,
      ];

      const consequences = [
        'This will permanently remove the optional subject from this group configuration and clear student optional assignments for this subject.',
        impact.unpublishedExamCount > 0
          ? `It will also remove "${subjectName}" from ${impact.unpublishedExamCount} active examination(s), Result Entry, Tabulation, and Marksheets.`
          : 'Any active examinations for this group will be synchronized automatically.',
        impact.unpublishedResultCount > 0
          ? `An audit backup will be archived before removing ${impact.unpublishedResultCount} active/unpublished mark row(s) so no orphaned columns remain.`
          : null,
        impact.publishedExamCount > 0 || impact.publishedResultCount > 0
          ? 'Published examination snapshots and published historical marks will remain preserved.'
          : null,
        'Other groups and classes will not be affected.',
      ].filter(Boolean);

      const confirmed = await confirm({
        title: `Delete Optional Subject "${subjectName}"?`,
        message: `${details.join('\n')}\n\n${consequences.join(' ')}`,
        confirmText: 'Yes, Delete Permanently',
        cancelText: 'Cancel',
      });

      if (!confirmed) return;

      setSaving(true);
      const result = await deleteOptionalSubjectCascade({
        schoolId,
        config,
        branchKey,
        classKey,
        className,
        groupName,
        subjectId,
        subjectName,
        actorName,
        deleteUnpublishedMarks: true,
        classes,
      });

      onConfigUpdated?.(result.nextConfig);
      if (filterSubject && filterSubject.toLowerCase() === String(subjectName || '').trim().toLowerCase()) {
        setFilterSubject('all');
      }
      if (bulkSubject && bulkSubject.toLowerCase() === String(subjectName || '').trim().toLowerCase()) {
        setBulkSubject('');
      }

      const summaryParts = [
        `Removed "${subjectName}" from ${groupName}.`,
        result.cleanedAssignmentCount > 0 ? `Cleared ${result.cleanedAssignmentCount} student assignment(s).` : null,
        result.updatedExamCount > 0 ? `Updated ${result.updatedExamCount} active exam(s).` : null,
        result.deletedResultCount > 0 ? `Archived & cleaned ${result.deletedResultCount} active mark row(s).` : null,
      ].filter(Boolean);

      showAlert(summaryParts.join(' '), 'Optional Subject Deleted', 'success');
    } catch (err) {
      showAlert(err?.message || `Could not delete optional subject "${subjectName}".`, 'Deletion Failed', 'error');
    } finally {
      setDeletingSubjectId(null);
      setSaving(false);
    }
  };

  const handleSingleStudentAssign = async (student, nextSubjectNames) => {
    setSaving(true);
    try {
      const nextConfig = await assignOptionalSubjectsToStudents(
        config,
        { branchKey, classKey, groupName, sessionId, groupStudents: students },
        [{ student, subjectNames: nextSubjectNames }],
        schoolId,
        actorName,
        'Individual assignment'
      );
      onConfigUpdated?.(nextConfig);
    } catch (err) {
      showAlert(err?.message || 'Assignment failed.', 'Validation Error', 'warning');
    } finally {
      setSaving(false);
    }
  };

  const handleBulkAssign = async () => {
    if (selectedStudentKeys.size === 0) {
      showAlert('Select at least one student first.', 'No Students Selected', 'warning');
      return;
    }
    if (!bulkSubject) {
      showAlert('Select an optional subject to assign.', 'No Subject Selected', 'warning');
      return;
    }

    const targets = students.filter((s) => selectedStudentKeys.has(getStudentStableKey(s)));
    const payload = targets.map((student) => {
      if (bulkSubject === '__CLEAR__') {
        return { student, subjectNames: [] };
      }
      if (isMultipleMode) {
        const sKey = getStudentStableKey(student);
        const existing = allocations[sKey]?.subjects || [];
        return { student, subjectNames: Array.from(new Set([...existing, bulkSubject])) };
      }
      return { student, subjectNames: [bulkSubject] };
    });

    setSaving(true);
    try {
      const nextConfig = await assignOptionalSubjectsToStudents(
        config,
        { branchKey, classKey, groupName, sessionId, groupStudents: students },
        payload,
        schoolId,
        actorName,
        'Bulk assignment'
      );
      onConfigUpdated?.(nextConfig);
      setSelectedStudentKeys(new Set());
      setBulkSubject('');
      setIsBulkOpen(false);
      showAlert(`Updated optional subject for ${targets.length} student(s).`, 'Bulk Assignment Complete', 'success');
    } catch (err) {
      showAlert(err?.message || 'Bulk assignment failed.', 'Validation Error', 'warning');
    } finally {
      setSaving(false);
    }
  };

  const toggleSelectStudent = (sKey) => {
    setSelectedStudentKeys((prev) => {
      const next = new Set(prev);
      next.has(sKey) ? next.delete(sKey) : next.add(sKey);
      return next;
    });
  };

  const selectAllFiltered = () => {
    const filteredKeys = filteredStudents.map(getStudentStableKey);
    const allFilteredSelected =
      filteredKeys.length > 0 && filteredKeys.every((k) => selectedStudentKeys.has(k));
    if (allFilteredSelected) {
      setSelectedStudentKeys(new Set());
    } else {
      setSelectedStudentKeys(new Set(filteredKeys));
    }
  };

  const renderStudentSubjectControl = (student, fullWidth = false) => {
    const sKey = getStudentStableKey(student);
    const alloc = allocations[sKey];
    const assigned = Array.isArray(alloc?.subjects) ? alloc.subjects : [];

    if (isReadOnly) {
      return <span>{assigned.length > 0 ? assigned.join(', ') : 'Not Assigned'}</span>;
    }

    if (isMultipleMode) {
      return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {activeOptionalSubjects.map((opt) => {
            const checked = assigned.includes(opt.subjectName);
            return (
              <label
                key={opt.subjectId}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, cursor: 'pointer' }}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={saving}
                  onChange={(e) => {
                    const next = e.target.checked
                      ? [...assigned, opt.subjectName]
                      : assigned.filter((n) => n !== opt.subjectName);
                    handleSingleStudentAssign(student, next);
                  }}
                />
                {opt.subjectName}
              </label>
            );
          })}
        </div>
      );
    }

    return (
      <select
        className="gosp-select"
        style={fullWidth ? { maxWidth: '100%', width: '100%', minHeight: 38 } : undefined}
        value={assigned[0] || ''}
        disabled={saving}
        aria-label={`Optional subject for ${student.name}`}
        onChange={(e) => {
          const val = e.target.value;
          handleSingleStudentAssign(student, val ? [val] : []);
        }}
      >
        <option value="">Not Assigned</option>
        {activeOptionalSubjects.map((opt) => (
          <option key={opt.subjectId} value={opt.subjectName}>
            {opt.subjectName}
          </option>
        ))}
      </select>
    );
  };

  const allFilteredSelected =
    filteredStudents.length > 0 &&
    filteredStudents.every((s) => selectedStudentKeys.has(getStudentStableKey(s)));

  return (
    <section className="gosp-shell" aria-label="Optional Subject Allocation Overview">
      {/* ── Compact Overview Header ── */}
      <div className="gosp-header">
        <div>
          <span className="gosp-badge">
            Optional Subject Allocation · {className}
          </span>
          <h3 className="gosp-title">Group Optional Subjects</h3>
          <p className="gosp-subtitle">
            Session {sessionId} · {groupName} Group
          </p>
        </div>

        {!isReadOnly && (
          <button
            type="button"
            className="gosp-add-btn"
            onClick={() => setShowAddForm((v) => !v)}
          >
            <span>{showAddForm ? '✕' : '+'}</span>
            <span>{showAddForm ? 'Close' : 'Add Subject'}</span>
          </button>
        )}
      </div>

      {/* ── Add Optional Subject Form (only when toggled) ── */}
      {!isReadOnly && showAddForm && (
        <form
          onSubmit={handleAddOptionalSubject}
          style={{
            padding: 14,
            borderRadius: 12,
            background: '#f8fafc',
            border: '1px solid #cbd5e1',
            marginBottom: 16,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
            gap: 10,
            alignItems: 'end',
          }}
        >
          <div>
            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
              Subject Name *
            </label>
            <input
              type="text"
              placeholder="e.g. Higher Mathematics"
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
              required
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
              Subject Code
            </label>
            <input
              type="text"
              placeholder="e.g. 126"
              value={subCode}
              onChange={(e) => setSubCode(e.target.value)}
              style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
              Full Marks
            </label>
            <input
              type="number"
              min={1}
              value={fullMarks}
              onChange={(e) => setFullMarks(e.target.value)}
              style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
              Pass Marks
            </label>
            <input
              type="number"
              min={0}
              value={passMarks}
              onChange={(e) => setPassMarks(e.target.value)}
              style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
              Credit / Weight
            </label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="number"
                step="0.5"
                min={0.5}
                title="Credit"
                value={credit}
                onChange={(e) => setCredit(e.target.value)}
                style={{ width: '50%', padding: '8px 8px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
              />
              <input
                type="number"
                step="0.5"
                min={0.5}
                title="Weight"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                style={{ width: '50%', padding: '8px 8px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            style={{
              background: '#16a34a',
              color: '#ffffff',
              border: 'none',
              padding: '9px 14px',
              borderRadius: 8,
              fontWeight: 700,
              fontSize: 13,
              cursor: 'pointer',
              height: 36,
            }}
          >
            Save Subject
          </button>
        </form>
      )}

      {/* ── 4-Column Summary Statistics ── */}
      <div className="gosp-kpi-grid">
        <div className="gosp-kpi-card">
          <div className="gosp-kpi-label">Total Students</div>
          <div className="gosp-kpi-value">{stats.totalStudents}</div>
        </div>
        <div className="gosp-kpi-card gosp-kpi-card--subjects">
          <div className="gosp-kpi-label">Subjects</div>
          <div className="gosp-kpi-value" style={{ color: '#312e81' }}>{stats.totalOptionalSubjects}</div>
        </div>
        <div className="gosp-kpi-card gosp-kpi-card--assigned">
          <div className="gosp-kpi-label">Assigned</div>
          <div className="gosp-kpi-value" style={{ color: '#14532d' }}>{stats.assignedCount}</div>
        </div>
        <div className="gosp-kpi-card gosp-kpi-card--unassigned">
          <div className="gosp-kpi-label">Unassigned</div>
          <div className="gosp-kpi-value" style={{ color: stats.unassignedCount > 0 ? '#92400e' : '#0f172a' }}>
            {stats.unassignedCount}
          </div>
        </div>
      </div>

      {/* ── Configured Optional Subjects ── */}
      <div>
        <h4 className="gosp-section-label">Configured Optional Subjects</h4>
        {optionalSubjects.length === 0 ? (
          <div style={{ padding: '12px 14px', borderRadius: 10, background: '#f8fafc', border: '1px dashed #cbd5e1', fontSize: 13, color: '#64748b', marginBottom: 16 }}>
            No optional subjects configured yet for {groupName}. Click &ldquo;+ Add Subject&rdquo; above to add subjects like Higher Mathematics, Biology, or Agriculture.
          </div>
        ) : (
          <div className="gosp-subject-list">
            {optionalSubjects.map((opt) => {
              const count = stats.subjectCounts[opt.subjectName] || 0;
              const isInactive = opt.status === 'Inactive';
              return (
                <div
                  key={opt.subjectId}
                  className={`gosp-subject-card ${isInactive ? 'gosp-subject-card--inactive' : ''}`}
                >
                  <div style={{ minWidth: 0 }}>
                    <div className="gosp-subject-name">{opt.subjectName}</div>
                    <div className="gosp-subject-meta">
                      {opt.subjectCode ? `Code: ${opt.subjectCode} · ` : ''}
                      {count} Student{count !== 1 ? 's' : ''} Assigned
                    </div>
                  </div>
                  <div className="gosp-subject-actions">
                    {!isReadOnly ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleToggleSubjectStatus(opt.subjectId)}
                          className={`gosp-status-pill ${isInactive ? 'gosp-status-pill--inactive' : 'gosp-status-pill--active'}`}
                          title={isInactive ? 'Click to Activate' : 'Click to Deactivate'}
                        >
                          {isInactive ? 'Inactive' : 'Active'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveOptionalSubject(opt.subjectId, opt.subjectName)}
                          disabled={saving || deletingSubjectId === opt.subjectId}
                          aria-label={`Remove ${opt.subjectName}`}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: deletingSubjectId === opt.subjectId ? '#ef4444' : '#94a3b8',
                            cursor: saving || deletingSubjectId === opt.subjectId ? 'wait' : 'pointer',
                            fontWeight: 800,
                            fontSize: 14,
                            padding: '2px 4px',
                          }}
                        >
                          {deletingSubjectId === opt.subjectId ? '…' : '✕'}
                        </button>
                      </>
                    ) : (
                      <span className={`gosp-status-pill ${isInactive ? 'gosp-status-pill--inactive' : 'gosp-status-pill--active'}`}>
                        {isInactive ? 'Inactive' : 'Active'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Main Enrollment Toggle Button ── */}
      {optionalSubjects.length > 0 && students.length > 0 && (
        <button
          type="button"
          className={`gosp-enrollment-toggle ${isEnrollmentOpen ? 'gosp-enrollment-toggle--open' : ''}`}
          aria-expanded={isEnrollmentOpen}
          aria-controls="gosp-enrollment-panel"
          onClick={() => setIsEnrollmentOpen((prev) => !prev)}
        >
          <span>👥</span>
          <span>
            {isEnrollmentOpen && !isMobile
              ? `Hide Student Enrollment · ${stats.assignedCount}/${stats.totalStudents}`
              : `Manage Student Enrollment · ${stats.assignedCount}/${stats.totalStudents}`}
          </span>
          <span style={{ fontSize: 12 }}>{isEnrollmentOpen && !isMobile ? '▲' : '▼'}</span>
        </button>
      )}

      {/* ── DESKTOP: Inline Expandable Enrollment Panel ── */}
      {isEnrollmentOpen && !isMobile && optionalSubjects.length > 0 && students.length > 0 && (
        <div id="gosp-enrollment-panel" className="gosp-desktop-panel">
          <div className="gosp-panel-header">
            <div className="gosp-panel-title-wrap">
              <h4 className="gosp-panel-title">Student Enrollment Management</h4>
              <span className="gosp-expanded-badge">Expanded</span>
            </div>
            <div className="gosp-panel-stats">
              <span>Total: {stats.totalStudents}</span>
              <span style={{ color: '#15803d' }}>Assigned: {stats.assignedCount}</span>
              <span style={{ color: '#b45309' }}>Unassigned: {stats.unassignedCount}</span>
              <button
                type="button"
                onClick={() => setIsEnrollmentOpen(false)}
                style={{
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  borderRadius: 8,
                  padding: '4px 10px',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  color: '#334155',
                }}
              >
                ✕ Collapse
              </button>
            </div>
          </div>

          {/* Search */}
          <input
            type="text"
            className="gosp-search-input"
            placeholder="Search by student name, roll number, or student ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          {/* Filter Chips + Bulk Assign Trigger */}
          <div className="gosp-filter-row">
            <div className="gosp-filter-chips">
              <button
                type="button"
                className={`gosp-chip ${filterSubject === 'all' ? 'gosp-chip--active' : ''}`}
                onClick={() => setFilterSubject('all')}
              >
                All Students ({stats.totalStudents})
              </button>
              <button
                type="button"
                className={`gosp-chip ${filterSubject === 'assigned' ? 'gosp-chip--active' : ''}`}
                onClick={() => setFilterSubject('assigned')}
              >
                Assigned ({stats.assignedCount})
              </button>
              <button
                type="button"
                className={`gosp-chip ${filterSubject === 'unassigned' ? 'gosp-chip--active' : ''}`}
                onClick={() => setFilterSubject('unassigned')}
              >
                Unassigned ({stats.unassignedCount})
              </button>
              {optionalSubjects.map((o) => (
                <button
                  key={o.subjectId}
                  type="button"
                  className={`gosp-chip ${filterSubject === o.subjectName ? 'gosp-chip--active' : ''}`}
                  onClick={() => setFilterSubject(o.subjectName)}
                >
                  {o.subjectName} ({stats.subjectCounts[o.subjectName] || 0})
                </button>
              ))}
            </div>

            {!isReadOnly && (
              <button
                type="button"
                className={`gosp-bulk-trigger ${isBulkOpen || selectedStudentKeys.size > 0 ? 'gosp-bulk-trigger--active' : ''}`}
                onClick={() => setIsBulkOpen((v) => !v)}
              >
                <span>Bulk Assign</span>
                {selectedStudentKeys.size > 0 && (
                  <span style={{ background: '#4f46e5', color: '#fff', borderRadius: 999, padding: '1px 7px', fontSize: 11 }}>
                    {selectedStudentKeys.size}
                  </span>
                )}
                <span style={{ fontSize: 11 }}>{isBulkOpen ? '▲' : '▼'}</span>
              </button>
            )}
          </div>

          {/* Bulk Assignment Toolbar (Hidden until Bulk Assign opened or students selected) */}
          {!isReadOnly && (isBulkOpen || selectedStudentKeys.size > 0) && (
            <div className="gosp-bulk-bar">
              <button
                type="button"
                onClick={selectAllFiltered}
                style={{
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {allFilteredSelected ? 'Clear Selection' : `Select All Filtered (${filteredStudents.length})`}
              </button>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: '#312e81' }}>
                {selectedStudentKeys.size} selected
              </span>
              {selectedStudentKeys.size > 0 && (
                <>
                  <select
                    value={bulkSubject}
                    onChange={(e) => setBulkSubject(e.target.value)}
                    style={{
                      flex: '1 1 180px',
                      padding: '6px 10px',
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                      fontSize: 12.5,
                      fontWeight: 600,
                      background: '#ffffff',
                    }}
                  >
                    <option value="">-- Choose Optional Subject --</option>
                    {activeOptionalSubjects.map((o) => (
                      <option key={o.subjectId} value={o.subjectName}>
                        {o.subjectName}
                      </option>
                    ))}
                    <option value="__CLEAR__">Clear Optional Assignment</option>
                  </select>
                  <button
                    type="button"
                    disabled={saving || !bulkSubject}
                    onClick={handleBulkAssign}
                    style={{
                      padding: '7px 14px',
                      borderRadius: 8,
                      border: 'none',
                      background: bulkSubject ? '#4f46e5' : '#94a3b8',
                      color: '#ffffff',
                      fontSize: 12.5,
                      fontWeight: 700,
                      cursor: bulkSubject ? 'pointer' : 'not-allowed',
                    }}
                  >
                    Apply to Selected
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setIsBulkOpen(false);
                  setSelectedStudentKeys(new Set());
                  setBulkSubject('');
                }}
                style={{
                  marginLeft: 'auto',
                  padding: '6px 10px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  color: '#475569',
                }}
              >
                Cancel
              </button>
            </div>
          )}

          {/* Clean Desktop Student Table */}
          <div className="gosp-table-wrap">
            <table className="gosp-table">
              <thead>
                <tr>
                  {!isReadOnly && <th style={{ width: 38 }}>Sel</th>}
                  <th style={{ width: 64 }}>Roll</th>
                  <th>Student Name</th>
                  <th>Student ID</th>
                  <th>Assigned Optional Subject</th>
                  <th style={{ width: 105 }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={isReadOnly ? 5 : 6} style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>
                      No students match the current search or filter.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student) => {
                    const sKey = getStudentStableKey(student);
                    const alloc = allocations[sKey];
                    const assigned = Array.isArray(alloc?.subjects) ? alloc.subjects : [];
                    const isSelected = selectedStudentKeys.has(sKey);

                    return (
                      <tr key={sKey}>
                        {!isReadOnly && (
                          <td>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              aria-label={`Select ${student.name}`}
                              onChange={() => toggleSelectStudent(sKey)}
                            />
                          </td>
                        )}
                        <td style={{ fontWeight: 700 }}>{student.roll || 'N/A'}</td>
                        <td style={{ fontWeight: 700, color: '#0f172a' }}>{student.name}</td>
                        <td style={{ fontSize: 12, color: '#64748b' }}>{student.id || sKey}</td>
                        <td>{renderStudentSubjectControl(student, false)}</td>
                        <td>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '3px 9px',
                              borderRadius: 999,
                              fontSize: 11,
                              fontWeight: 800,
                              background: assigned.length > 0 ? '#dcfce7' : '#fef3c7',
                              color: assigned.length > 0 ? '#166534' : '#92400e',
                            }}
                          >
                            {assigned.length > 0 ? 'Assigned' : 'Unassigned'}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── MOBILE: Full-Screen Enrollment Experience ── */}
      {isEnrollmentOpen && isMobile && optionalSubjects.length > 0 && students.length > 0 && (
        <div
          id="gosp-enrollment-panel"
          className="gosp-mobile-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Manage Student Enrollment"
        >
          <div className="gosp-mobile-header">
            <div className="gosp-mobile-top-row">
              <button
                type="button"
                className="gosp-mobile-back-btn"
                aria-label="Close Enrollment"
                onClick={() => setIsEnrollmentOpen(false)}
              >
                ←
              </button>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 16, fontWeight: 800, color: '#0f172a' }}>Manage Enrollment</div>
                <div style={{ fontSize: 12, color: '#64748b' }}>
                  {className} · {groupName} Group
                </div>
              </div>
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 800,
                  padding: '4px 10px',
                  borderRadius: 999,
                  background: '#dbeafe',
                  color: '#1d4ed8',
                  flexShrink: 0,
                }}
              >
                {stats.totalStudents} Students
              </span>
            </div>

            <div className="gosp-mobile-stats-row">
              <span style={{ color: '#15803d' }}>Assigned: {stats.assignedCount}</span>
              <span style={{ color: '#b45309' }}>Unassigned: {stats.unassignedCount}</span>
            </div>
          </div>

          <div className="gosp-mobile-controls">
            <input
              type="text"
              className="gosp-search-input"
              placeholder="Search students by name, roll, or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <div className="gosp-mobile-chips-scroll">
              <button
                type="button"
                className={`gosp-chip ${filterSubject === 'all' ? 'gosp-chip--active' : ''}`}
                onClick={() => setFilterSubject('all')}
              >
                All ({stats.totalStudents})
              </button>
              <button
                type="button"
                className={`gosp-chip ${filterSubject === 'assigned' ? 'gosp-chip--active' : ''}`}
                onClick={() => setFilterSubject('assigned')}
              >
                Assigned ({stats.assignedCount})
              </button>
              <button
                type="button"
                className={`gosp-chip ${filterSubject === 'unassigned' ? 'gosp-chip--active' : ''}`}
                onClick={() => setFilterSubject('unassigned')}
              >
                Unassigned ({stats.unassignedCount})
              </button>
              {optionalSubjects.map((o) => (
                <button
                  key={o.subjectId}
                  type="button"
                  className={`gosp-chip ${filterSubject === o.subjectName ? 'gosp-chip--active' : ''}`}
                  onClick={() => setFilterSubject(o.subjectName)}
                >
                  {o.subjectName} ({stats.subjectCounts[o.subjectName] || 0})
                </button>
              ))}
            </div>
          </div>

          <div
            className={`gosp-mobile-list ${selectedStudentKeys.size > 0 ? 'gosp-mobile-list--with-sticky' : ''}`}
          >
            {filteredStudents.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 32, color: '#64748b', fontSize: 13 }}>
                No students match the current search or filter.
              </div>
            ) : (
              filteredStudents.map((student) => {
                const sKey = getStudentStableKey(student);
                const alloc = allocations[sKey];
                const assigned = Array.isArray(alloc?.subjects) ? alloc.subjects : [];
                const isSelected = selectedStudentKeys.has(sKey);

                return (
                  <div
                    key={sKey}
                    className={`gosp-mobile-card ${isSelected ? 'gosp-mobile-card--selected' : ''}`}
                  >
                    <div className="gosp-mobile-card-top">
                      <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer', flex: 1, minWidth: 0 }}>
                        {!isReadOnly && (
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectStudent(sKey)}
                            style={{ marginTop: 3, width: 18, height: 18 }}
                          />
                        )}
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', wordBreak: 'break-word' }}>
                            {student.name}
                          </div>
                          <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                            Roll: {student.roll || 'N/A'} · ID: {student.id || sKey}
                          </div>
                        </div>
                      </label>

                      <span
                        style={{
                          padding: '3px 9px',
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 800,
                          flexShrink: 0,
                          background: assigned.length > 0 ? '#dcfce7' : '#fef3c7',
                          color: assigned.length > 0 ? '#166534' : '#92400e',
                        }}
                      >
                        {assigned.length > 0 ? 'Assigned' : 'Unassigned'}
                      </span>
                    </div>

                    <div>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                        Optional Subject
                      </div>
                      {renderStudentSubjectControl(student, true)}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Mobile Sticky Bulk Action Bar (Shown only when 1+ students selected) */}
          {!isReadOnly && selectedStudentKeys.size > 0 && (
            <div className="gosp-mobile-sticky-bar">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, fontWeight: 700 }}>
                <span>{selectedStudentKeys.size} student{selectedStudentKeys.size > 1 ? 's' : ''} selected</span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStudentKeys(new Set());
                    setBulkSubject('');
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#94a3b8',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Clear Selection
                </button>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <select
                  value={bulkSubject}
                  onChange={(e) => setBulkSubject(e.target.value)}
                  style={{
                    flex: 1,
                    minHeight: 38,
                    padding: '6px 10px',
                    borderRadius: 10,
                    border: '1px solid #334155',
                    background: '#1e293b',
                    color: '#ffffff',
                    fontSize: 13,
                    fontWeight: 600,
                  }}
                >
                  <option value="">-- Choose Optional Subject --</option>
                  {activeOptionalSubjects.map((o) => (
                    <option key={o.subjectId} value={o.subjectName}>
                      {o.subjectName}
                    </option>
                  ))}
                  <option value="__CLEAR__">Clear Assignment</option>
                </select>
                <button
                  type="button"
                  disabled={saving || !bulkSubject}
                  onClick={handleBulkAssign}
                  style={{
                    minHeight: 38,
                    padding: '0 16px',
                    borderRadius: 10,
                    border: 'none',
                    background: bulkSubject ? '#4f46e5' : '#475569',
                    color: '#ffffff',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: bulkSubject ? 'pointer' : 'not-allowed',
                  }}
                >
                  Apply
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
