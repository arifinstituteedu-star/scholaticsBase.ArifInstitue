import React, { useState, useEffect } from 'react';
import {
  getNotices,
  canUserAccessNotice,
  subscribeToNoticeUpdates,
  getReadNoticeIds,
  markAllNoticesAsRead,
} from '../utils/noticeStorage.js';

export default function NotificationBell({ userRole = 'student', userId = 'guest', activeSchoolId = 'PROGGA_DEFAULT', onSelectNotice }) {
  const [notices, setNotices] = useState([]);
  const [readIds, setReadIds] = useState([]);

  const loadData = () => {
    const all = getNotices(activeSchoolId);
    const safeAll = Array.isArray(all) ? all : [];
    const accessible = safeAll.filter(n => canUserAccessNotice(n, userRole));
    setNotices(accessible);
    const safeReadIds = getReadNoticeIds(userId);
    setReadIds(Array.isArray(safeReadIds) ? safeReadIds : []);
  };

  useEffect(() => {
    loadData();
    const unsub = subscribeToNoticeUpdates(loadData, activeSchoolId);
    return () => unsub();
  }, [userRole, userId, activeSchoolId]);

  const safeNotices = Array.isArray(notices) ? notices : [];
  const safeReadIds = Array.isArray(readIds) ? readIds : [];
  const unreadNotices = safeNotices.filter(n => !safeReadIds.includes(n?.id));
  const unreadCount = unreadNotices.length;

  const handleOpenNoticePage = () => {
    const targetNotice = unreadNotices[0] || safeNotices[0] || null;
    const ids = safeNotices.map(n => n?.id).filter(Boolean);
    if (ids.length > 0) {
      markAllNoticesAsRead(ids, userId);
      setReadIds(getReadNoticeIds(userId));
    }
    if (typeof onSelectNotice === 'function') {
      onSelectNotice(targetNotice?.id || null);
    }
  };

  return (
    <div className="tp-bell-wrap" style={{ position: 'relative' }}>
      <button
        type="button"
        className="tp-icon-btn"
        aria-label="Open Notifications"
        title="Open Notice Board"
        onClick={handleOpenNoticePage}
        style={{ position: 'relative', cursor: 'pointer' }}
      >
        <svg width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="tp-bell-badge">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>
    </div>
  );
}
