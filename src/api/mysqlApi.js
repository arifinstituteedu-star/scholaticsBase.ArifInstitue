/**
 * MySQL + PHP REST API Client for ScholasticBase
 */

export const API_BASE_URL = `${window.location.protocol}//${window.location.hostname}/api`;

/**
 * Fetch a single document from MySQL
 */
export async function getDoc(collection, docId, schoolId = 'PROGGA_DEFAULT') {
  try {
    const params = new URLSearchParams({ collection, docId });
    if (schoolId) params.append('schoolId', schoolId);

    const res = await fetch(`${API_BASE_URL}/get.php?${params.toString()}`);
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json = await res.json();
    if (json.status === 'success' && json.exists) {
      return json.data;
    }
    return null;
  } catch (error) {
    console.warn(`[mysqlApi] getDoc error (${collection}/${docId}):`, error);
    return null;
  }
}

/**
 * Fetch all documents in a collection from MySQL
 */
export async function getDocs(collection, schoolId = 'PROGGA_DEFAULT') {
  try {
    const params = new URLSearchParams({ collection });
    if (schoolId) params.append('schoolId', schoolId);

    const res = await fetch(`${API_BASE_URL}/get.php?${params.toString()}`);
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json = await res.json();
    if (json.status === 'success' && Array.isArray(json.data)) {
      return json.data.map(item => item.data || item);
    }
    return [];
  } catch (error) {
    console.warn(`[mysqlApi] getDocs error (${collection}):`, error);
    return [];
  }
}

/**
 * Save or update a document in MySQL
 */
export async function saveDoc(collection, docId, data, schoolId = 'PROGGA_DEFAULT') {
  try {
    const res = await fetch(`${API_BASE_URL}/save.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        collection,
        docId,
        schoolId,
        data: {
          ...data,
          updatedAt: new Date().toISOString()
        }
      })
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json = await res.json();
    return json.status === 'success';
  } catch (error) {
    console.error(`[mysqlApi] saveDoc error (${collection}/${docId}):`, error);
    throw error;
  }
}

/**
 * Delete a document from MySQL
 */
export async function deleteDoc(collection, docId, schoolId = null) {
  try {
    const res = await fetch(`${API_BASE_URL}/delete.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ collection, docId, schoolId })
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json = await res.json();
    return json.status === 'success';
  } catch (error) {
    console.error(`[mysqlApi] deleteDoc error (${collection}/${docId}):`, error);
    return false;
  }
}

/**
 * Upload a file to PHP server
 */
export async function uploadFile(file) {
  try {
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch(`${API_BASE_URL}/upload.php`, {
      method: 'POST',
      body: formData
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json = await res.json();
    if (json.status === 'success') {
      return json.url || json.downloadURL;
    }
    throw new Error(json.message || 'Upload failed');
  } catch (error) {
    console.error(`[mysqlApi] uploadFile error:`, error);
    throw error;
  }
}

/**
 * Subscribe to document changes using efficient polling
 */
export function subscribeToDoc(collection, docId, onNext, onError, intervalMs = 3000, schoolId = 'PROGGA_DEFAULT') {
  let isSubscribed = true;

  const fetchLatest = async () => {
    if (!isSubscribed) return;
    try {
      const data = await getDoc(collection, docId, schoolId);
      if (isSubscribed && onNext) {
        onNext(data);
      }
    } catch (err) {
      if (isSubscribed && onError) {
        onError(err);
      }
    }
  };

  fetchLatest();
  const timer = setInterval(fetchLatest, intervalMs);

  return () => {
    isSubscribed = false;
    clearInterval(timer);
  };
}

/**
 * Subscribe to collection changes using efficient polling
 */
export function subscribeToCollection(collection, onNext, onError, intervalMs = 3000, schoolId = 'PROGGA_DEFAULT') {
  let isSubscribed = true;

  const fetchLatest = async () => {
    if (!isSubscribed) return;
    try {
      const docs = await getDocs(collection, schoolId);
      if (isSubscribed && onNext) {
        onNext(docs);
      }
    } catch (err) {
      if (isSubscribed && onError) {
        onError(err);
      }
    }
  };

  fetchLatest();
  const timer = setInterval(fetchLatest, intervalMs);

  return () => {
    isSubscribed = false;
    clearInterval(timer);
  };
}
