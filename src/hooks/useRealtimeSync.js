import { useEffect, useRef, useState } from 'react';
import { getDoc, getDocs, subscribeToDoc, subscribeToCollection } from '../api/firebaseDb.js';

const getCacheKey = (ref, customKey) => {
  if (customKey) return `scholastic_cache_${customKey}`;
  if (ref?.docId) return `scholastic_cache_${ref.collection}_${ref.docId}`;
  if (ref?.collection) return `scholastic_cache_${ref.collection}`;
  if (typeof ref === 'string') return `scholastic_cache_${ref}`;
  return null;
};

const loadDeviceCache = (key) => {
  if (!key || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const saveDeviceCache = (key, data) => {
  if (!key || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Ignore quota errors
  }
};

export function useRealtimeSync(ref, options = {}) {
  const { cacheKey: customCacheKey, onUpdate } = options;
  const storageKey = getCacheKey(ref, customCacheKey);
  const initialCache = storageKey ? loadDeviceCache(storageKey) : null;

  const [state, setState] = useState({
    data: initialCache,
    loading: ref !== null && initialCache === null,
    error: null,
    isStale: false,
  });

  const onUpdateRef = useRef(onUpdate);
  useEffect(() => {
    onUpdateRef.current = onUpdate;
  }, [onUpdate]);

  useEffect(() => {
    if (!ref) {
      setState({ data: null, loading: false, error: null, isStale: false });
      return;
    }

    let mounted = true;
    let unsub = () => {};

    const cached = storageKey ? loadDeviceCache(storageKey) : null;
    if (cached !== null) {
      setState({ data: cached, loading: false, error: null, isStale: false });
    } else {
      setState((prev) => ({ ...prev, loading: true, error: null }));
    }

    const handleUpdate = (data) => {
      if (!mounted) return;
      if (storageKey) {
        saveDeviceCache(storageKey, data);
      }
      setState({ data, loading: false, error: null, isStale: false });
      if (onUpdateRef.current) {
        onUpdateRef.current(data);
      }
    };

    const handleError = (err) => {
      if (!mounted) return;
      setState((prev) => ({ ...prev, loading: false, error: err }));
    };

    if (ref.docId) {
      unsub = subscribeToDoc(ref.collection, ref.docId, handleUpdate, handleError, 3000, ref.schoolId);
    } else if (ref.collection) {
      unsub = subscribeToCollection(ref.collection, handleUpdate, handleError, 3000, ref.schoolId);
    } else {
      setState({ data: null, loading: false, error: null, isStale: false });
    }

    return () => {
      mounted = false;
      unsub();
    };
  }, [ref?.collection, ref?.docId, ref?.schoolId, storageKey]);

  return state;
}
