/**
 * RealtimeSyncContext
 *
 * Root-level context that owns all critical Firestore onSnapshot listeners.
 * It subscribes to:
 *   1. The current logged-in user's account document  → `users/{userId}`
 *   2. The school profile document                    → `schoolData/schoolProfile`
 *   3. The entire users collection (admin-only)       → `users/*`
 *
 * Exposes:
 *   { liveUserAccount, liveSchoolProfile, syncStatus, liveUsersVersion,
 *     notifyUserChanged, notifyIsAdmin }
 *
 * Lifecycle:
 *   - Listeners start the moment a userId is available.
 *   - Listeners stop and reset when the user logs out (userId becomes null).
 *   - This context is placed ABOVE AuthProvider so it can be consumed by any
 *     child context without circular dependencies.  AuthProvider passes the
 *     current userId down via a prop-like pattern using a stable setter.
 *
 * Why here?
 *   Centralising all listeners in one place makes it easy to audit what the
 *   app is actively subscribing to, control Firestore billing (read counts),
 *   and clean up deterministically on sign-out.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { COLLECTIONS, SCHOOL_PROFILE_DOC_ID, subscribeToSchoolProfile, subscribeToDoc, subscribeToCollection, ensureFirebaseAuth } from '../api/dataSchema.js';


// ─── Context ──────────────────────────────────────────────────────────────────

const RealtimeSyncContext = createContext(null);

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Safely extract plain data from a Firestore DocumentSnapshot. */
const snapToData = (snap) =>
  snap.exists() ? { id: snap.id, ...snap.data() } : null;

/**
 * Status strings surfaced via `syncStatus` so the UI can optionally
 * display a real-time indicator (e.g. "Live", "Offline", "Reconnecting").
 */
export const SYNC_STATUS = {
  IDLE: 'idle',           // No user — listeners are off
  CONNECTING: 'connecting', // Listeners registered, awaiting first snapshot
  LIVE: 'live',           // Receiving fresh snapshots from Firestore server
  CACHED: 'cached',       // Network offline — data from Firestore local cache
  ERROR: 'error',         // Unrecoverable listener error (e.g. permission denied)
};

// ─── localStorage key (global, unscoped — same as AuthContext) ────────────────
const LOCAL_USERS_KEY = 'schoolAppLocalUsers';

const mergeUsersIntoLocalStorage = (docs) => {
  try {
    const raw = window.localStorage.getItem(LOCAL_USERS_KEY);
    const existing = raw ? JSON.parse(raw) : {};
    let changed = false;

    // Create a set of lowercased user IDs present in Firestore
    const remoteUserIds = new Set(
      docs
        .map((d) => String(d?.userId || d?.id || '').trim().toLowerCase())
        .filter(Boolean)
    );

    // 1. Purge user accounts from localStorage that have been deleted in Firestore
    Object.keys(existing).forEach((key) => {
      const lowerKey = key.toLowerCase();
      // Protect SuperAdmin bootstrap account
      if (lowerKey === '@@siam##') return;

      if (!remoteUserIds.has(lowerKey)) {
        delete existing[key];
        changed = true;
      }
    });

    // 2. Add or update user accounts present in Firestore
    docs.forEach((data) => {
      if (!data?.userId) return;
      const key = data.userId;
      if (key === '@@Siam##') return;
      const prev = existing[key];
      const merged = { ...prev, ...data };
      if (!prev || JSON.stringify(prev) !== JSON.stringify(merged)) {
        existing[key] = merged;
        changed = true;
      }
    });

    if (changed) {
      window.localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(existing));
      // Notify same-tab listeners (e.g. AdminDashboard, PrincipalDashboard) of the update
      window.dispatchEvent(new CustomEvent('schoolUsersUpdate'));
    }
  } catch {
    // ignore storage errors
  }
};

// ─── Provider ─────────────────────────────────────────────────────────────────

