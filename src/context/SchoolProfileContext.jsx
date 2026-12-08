import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import defaultLogo from '../greenfield_logo.webp';
import { saveSchoolProfile as saveSchoolProfileDoc } from '../api/dataSchema.js';
import { useAuth } from './AuthContext.jsx';
import { registerSchoolInRegistry } from '../utils/schoolData.js';
import { useRealtimeSyncContext } from './RealtimeSyncContext.jsx';

const SCHOOL_PROFILE_KEY = 'schoolAppProfile';

const defaultSchoolProfile = {
    schoolName: 'PROGGA The School',
    eiinNumber: '',
    location: '',
    logo: defaultLogo,
    adminName: 'Progga Admin',
    adminTitle: 'Administrator',
    adminEmail: 'sceamhasan8@gmail.com',
    adminPhone: '+880 1000-000000',
    language: 'en',
    branchNames: {
        primary: 'Primary School',
        secondary: 'High School',
        college: 'College',
    },
    activeBranches: {
        primary: true,
        secondary: true,
        college: true,
    },
};

const SchoolProfileContext = createContext(null);

const sanitizeLogoUrl = (url) => {
    if (!url || typeof url !== 'string') return defaultLogo;
    const trimmed = url.trim();
    if (trimmed.includes('firebasestorage.googleapis.com') && !trimmed.includes('token=')) {
        return defaultLogo;
    }
    return trimmed;
};

let cachedProfile = null;

const invalidateProfileCache = () => {
    cachedProfile = null;
};

const loadSchoolProfile = () => {
    if (cachedProfile !== null) return cachedProfile;
    try {
        const raw = window.localStorage.getItem(SCHOOL_PROFILE_KEY);
        const directName = window.localStorage.getItem('schoolName');
        const directEiin = window.localStorage.getItem('schoolEiinNumber');
        const directLocation = window.localStorage.getItem('schoolLocation');
        const directLogo = window.localStorage.getItem('schoolLogo');
        const directAdminName = window.localStorage.getItem('schoolAdminName');
        const directAdminTitle = window.localStorage.getItem('schoolAdminTitle');
        const directAdminEmail = window.localStorage.getItem('schoolAdminEmail');
        const directAdminPhone = window.localStorage.getItem('schoolAdminPhone');
        const directId = window.localStorage.getItem('schoolId');
        const directCode = window.localStorage.getItem('schoolCode');
        const parsed = raw ? JSON.parse(raw) : {};
        const activeSchoolName = parsed.schoolName || directName || defaultSchoolProfile.schoolName;
        const activeEiinNumber = parsed.eiinNumber || directEiin || defaultSchoolProfile.eiinNumber;
        const activeLocation = parsed.location !== undefined ? parsed.location : (directLocation || defaultSchoolProfile.location || '');
        const activeLogo = parsed.logo || directLogo || defaultSchoolProfile.logo;
        const activeAdminName = parsed.adminName || directAdminName || defaultSchoolProfile.adminName;
        const activeAdminTitle = parsed.adminTitle || directAdminTitle || defaultSchoolProfile.adminTitle;
        const activeAdminEmail = parsed.adminEmail || directAdminEmail || defaultSchoolProfile.adminEmail;
        const activeAdminPhone = parsed.adminPhone || directAdminPhone || defaultSchoolProfile.adminPhone;
        const activeSchoolId = parsed.schoolId || directId || parsed.schoolCode || directCode || 'PROGGA_DEFAULT';
        const activeSchoolCode = parsed.schoolCode || directCode || parsed.schoolId || directId || 'PROGGA';

        let activeBranchNames = parsed.branchNames;
        if (!activeBranchNames) {
            const rawBranchNames = window.localStorage.getItem('schoolBranchNames');
            if (rawBranchNames) {
                try { activeBranchNames = JSON.parse(rawBranchNames); } catch {}
            }
        }

        let parsedActiveBranches = parsed.activeBranches;
        if (!parsedActiveBranches) {
            const rawActiveBranches = window.localStorage.getItem('schoolActiveBranches');
            if (rawActiveBranches) {
                try { parsedActiveBranches = JSON.parse(rawActiveBranches); } catch {}
            }
        }

        const resolvedActiveBranches = {
            primary: parsedActiveBranches?.primary !== false,
            secondary: parsedActiveBranches?.secondary !== false,
            college: parsedActiveBranches?.college !== false,
        };

        if (!resolvedActiveBranches.primary && !resolvedActiveBranches.secondary && !resolvedActiveBranches.college) {
            resolvedActiveBranches.primary = true;
            resolvedActiveBranches.secondary = true;
            resolvedActiveBranches.college = true;
        }

        const profile = {
            ...defaultSchoolProfile,
            ...parsed,
            logo: sanitizeLogoUrl(activeLogo),
            schoolName: activeSchoolName,
            eiinNumber: activeEiinNumber,
            location: activeLocation,
            adminName: activeAdminName,
            adminTitle: activeAdminTitle,
            adminEmail: activeAdminEmail,
            adminPhone: activeAdminPhone,
            schoolId: activeSchoolId,
            schoolCode: activeSchoolCode,
            branchNames: {
                primary: activeBranchNames?.primary || defaultSchoolProfile.branchNames.primary,
                secondary: activeBranchNames?.secondary || defaultSchoolProfile.branchNames.secondary,
                college: activeBranchNames?.college || defaultSchoolProfile.branchNames.college,
            },
            activeBranches: resolvedActiveBranches,
        };
        cachedProfile = profile;
        return profile;
    } catch {
        const directName = window.localStorage.getItem('schoolName');
        const directEiin = window.localStorage.getItem('schoolEiinNumber');
        const directLocation = window.localStorage.getItem('schoolLocation');
        const directId = window.localStorage.getItem('schoolId');
        const directCode = window.localStorage.getItem('schoolCode');
        const profile = {
            ...defaultSchoolProfile,
            schoolName: directName || defaultSchoolProfile.schoolName,
            eiinNumber: directEiin || defaultSchoolProfile.eiinNumber,
            location: directLocation || defaultSchoolProfile.location || '',
            schoolId: directId || directCode || 'PROGGA_DEFAULT',
            schoolCode: directCode || directId || 'PROGGA',
        };
        cachedProfile = profile;
        return profile;
    }
};

