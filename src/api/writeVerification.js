import { saveDoc as firebaseSaveDoc } from './firebaseDb.js';

export const verifyAndPersistWrite = async (collection, docId, data, schoolId) => {
    try {
        await firebaseSaveDoc(collection, docId, data, schoolId || 'PROGGA_DEFAULT');
    } catch (e) {
        console.warn('[WriteVerification] Write error:', e);
    }
    return data;
};
