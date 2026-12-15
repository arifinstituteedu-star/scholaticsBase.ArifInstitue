import React, { useState, useMemo } from 'react';
import {
  DEFAULT_ACADEMIC_SESSION,
  DEFAULT_ALLOCATION_POLICY,
  getClassOptionalSettings,
  updateClassOptionalSettings,
  saveOptionalConfig,
} from '../api/optionalSubjects.js';
import {
  DEFAULT_CALCULATION_PROFILES,
  DEFAULT_GRADE_SCALE,
  validateGradeScale,
} from '../utils/resultCalculationEngine.js';
import { useAlert } from '../hooks/useAlert.js';

/**
 * Class-wise Optional Subject Settings + Calculation Profile & Grade Scale Manager.
 * Isolated by (schoolId, branchKey, classKey, sessionId).
 */
export default function OptionalSubjectSettingsModal({
  isOpen,
  onClose,
  config,
  onConfigUpdated,
  schoolId,
  branchKey,
  branchName,
  classKey,
  className,
}) {
  const { showAlert } = useAlert();
  const [sessionId, setSessionId] = useState(config?.activeSession || DEFAULT_ACADEMIC_SESSION);

  const initialSettings = useMemo(
    () => getClassOptionalSettings(config, { branchKey, classKey, sessionId }),
    [config, branchKey, classKey, sessionId]
  );

  const [enabled, setEnabled] = useState(initialSettings.optionalSubjectEnabled);
  const [policy, setPolicy] = useState(initialSettings.allocationPolicy || DEFAULT_ALLOCATION_POLICY);
  const [profileId, setProfileId] = useState(initialSettings.calculationProfileId || 'optional_bonus');
  const [gradeScaleId, setGradeScaleId] = useState(initialSettings.gradeScaleId || 'default_scale');
  const [activeSubTab, setActiveSubTab] = useState('general'); // 'general' | 'profile' | 'scale'
  const [saving, setSaving] = useState(false);

  // Sync local state if session changes
  const handleSessionChange = (nextSession) => {
    setSessionId(nextSession);
    const nextSettings = getClassOptionalSettings(config, { branchKey, classKey, sessionId: nextSession });
    setEnabled(nextSettings.optionalSubjectEnabled);
    setPolicy(nextSettings.allocationPolicy || DEFAULT_ALLOCATION_POLICY);
    setProfileId(nextSettings.calculationProfileId || 'optional_bonus');
    setGradeScaleId(nextSettings.gradeScaleId || 'default_scale');
  };

  // Profile editor state
  const profilesMap = config?.calculationProfiles || DEFAULT_CALCULATION_PROFILES;
  const activeProfile = profilesMap[profileId] || DEFAULT_CALCULATION_PROFILES.optional_bonus;
  const [profileDraft, setProfileDraft] = useState({ ...activeProfile });

  const handleSelectProfile = (id) => {
    setProfileId(id);
    setProfileDraft({ ...(profilesMap[id] || DEFAULT_CALCULATION_PROFILES[id] || DEFAULT_CALCULATION_PROFILES.optional_bonus) });
  };

  // Grade scale editor state
  const scalesMap = config?.gradeScales || {
    default_scale: { id: 'default_scale', name: 'Standard 5.00 Scale', bands: DEFAULT_GRADE_SCALE },
  };
  const activeScaleObj = scalesMap[gradeScaleId] || Object.values(scalesMap)[0];
  const [scaleBandsDraft, setScaleBandsDraft] = useState(
    (activeScaleObj?.bands || DEFAULT_GRADE_SCALE).map((b) => ({ ...b }))
  );

  if (!isOpen) return null;

  const handleSaveAll = async (e) => {
    e.preventDefault();

    // Validate grade scale if edited
    const scaleCheck = validateGradeScale(scaleBandsDraft);
    if (!scaleCheck.valid) {
      showAlert(scaleCheck.errors[0], 'Invalid Grade Scale', 'warning');
      setActiveSubTab('scale');
      return;
    }

    if (policy.mode === 'multiple' && Number(policy.minOptional) > Number(policy.maxOptional)) {
      showAlert('Minimum optional subjects cannot exceed maximum optional subjects.', 'Validation Error', 'warning');
      setActiveSubTab('general');
      return;
    }

    setSaving(true);
    try {
      // Save updated profile & grade scale into config first
      const updatedConfigBase = {
        ...config,
        activeSession: sessionId,
        sessions: Array.from(new Set([...(config?.sessions || [DEFAULT_ACADEMIC_SESSION]), sessionId])),
        calculationProfiles: {
          ...profilesMap,
          [profileDraft.id]: {
            ...profileDraft,
            version: profileDraft.version || '1.0.0',
            updatedAt: new Date().toISOString(),
          },
        },
        gradeScales: {
          ...scalesMap,
          [gradeScaleId]: {
            ...(activeScaleObj || { id: gradeScaleId, name: 'Custom Scale' }),
            bands: scaleBandsDraft.map((b) => ({
              ...b,
              minPercentage: Number(b.minPercentage),
              maxPercentage: Number(b.maxPercentage),
              gradePoint: Number(b.gradePoint),
            })),
          },
        },
      };

      const nextConfig = await updateClassOptionalSettings(
        updatedConfigBase,
        { branchKey, classKey, sessionId },
        {
          optionalSubjectEnabled: enabled,
          allocationPolicy: {
            mode: policy.mode,
            minOptional: policy.mode === 'single' ? 1 : Number(policy.minOptional) || 0,
            maxOptional: policy.mode === 'single' ? 1 : Math.max(1, Number(policy.maxOptional) || 1),
            allowUnassignedExamCreation: policy.allowUnassignedExamCreation !== false,
          },
          calculationProfileId: profileDraft.id,
          gradeScaleId,
        },
        schoolId
      );

      onConfigUpdated?.(nextConfig);
      showAlert(
        `Optional Subject settings saved for ${className} (Session ${sessionId}).`,
        'Settings Saved',
        'success'
      );
      onClose();
    } catch (err) {
      const codePrefix = err?.code ? `[${err.code}] ` : '';
      showAlert(`${codePrefix}${err?.message || 'Failed to save Optional Subject settings.'}`, 'Sync Error', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="tp-modal-overlay" onClick={onClose} style={{ zIndex: 1200 }}>
      <div
        className="tp-modal"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '94%',
          maxWidth: '720px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: '18px',
          overflow: 'hidden',
          background: '#ffffff',
          boxShadow: '0 24px 48px rgba(15, 23, 42, 0.2)',
        }}
      >
        {/* Header */}
        <div
          className="tp-modal-header"
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid #e2e8f0',
            background: 'linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0f172a' }}>
              ⚙️ Optional Subject Management
            </h3>
            <p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#475569' }}>
              Class: <strong>{className}</strong> • Branch: <strong>{branchName || branchKey}</strong> • Session:{' '}
              <strong>{sessionId}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: '#e2e8f0',
              border: 'none',
              width: 32,
              height: 32,
              borderRadius: '50%',
              cursor: 'pointer',
              fontWeight: 700,
              color: '#334155',
            }}
          >
            ✕
          </button>
        </div>

        {/* Sub-tabs */}
        <div
          style={{
            display: 'flex',
            gap: 8,
            padding: '10px 22px',
            borderBottom: '1px solid #e2e8f0',
            background: '#f8fafc',
            overflowX: 'auto',
          }}
        >
          {[
            { id: 'general', label: '1. Enable & Policy' },
            { id: 'profile', label: '2. Calculation Profile' },
            { id: 'scale', label: '3. Grading Scale' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id)}
              style={{
                padding: '7px 14px',
                borderRadius: 10,
                border: activeSubTab === tab.id ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                background: activeSubTab === tab.id ? '#eff6ff' : '#ffffff',
                color: activeSubTab === tab.id ? '#1d4ed8' : '#475569',
                fontWeight: 700,
                fontSize: 12.5,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <form onSubmit={handleSaveAll} style={{ overflowY: 'auto', padding: '20px 22px', flex: 1 }}>
          {activeSubTab === 'general' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Academic Session Selector */}
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ flex: '1 1 200px' }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
                    Academic Session
                  </label>
                  <select
                    value={sessionId}
                    onChange={(e) => handleSessionChange(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 10,
                      border: '1.5px solid #cbd5e1',
                      fontSize: 13.5,
                      fontWeight: 600,
                    }}
                  >
                    {Array.from(new Set([DEFAULT_ACADEMIC_SESSION, '2025', '2026', '2027', ...(config?.sessions || [])])).map(
                      (yr) => (
                        <option key={yr} value={yr}>
                          Session {yr}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              {/* Main Toggle Card */}
              <div
                style={{
                  padding: '16px 18px',
                  borderRadius: 14,
                  border: enabled ? '1.5px solid #22c55e' : '1.5px solid #cbd5e1',
                  background: enabled ? '#f0fdf4' : '#f8fafc',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 16,
                }}
              >
                <div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a' }}>
                    Enable Optional Subject for {className}
                  </div>
                  <div style={{ fontSize: 12.5, color: '#475569', marginTop: 4 }}>
                    {enabled
                      ? 'Enabled: Group optional subjects, student allocation, exam snapshots, and flexible GPA calculation are active for this class.'
                      : 'Disabled (Default): Existing exam creation, result entry, and legacy GPA calculation remain unchanged.'}
                  </div>
                </div>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', flexShrink: 0 }}>
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) => setEnabled(e.target.checked)}
                    style={{ width: 20, height: 20, accentColor: '#16a34a', cursor: 'pointer' }}
                  />
                  <span style={{ fontWeight: 800, fontSize: 13, color: enabled ? '#15803d' : '#64748b' }}>
                    {enabled ? 'ON' : 'OFF'}
                  </span>
                </label>
              </div>

              {enabled && (
                <div
                  style={{
                    padding: 16,
                    borderRadius: 14,
                    border: '1px solid #e2e8f0',
                    background: '#ffffff',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a' }}>
                    Allocation Policy
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                        Selection Mode
                      </label>
                      <select
                        value={policy.mode}
                        onChange={(e) =>
                          setPolicy((p) => ({
                            ...p,
                            mode: e.target.value,
                            minOptional: e.target.value === 'single' ? 1 : p.minOptional,
                            maxOptional: e.target.value === 'single' ? 1 : Math.max(2, p.maxOptional),
                          }))
                        }
                        style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                      >
                        <option value="single">One Optional Subject per Student</option>
                        <option value="multiple">Multiple Optional Subjects</option>
                      </select>
                    </div>

                    {policy.mode === 'multiple' && (
                      <>
                        <div>
                          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                            Min Optional Subjects
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={10}
                            value={policy.minOptional}
                            onChange={(e) => setPolicy((p) => ({ ...p, minOptional: Number(e.target.value) }))}
                            style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                            Max Optional Subjects
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={10}
                            value={policy.maxOptional}
                            onChange={(e) => setPolicy((p) => ({ ...p, maxOptional: Number(e.target.value) }))}
                            style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                          />
                        </div>
                      </>
                    )}
                  </div>

                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: '#334155', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={policy.allowUnassignedExamCreation !== false}
                      onChange={(e) => setPolicy((p) => ({ ...p, allowUnassignedExamCreation: e.target.checked }))}
                    />
                    Allow exam creation with warning if some students are unassigned
                  </label>
                </div>
              )}
            </div>
          )}

          {activeSubTab === 'profile' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
                  Select Calculation Profile
                </label>
                <select
                  value={profileId}
                  onChange={(e) => handleSelectProfile(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 10, border: '1.5px solid #cbd5e1', fontSize: 13.5, fontWeight: 600 }}
                >
                  {Object.values(profilesMap).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.calculationType})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, padding: 14, borderRadius: 12, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                    GPA Cap (Max GPA)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={1}
                    max={10}
                    value={profileDraft.gpaCap ?? 5.0}
                    onChange={(e) => setProfileDraft((d) => ({ ...d, gpaCap: Number(e.target.value) }))}
                    style={{ width: '100%', padding: '7px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                    Decimal Precision
                  </label>
                  <select
                    value={profileDraft.decimalPrecision ?? 2}
                    onChange={(e) => setProfileDraft((d) => ({ ...d, decimalPrecision: Number(e.target.value) }))}
                    style={{ width: '100%', padding: '7px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                  >
                    <option value={2}>2 Decimals (e.g. 4.85)</option>
                    <option value={3}>3 Decimals</option>
                    <option value={1}>1 Decimal</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                    Rounding Method
                  </label>
                  <select
                    value={profileDraft.roundingMethod || 'round'}
                    onChange={(e) => setProfileDraft((d) => ({ ...d, roundingMethod: e.target.value }))}
                    style={{ width: '100%', padding: '7px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                  >
                    <option value="round">Standard Round</option>
                    <option value="floor">Floor (Truncate)</option>
                    <option value="ceil">Ceil</option>
                  </select>
                </div>

                {profileDraft.calculationType === 'optional_bonus' && (
                  <>
                    <div>
                      <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                        Bonus Threshold (GP)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        max={5}
                        value={profileDraft.bonusThreshold ?? 2.0}
                        onChange={(e) => setProfileDraft((d) => ({ ...d, bonusThreshold: Number(e.target.value) }))}
                        style={{ width: '100%', padding: '7px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                        Bonus Multiplier
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min={0}
                        max={5}
                        value={profileDraft.bonusMultiplier ?? 1.0}
                        onChange={(e) => setProfileDraft((d) => ({ ...d, bonusMultiplier: Number(e.target.value) }))}
                        style={{ width: '100%', padding: '7px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                        Multiple Optional Method
                      </label>
                      <select
                        value={profileDraft.multipleOptionalMethod || 'highest'}
                        onChange={(e) => setProfileDraft((d) => ({ ...d, multipleOptionalMethod: e.target.value }))}
                        style={{ width: '100%', padding: '7px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                      >
                        <option value="highest">Highest Optional Bonus</option>
                        <option value="sum">Sum of Bonuses</option>
                        <option value="average">Average Bonus</option>
                        <option value="weighted">Weighted Bonus</option>
                      </select>
                    </div>
                  </>
                )}

                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                    Optional Fail Policy
                  </label>
                  <select
                    value={profileDraft.optionalFailPolicy || 'zero_bonus'}
                    onChange={(e) => setProfileDraft((d) => ({ ...d, optionalFailPolicy: e.target.value }))}
                    style={{ width: '100%', padding: '7px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                  >
                    <option value="zero_bonus">Zero Bonus (No Overall Fail)</option>
                    <option value="fail_overall">Fail Overall Result</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                    Absent Policy
                  </label>
                  <select
                    value={profileDraft.absentPolicy || 'fail'}
                    onChange={(e) => setProfileDraft((d) => ({ ...d, absentPolicy: e.target.value }))}
                    style={{ width: '100%', padding: '7px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                  >
                    <option value="fail">Treat Absent as Fail (0 GP)</option>
                    <option value="exclude">Exclude from GPA</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {activeSubTab === 'scale' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                  Grading Scale Bands ({activeScaleObj?.name || 'Standard'})
                </span>
                <button
                  type="button"
                  onClick={() => setScaleBandsDraft(DEFAULT_GRADE_SCALE.map((b) => ({ ...b })))}
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    padding: '5px 10px',
                    borderRadius: 8,
                    border: '1px solid #cbd5e1',
                    background: '#f8fafc',
                    cursor: 'pointer',
                  }}
                >
                  ↺ Reset to Default
                </button>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                  <thead>
                    <tr style={{ background: '#f1f5f9', textAlign: 'left' }}>
                      <th style={{ padding: '8px' }}>Grade</th>
                      <th style={{ padding: '8px' }}>Min %</th>
                      <th style={{ padding: '8px' }}>Max %</th>
                      <th style={{ padding: '8px' }}>Grade Point</th>
                      <th style={{ padding: '8px' }}>Pass?</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scaleBandsDraft.map((band, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={{ padding: '6px 8px' }}>
                          <input
                            type="text"
                            value={band.label}
                            onChange={(e) => {
                              const v = e.target.value;
                              setScaleBandsDraft((prev) => prev.map((b, i) => (i === idx ? { ...b, label: v } : b)));
                            }}
                            style={{ width: 60, padding: '4px 6px', borderRadius: 6, border: '1px solid #cbd5e1', fontWeight: 700 }}
                          />
                        </td>
                        <td style={{ padding: '6px 8px' }}>
                          <input
                            type="number"
                            value={band.minPercentage}
                            onChange={(e) => {
                              const v = e.target.value;
                              setScaleBandsDraft((prev) => prev.map((b, i) => (i === idx ? { ...b, minPercentage: v } : b)));
                            }}
                            style={{ width: 64, padding: '4px 6px', borderRadius: 6, border: '1px solid #cbd5e1' }}
                          />
                        </td>
                        <td style={{ padding: '6px 8px' }}>
                          <input
                            type="number"
                            value={band.maxPercentage}
                            onChange={(e) => {
                              const v = e.target.value;
                              setScaleBandsDraft((prev) => prev.map((b, i) => (i === idx ? { ...b, maxPercentage: v } : b)));
                            }}
                            style={{ width: 64, padding: '4px 6px', borderRadius: 6, border: '1px solid #cbd5e1' }}
                          />
                        </td>
                        <td style={{ padding: '6px 8px' }}>
                          <input
                            type="number"
                            step="0.1"
                            value={band.gradePoint}
                            onChange={(e) => {
                              const v = e.target.value;
                              setScaleBandsDraft((prev) => prev.map((b, i) => (i === idx ? { ...b, gradePoint: v } : b)));
                            }}
                            style={{ width: 64, padding: '4px 6px', borderRadius: 6, border: '1px solid #cbd5e1' }}
                          />
                        </td>
                        <td style={{ padding: '6px 8px' }}>
                          <input
                            type="checkbox"
                            checked={band.isPass !== false}
                            onChange={(e) => {
                              const v = e.target.checked;
                              setScaleBandsDraft((prev) => prev.map((b, i) => (i === idx ? { ...b, isPass: v } : b)));
                            }}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Footer */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22, paddingTop: 14, borderTop: '1px solid #e2e8f0' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '9px 18px',
                borderRadius: 10,
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                fontWeight: 700,
                cursor: 'pointer',
                color: '#475569',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{
                padding: '9px 20px',
                borderRadius: 10,
                border: 'none',
                background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                color: '#ffffff',
                fontWeight: 700,
                cursor: saving ? 'wait' : 'pointer',
              }}
            >
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