const saveSchoolProfile = (profile) => {
    invalidateProfileCache();
    try {
        window.localStorage.setItem(SCHOOL_PROFILE_KEY, JSON.stringify(profile));
        if (profile?.schoolName) {
            window.localStorage.setItem('schoolName', profile.schoolName);
        }
        if (profile?.eiinNumber !== undefined) {
            window.localStorage.setItem('schoolEiinNumber', profile.eiinNumber);
        }
        if (profile?.location !== undefined) {
            window.localStorage.setItem('schoolLocation', profile.location);
        }
        if (profile?.logo) {
            window.localStorage.setItem('schoolLogo', profile.logo);
        }
        if (profile?.adminName) {
            window.localStorage.setItem('schoolAdminName', profile.adminName);
        }
        if (profile?.adminTitle) {
            window.localStorage.setItem('schoolAdminTitle', profile.adminTitle);
        }
        if (profile?.adminEmail) {
            window.localStorage.setItem('schoolAdminEmail', profile.adminEmail);
        }
        if (profile?.adminPhone) {
            window.localStorage.setItem('schoolAdminPhone', profile.adminPhone);
        }
        if (profile?.schoolId) {
            window.localStorage.setItem('schoolId', profile.schoolId);
        }
        if (profile?.schoolCode) {
            window.localStorage.setItem('schoolCode', profile.schoolCode);
        }
        if (profile?.branchNames) {
            window.localStorage.setItem('schoolBranchNames', JSON.stringify(profile.branchNames));
        }
        if (profile?.activeBranches) {
            window.localStorage.setItem('schoolActiveBranches', JSON.stringify(profile.activeBranches));
        }
    } catch {
        // Ignore storage failures so the app can keep running.
    }
};

