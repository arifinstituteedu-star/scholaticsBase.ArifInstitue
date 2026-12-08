// ─────────────────────────────────────────────────────────────
// SuperAdminSwitcher.jsx — Floating Role & View Mode Switcher
// ─────────────────────────────────────────────────────────────
// Allows Admin and Super Admin users to seamlessly switch between:
//   1. Admin Panel (🛡️)
//   2. Teacher Panel (👨‍🏫)
//   3. Student Panel (🎓)
//   4. Principal Panel (🏛️)
//   5. User Account Impersonation (visit any specific student/teacher account)
// ─────────────────────────────────────────────────────────────

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useViewMode, VIEW_MODES } from '../context/ViewModeContext.jsx';
import { getAllStudents, getAllTeachers, readStorage, LOCAL_STORAGE_KEYS } from '../utils/schoolData.js';
import '../super-admin.css';

const ACCENT_COLORS = ['#8b5cf6', '#2563eb', '#06b6d4', '#10b981', '#f59e0b', '#ec4899'];
const BUBBLE_SIZE = 52;
const EDGE_MARGIN = 12;
const POS_STORAGE_KEY = 'sa_switcher_bubble_pos_v1';

function clampBubblePos(x, y) {
  if (typeof window === 'undefined') return { x: 12, y: 120 };
  const maxX = Math.max(EDGE_MARGIN, window.innerWidth - BUBBLE_SIZE - EDGE_MARGIN);
  const maxY = Math.max(EDGE_MARGIN, window.innerHeight - BUBBLE_SIZE - EDGE_MARGIN);
  return {
    x: Math.min(Math.max(EDGE_MARGIN, x), maxX),
    y: Math.min(Math.max(EDGE_MARGIN, y), maxY),
  };
}

function getInitialBubblePos() {
  if (typeof window === 'undefined') return { x: 16, y: 120 };
  try {
    const raw = window.localStorage.getItem(POS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
        return clampBubblePos(parsed.x, parsed.y);
      }
    }
  } catch {}
  return clampBubblePos(
    window.innerWidth - BUBBLE_SIZE - EDGE_MARGIN,
    window.innerHeight - BUBBLE_SIZE - 88
  );
}

function getInitials(name) {
  if (!name) return 'U';
  const parts = String(name).trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return parts[0].substring(0, 2).toUpperCase();
}