export function RealtimeSyncProvider({ children }) {
  // The active userId is set externally by AuthProvider after login.
  // We keep it in a ref AND state: ref for immediate access in closures,
  // state to trigger listener restarts when it changes.
  const [activeUserId, setActiveUserId] = useState(null);

  // Whether the currently logged-in user is an admin or super-admin.
  // Only admins need the users-collection listener.
  const [isAdmin, setIsAdmin] = useState(false);

  // Device storage cache helpers
  const getCachedProfile = () => {
    try {
      const raw = window.localStorage.getItem('scholastic_cached_school_profile');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  const setCachedProfile = (data) => {
    try {
      if (data) window.localStorage.setItem('scholastic_cached_school_profile', JSON.stringify(data));
    } catch {}
  };

  const getCachedUserAccount = (userId) => {
    if (!userId) return null;
    try {
      const raw = window.localStorage.getItem(`scholastic_cached_user_${userId}`);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  const setCachedUserAccount = (userId, data) => {
    if (!userId) return;
    try {
      if (data) window.localStorage.setItem(`scholastic_cached_user_${userId}`, JSON.stringify(data));
    } catch {}
  };

  const [liveUserAccount, setLiveUserAccount] = useState(null);
  const [liveSchoolProfile, setLiveSchoolProfile] = useState(null);

  const [userSyncStatus, setUserSyncStatus] = useState(SYNC_STATUS.IDLE);
  const [profileSyncStatus, setProfileSyncStatus] = useState(SYNC_STATUS.IDLE);

  // Version counter bumped whenever the users collection changes
  const [liveUsersVersion, setLiveUsersVersion] = useState(0);
  const [syncError, setSyncError] = useState(null);
  const [syncErrorDismissed, setSyncErrorDismissed] = useState(false);

  useEffect(() => {
    const handleDbError = (event) => {
      const detail = event?.detail;
      if (detail && (detail.isPermissionError || detail.isQuotaError || detail.category === 'unavailable')) {
        setSyncError(detail);
        setSyncErrorDismissed(false);
      }
    };
    const handleDbHealthy = () => {
      setSyncError(null);
    };
    window.addEventListener('scholastic_db_error', handleDbError);
    window.addEventListener('scholastic_db_healthy', handleDbHealthy);
    return () => {
      window.removeEventListener('scholastic_db_error', handleDbError);
      window.removeEventListener('scholastic_db_healthy', handleDbHealthy);
    };
  }, []);

  // Called by AuthProvider after login/logout to change active userId.
  const notifyUserChanged = useCallback((userId) => {
    const cleanId = userId ? String(userId).trim() : null;
    setActiveUserId(cleanId);
    if (!cleanId) {
      setLiveUserAccount(null);
      setUserSyncStatus(SYNC_STATUS.IDLE);
    }
  }, []);

  // Called by AuthProvider after login/logout to enable/disable the
  // users-collection listener. Only admin-role sessions need it.
  const notifyIsAdmin = useCallback((adminFlag) => {
    setIsAdmin(!!adminFlag);
  }, []);

  // ── Listener 1: User Account Document ──────────────────────────────────────
  useEffect(() => {
    if (!activeUserId) {
      setLiveUserAccount(null);
      setUserSyncStatus(SYNC_STATUS.IDLE);
      return;
    }

    // Skip only the built-in bootstrap account that never has a server document
    const normalised = String(activeUserId).trim().toLowerCase();
    const isLocalOnly =
      normalised === '@@siam##' ||
      normalised === 'demo';

    if (isLocalOnly) {
      setLiveUserAccount(null);
      setUserSyncStatus(SYNC_STATUS.IDLE);
      return;
    }

    // Hydrate instantly from device cache
    const initialCachedUser = getCachedUserAccount(activeUserId);
    if (initialCachedUser) {
      setLiveUserAccount(initialCachedUser);
    }

    setUserSyncStatus(SYNC_STATUS.CONNECTING);

    const unsubscribe = subscribeToDoc(
      COLLECTIONS.users,
      String(activeUserId).trim(),
      (data) => {
        if (!data) {
          setLiveUserAccount({ _deleted: true, userId: activeUserId });
          setUserSyncStatus(SYNC_STATUS.LIVE);
          return;
        }
        setLiveUserAccount(data);
        setCachedUserAccount(activeUserId, data);
        setUserSyncStatus(SYNC_STATUS.LIVE);
      },
      (err) => {
        console.warn('[RealtimeSyncContext] User account listener note:', err?.message || err);
        setUserSyncStatus(SYNC_STATUS.ERROR);
      },
      10000
    );

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [activeUserId]);

  // ── Listener 2: School Profile Document ────────────────────────────────────
  useEffect(() => {
    // Hydrate instantly from device cache
    const cachedProf = getCachedProfile();
    if (cachedProf) {
      setLiveSchoolProfile(cachedProf);
    }

    setProfileSyncStatus(SYNC_STATUS.CONNECTING);

    ensureFirebaseAuth().catch(() => {});

    const activeSchoolId = cachedProf?.schoolId || cachedProf?.schoolCode || cachedProf?.eiinNumber || 'PROGGA_DEFAULT';

    const unsubscribe = subscribeToSchoolProfile(
      (data) => {
        if (!data) return;
        setLiveSchoolProfile((prev) => {
          const merged = { ...prev, ...data };
          setCachedProfile(merged);
          return merged;
        });
        setProfileSyncStatus(SYNC_STATUS.LIVE);
      },
      (err) => {
        console.error('[RealtimeSyncContext] School profile listener error:', err);
        setProfileSyncStatus(SYNC_STATUS.ERROR);
      },
      activeSchoolId
    );

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  // ── Listener 3: Users Collection (admin-only) ───────────────────────────────
  const usersListenerActive = useRef(false);
  useEffect(() => {
    if (!isAdmin || !activeUserId) {
      usersListenerActive.current = false;
      return;
    }

    usersListenerActive.current = true;

    const unsubscribe = subscribeToCollection(
      COLLECTIONS.users,
      (freshDocs) => {
        if (Array.isArray(freshDocs)) {
          mergeUsersIntoLocalStorage(freshDocs);
          setLiveUsersVersion((v) => v + 1);
        }
      },
      (err) => {
        console.warn('[RealtimeSyncContext] Users collection listener note:', err?.message || err);
      },
      15000
    );

    return () => {
      usersListenerActive.current = false;
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [isAdmin, activeUserId]);

  // ── Derived sync status ─────────────────────────────────────────────────────
  const syncStatus = useMemo(() => {
    if (userSyncStatus === SYNC_STATUS.ERROR || profileSyncStatus === SYNC_STATUS.ERROR)
      return SYNC_STATUS.ERROR;
    if (userSyncStatus === SYNC_STATUS.LIVE || profileSyncStatus === SYNC_STATUS.LIVE)
      return SYNC_STATUS.LIVE;
    if (userSyncStatus === SYNC_STATUS.CACHED || profileSyncStatus === SYNC_STATUS.CACHED)
      return SYNC_STATUS.CACHED;
    if (userSyncStatus === SYNC_STATUS.CONNECTING || profileSyncStatus === SYNC_STATUS.CONNECTING)
      return SYNC_STATUS.CONNECTING;
    return SYNC_STATUS.IDLE;
  }, [userSyncStatus, profileSyncStatus]);

  const value = useMemo(
    () => ({
      /** Live Firestore data for the current user's account document, or null */
      liveUserAccount,
      /** Live Firestore data for the school profile document, or null */
      liveSchoolProfile,
      /** Overall real-time sync status string (see SYNC_STATUS enum) */
      syncStatus,
      /** Active Firebase permission/connection error detail, or null */
      syncError,
      /**
       * Increments each time the Firestore users collection changes.
       * AdminDashboard watches this to know when to reload the accounts list.
       */
      liveUsersVersion,
      /**
       * Call this from AuthProvider whenever the logged-in userId changes.
       * This starts/stops the user account listener accordingly.
       */
      notifyUserChanged,
      /**
       * Call this from AuthProvider with true when an admin logs in, false on logout.
       * Enables/disables the users-collection listener to keep accounts in sync.
       */
      notifyIsAdmin,
    }),
    [liveUserAccount, liveSchoolProfile, syncStatus, syncError, liveUsersVersion, notifyUserChanged, notifyIsAdmin]
  );

  return (
    <RealtimeSyncContext.Provider value={value}>
      {syncError && !syncErrorDismissed && (
        <div
          role="alert"
          style={{
            position: 'fixed',
            bottom: 14,
            right: 14,
            zIndex: 99999,
            maxWidth: 420,
            background: '#7f1d1d',
            color: '#fef2f2',
            border: '1px solid #ef4444',
            borderRadius: 10,
            padding: '10px 14px',
            fontSize: 12.5,
            lineHeight: 1.45,
            boxShadow: '0 10px 25px rgba(0,0,0,0.35)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
          }}
        >
          <span style={{ flex: 1 }}>
            <strong>
              {syncError.service || 'Firebase'} Sync Error ({syncError.code || syncError.category || 'unknown'}):
            </strong>{' '}
            {syncError.isPermissionError ? (
              <>
                Changes are not reaching Firebase server{syncError.projectId ? ` (${syncError.projectId})` : ''}. Enable{' '}
                <b>Anonymous Auth</b> and publish <b>firestore.rules</b> in Firebase Console.
              </>
            ) : (
              <>
                {syncError.message}
                {syncError.docPath ? ` [Path: ${syncError.docPath}]` : ''}
                {syncError.projectId ? ` [Project: ${syncError.projectId}]` : ''}
              </>
            )}
          </span>
          <button
            type="button"
            onClick={() => setSyncErrorDismissed(true)}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#fecaca',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: 14,
              padding: 0,
            }}
            aria-label="Dismiss sync warning"
          >
            ✕
          </button>
        </div>
      )}
      {children}
    </RealtimeSyncContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useRealtimeSyncContext() {
  const ctx = useContext(RealtimeSyncContext);
  if (!ctx) {
    return {
      liveUserAccount: null,
      liveSchoolProfile: null,
      syncStatus: SYNC_STATUS.IDLE,
      syncError: null,
      liveUsersVersion: 0,
      notifyUserChanged: () => {},
      notifyIsAdmin: () => {},
    };
  }
  return ctx;
}