export function SchoolProfileProvider({ children }) {
    const [schoolProfile, setSchoolProfileState] = useState(loadSchoolProfile);
    const { user } = useAuth();

    useEffect(() => {
        const handleStorageChange = (e) => {
            if (
                !e.key ||
                e.key === SCHOOL_PROFILE_KEY ||
                e.key === 'schoolName' ||
                e.key === 'schoolEiinNumber' ||
                e.key === 'schoolLocation' ||
                e.key === 'schoolAdminName' ||
                e.key === 'schoolLogo'
            ) {
                invalidateProfileCache();
                setSchoolProfileState(loadSchoolProfile());
            }
        };

        const handleCustomUpdate = () => {
            invalidateProfileCache();
            setSchoolProfileState(loadSchoolProfile());
        };

        window.addEventListener('storage', handleStorageChange);
        window.addEventListener('schoolDataUpdate', handleCustomUpdate);
        return () => {
            window.removeEventListener('storage', handleStorageChange);
            window.removeEventListener('schoolDataUpdate', handleCustomUpdate);
        };
    }, []);

    // Real-time synchronization
    const { liveSchoolProfile } = useRealtimeSyncContext();

    useEffect(() => {
        if (!liveSchoolProfile) return;

        const nextProfile = {
            ...defaultSchoolProfile,
            ...liveSchoolProfile,
            logo: sanitizeLogoUrl(
                liveSchoolProfile.logo ||
                window.localStorage.getItem('schoolLogo') ||
                defaultSchoolProfile.logo
            ),
            schoolName:
                liveSchoolProfile.schoolName ||
                window.localStorage.getItem('schoolName') ||
                defaultSchoolProfile.schoolName,
            eiinNumber:
                liveSchoolProfile.eiinNumber ||
                window.localStorage.getItem('schoolEiinNumber') ||
                defaultSchoolProfile.eiinNumber,
            location:
                liveSchoolProfile.location !== undefined
                    ? liveSchoolProfile.location
                    : (window.localStorage.getItem('schoolLocation') || defaultSchoolProfile.location || ''),
            adminName:
                liveSchoolProfile.adminName ||
                window.localStorage.getItem('schoolAdminName') ||
                defaultSchoolProfile.adminName,
            adminTitle:
                liveSchoolProfile.adminTitle ||
                window.localStorage.getItem('schoolAdminTitle') ||
                defaultSchoolProfile.adminTitle,
            adminEmail:
                liveSchoolProfile.adminEmail ||
                window.localStorage.getItem('schoolAdminEmail') ||
                defaultSchoolProfile.adminEmail,
            adminPhone:
                liveSchoolProfile.adminPhone ||
                window.localStorage.getItem('schoolAdminPhone') ||
                defaultSchoolProfile.adminPhone,
        };

        setSchoolProfileState(nextProfile);
        saveSchoolProfile(nextProfile);
    }, [liveSchoolProfile]);

    const persistProfile = useCallback((profile) => {
        saveSchoolProfile(profile);
        saveSchoolProfileDoc(profile).catch((err) => {
            console.warn('Could not save school profile to Firebase. Local cache was updated.', err);
        });
    }, []);

    const setSchoolProfile = useCallback((updates) => {
        setSchoolProfileState((current) => {
            const nextProfile = { ...current, ...updates };
            persistProfile(nextProfile);
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('schoolDataUpdate', { detail: nextProfile }));
            }
            return nextProfile;
        });
    }, [persistProfile]);

    const resetSchoolProfile = useCallback(() => {
        setSchoolProfileState(defaultSchoolProfile);
        persistProfile(defaultSchoolProfile);
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('schoolDataUpdate', { detail: defaultSchoolProfile }));
        }
    }, [persistProfile]);

    const value = useMemo(
        () => ({
            schoolProfile,
            setSchoolProfile,
            resetSchoolProfile,
            defaultSchoolProfile,
        }),
        [schoolProfile, setSchoolProfile, resetSchoolProfile]
    );

    return (
        <SchoolProfileContext.Provider value={value}>
            {children}
        </SchoolProfileContext.Provider>
    );
}

export function useSchoolProfile() {
    const context = useContext(SchoolProfileContext);
    if (!context) {
        return {
            schoolProfile: defaultSchoolProfile,
            setSchoolProfile: () => {},
            provisionSchoolProfile: () => defaultSchoolProfile,
            switchSchool: () => defaultSchoolProfile,
            resetSchoolProfile: () => {},
            defaultSchoolProfile,
        };
    }
    return context;
}