export default function SuperAdminSwitcher() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    viewMode,
    setViewMode,
    impersonate,
    stopImpersonating,
    isImpersonating,
    impersonatedUser,
    canSwitch,
    isSuperAdmin,
  } = useViewMode();

  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [pos, setPos] = useState(getInitialBubblePos);
  const [isDragging, setIsDragging] = useState(false);
  const dropdownRef = useRef(null);
  const dragRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  // Keep bubble clamped inside viewport on resize / rotation
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResize = () => {
      setPos((prev) => clampBubblePos(prev.x, prev.y));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Close dropdown on outside click / touch
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside, { passive: true });
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isOpen]);

  const handleDragStart = useCallback((e) => {
    if (e.button !== undefined && e.button !== 0) return;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
    setIsDragging(true);
  }, [pos.x, pos.y]);

  useEffect(() => {
    if (!isDragging) return;

    const handlePointerMove = (e) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
        dragRef.current.moved = true;
      }
      if (dragRef.current.moved) {
        setPos(clampBubblePos(dragRef.current.origX + dx, dragRef.current.origY + dy));
      }
    };

    const handlePointerEnd = () => {
      if (!dragRef.current.active) return;
      const didMove = dragRef.current.moved;
      dragRef.current.active = false;
      setIsDragging(false);

      if (didMove) {
        // Snap bubble smoothly to nearest left or right screen edge (Messenger chat-head style)
        setPos((prev) => {
          const midX = typeof window !== 'undefined' ? window.innerWidth / 2 : 200;
          const maxX = typeof window !== 'undefined' ? Math.max(EDGE_MARGIN, window.innerWidth - BUBBLE_SIZE - EDGE_MARGIN) : prev.x;
          const snappedX = prev.x + BUBBLE_SIZE / 2 < midX ? EDGE_MARGIN : maxX;
          const snapped = clampBubblePos(snappedX, prev.y);
          try {
            window.localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(snapped));
          } catch {}
          return snapped;
        });
      } else {
        setIsOpen((prev) => !prev);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerEnd);
    window.addEventListener('pointercancel', handlePointerEnd);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerEnd);
      window.removeEventListener('pointercancel', handlePointerEnd);
    };
  }, [isDragging]);

  // Don't render floating window if user is not logged in or cannot switch view modes
  const currentUser = user || (() => {
    if (typeof window === 'undefined') return null;
    try {
      return JSON.parse(window.localStorage.getItem('schoolAppCurrentUser') || 'null');
    } catch {
      return null;
    }
  })();
  const isAuthorized = canSwitch || isSuperAdmin || (currentUser && (currentUser.role === 'admin' || currentUser.isSuperAdmin || currentUser._realUser?.role === 'admin'));

  // Active mode details
  const activeModeObj = VIEW_MODES.find((m) => m.key === viewMode) || VIEW_MODES[0];

  // Aggregate users for impersonation search (students, teachers, principals)
  const allAccounts = useMemo(() => {
    if (!isOpen) return [];
    try {
      const studentList = getAllStudents() || [];
      const teacherList = getAllTeachers() || [];
      const localUsersRaw = readStorage(LOCAL_STORAGE_KEYS.USERS, {}) || {};
      const localUserList = Array.isArray(localUsersRaw) ? localUsersRaw : Object.values(localUsersRaw);

      const combinedMap = new Map();

      // Add local user accounts (excluding admin/superadmin)
      localUserList.forEach((u) => {
        if (!u) return;
        const uid = String(u.userId || u.id || '').trim().toLowerCase();
        if (uid === '@@siam##' || uid === 'admin' || u.isSuperAdmin) return;
        combinedMap.set(uid || u.name, {
          userId: u.userId || u.id,
          name: u.name || 'User',
          role: u.role || 'student',
          classNum: u.classNum || u.className || '',
          roll: u.roll || '',
          subject: u.subject || u.designation || '',
        });
      });

      // Add students
      studentList.forEach((s) => {
        if (!s) return;
        const uid = String(s.id || s.userId || '').trim().toLowerCase();
        if (!uid) return;
        const existing = combinedMap.get(uid) || {};
        combinedMap.set(uid, {
          ...existing,
          userId: s.id || s.userId,
          name: s.name || existing.name || 'Student',
          role: 'student',
          classNum: s.classNum || s.className || existing.classNum || '',
          roll: s.roll || existing.roll || '',
        });
      });

      // Add teachers
      teacherList.forEach((t) => {
        if (!t) return;
        const uid = String(t.id || t.userId || t.email || '').trim().toLowerCase();
        if (!uid) return;
        const existing = combinedMap.get(uid) || {};
        combinedMap.set(uid, {
          ...existing,
          userId: t.id || t.userId,
          name: t.name || existing.name || 'Teacher',
          role: 'teacher',
          subject: t.subject || existing.subject || '',
        });
      });

      return Array.from(combinedMap.values());
    } catch {
      return [];
    }
  }, [isOpen]);

  // Filter accounts based on search query
  const filteredAccounts = useMemo(() => {
    if (!searchQuery.trim()) return allAccounts.slice(0, 10);
    const q = searchQuery.toLowerCase().trim();
    return allAccounts
      .filter((u) =>
        String(u.name || '').toLowerCase().includes(q) ||
        String(u.userId || '').toLowerCase().includes(q) ||
        String(u.role || '').toLowerCase().includes(q) ||
        String(u.classNum || '').toLowerCase().includes(q)
      )
      .slice(0, 15);
  }, [allAccounts, searchQuery]);

  if (!currentUser || !isAuthorized) {
    return null;
  }

  const handlePanelSwitch = (modeKey) => {
    setViewMode(modeKey);
    setIsOpen(false);
    navigate(`/${modeKey}`);
  };

  const handleImpersonateUser = (userProfile) => {
    impersonate(userProfile);
    setIsOpen(false);
    const targetRole = String(userProfile.role || 'student').toLowerCase();
    navigate(`/${targetRole}`);
  };

  const handleStopImpersonating = () => {
    stopImpersonating();
    setViewMode('admin');
    setIsOpen(false);
    navigate('/admin');
  };

  const openLeft = typeof window !== 'undefined' ? pos.x + BUBBLE_SIZE / 2 >= window.innerWidth / 2 : true;
  const openUp = typeof window !== 'undefined' ? pos.y + BUBBLE_SIZE / 2 >= window.innerHeight / 2 : false;

  const availHeight = typeof window !== 'undefined'
    ? (openUp ? pos.y - 22 : window.innerHeight - pos.y - BUBBLE_SIZE - 22)
    : 460;

  const dropdownPositionStyle = {
    left: openLeft ? 'auto' : 0,
    right: openLeft ? 0 : 'auto',
    top: openUp ? 'auto' : 'calc(100% + 10px)',
    bottom: openUp ? 'calc(100% + 10px)' : 'auto',
    maxHeight: `${Math.min(480, Math.max(200, availHeight))}px`,
    transformOrigin: `${openLeft ? 'right' : 'left'} ${openUp ? 'bottom' : 'top'}`,
  };

  return (
    <div
      className={`sa-switcher${isDragging ? ' sa-dragging' : ''}`}
      ref={dropdownRef}
      style={{
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        right: 'auto',
        bottom: 'auto',
      }}
    >
      {/* Impersonation Banner if active */}
      {isImpersonating && (
        <div className="sa-impersonating-banner" style={{ display: 'none' }}>
          <span>👀 Impersonating: <strong>{impersonatedUser?.name}</strong> ({impersonatedUser?.role})</span>
          <button type="button" onClick={handleStopImpersonating} className="sa-banner-btn">
            Exit
          </button>
        </div>
      )}

      {/* Messenger-style Circular Floating Chat-Head Bubble */}
      <button
        type="button"
        className={`sa-toggle-btn sa-chathead-btn${isOpen ? ' sa-open' : ''}`}
        onPointerDown={handleDragStart}
        title={`${isImpersonating ? impersonatedUser?.name : activeModeObj.label} (Drag to move, tap to switch)`}
        aria-label="Open Floating Role Switcher"
      >
        <span className="sa-toggle-icon">{isImpersonating ? '🕵️' : activeModeObj.icon}</span>
        <span
          className="sa-indicator-dot sa-chathead-dot"
          style={{ backgroundColor: activeModeObj.color, color: activeModeObj.color }}
        />
      </button>

      {/* Floating Dropdown Window (smartly opens up/down/left/right inside viewport) */}
      <div
        className={`sa-dropdown ${isOpen ? 'sa-visible' : ''}`}
        style={dropdownPositionStyle}
      >
        <div
          className="sa-dropdown-header"
          onPointerDown={(e) => {
            if (e.target.closest('button, input')) return;
            handleDragStart(e);
          }}
          style={{ cursor: 'grab', touchAction: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
        >
          <div>
            <p className="sa-dropdown-title">⚡ {isImpersonating ? impersonatedUser?.name : activeModeObj.label}</p>
            <p className="sa-dropdown-subtitle">Drag bubble to move • Tap to switch panel</p>
          </div>
          <button
            type="button"
            className="sa-dropdown-close"
            onClick={() => setIsOpen(false)}
            aria-label="Close switcher"
          >
            ✕
          </button>
        </div>

        {/* Panel Switcher Buttons */}
        <div className="sa-panel-list">
          {VIEW_MODES.map((mode) => {
            const isActive = !isImpersonating && viewMode === mode.key;
            return (
              <button
                key={mode.key}
                type="button"
                className={`sa-panel-btn ${isActive ? 'sa-active' : ''}`}
                onClick={() => handlePanelSwitch(mode.key)}
              >
                <span className="sa-panel-icon">{mode.icon}</span>
                <span className="sa-panel-label">{mode.label}</span>
              </button>
            );
          })}
        </div>

        <div className="sa-divider" />

        {/* Impersonation & User Visit Section */}
        <div className="sa-impersonate-section">
          <p className="sa-impersonate-title">Visit Specific User Account</p>
          <input
            type="text"
            className="sa-impersonate-search"
            placeholder="Search student, teacher, principal..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          <div className="sa-user-list">
            {isImpersonating && (
              <button
                type="button"
                className="sa-user-item"
                onClick={handleStopImpersonating}
                style={{ backgroundColor: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', fontWeight: 600 }}
              >
                <span className="sa-user-avatar" style={{ backgroundColor: '#ef4444' }}>✕</span>
                <span className="sa-user-info">
                  <span className="sa-user-name">Stop Impersonating</span>
                  <span className="sa-user-role" style={{ color: '#fca5a5' }}>Return to Admin Panel</span>
                </span>
              </button>
            )}

            {filteredAccounts.length > 0 ? (
              filteredAccounts.map((acc, idx) => {
                const color = ACCENT_COLORS[idx % ACCENT_COLORS.length];
                const isCurrent = impersonatedUser?.userId === acc.userId;
                return (
                  <button
                    key={acc.userId || idx}
                    type="button"
                    className={`sa-user-item ${isCurrent ? 'sa-active' : ''}`}
                    onClick={() => handleImpersonateUser(acc)}
                  >
                    <span className="sa-user-avatar" style={{ backgroundColor: color }}>
                      {getInitials(acc.name)}
                    </span>
                    <span className="sa-user-info">
                      <span className="sa-user-name">{acc.name}</span>
                      <span className="sa-user-role">
                        {acc.role.toUpperCase()} {acc.classNum ? `• Class ${acc.classNum}` : ''} {acc.subject ? `• ${acc.subject}` : ''}
                      </span>
                    </span>
                  </button>
                );
              })
            ) : (
              <div style={{ padding: '10px 8px', fontSize: 11.5, color: '#94a3b8', textAlign: 'center' }}>
                No matching accounts found.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
