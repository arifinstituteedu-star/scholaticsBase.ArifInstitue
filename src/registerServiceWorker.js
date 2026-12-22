const isLocalhostOrigin = () => {
    if (typeof window === 'undefined') return false;
    const host = window.location.hostname;
    return host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '0.0.0.0';
};

const isNativeShell = () => (
    typeof window !== 'undefined' && (
        window.location.protocol === 'file:' ||
        window.location.protocol === 'app:' ||
        navigator.userAgent.includes('Electron') ||
        Boolean(window.electronAPI?.isElectron) ||
        window.Capacitor !== undefined
    )
);

const clearLocalServiceWorkersAndCaches = async () => {
    try {
        const hadController = Boolean(navigator.serviceWorker.controller);
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((reg) => reg.unregister()));

        if ('caches' in window) {
            const cacheKeys = await caches.keys();
            await Promise.all(cacheKeys.map((key) => caches.delete(key)));
        }

        // If an old SW was actively controlling this localhost tab, reload once to fetch fresh uncached assets
        if ((hadController || registrations.length > 0) && !window.sessionStorage.getItem('sb_sw_cleared')) {
            window.sessionStorage.setItem('sb_sw_cleared', '1');
            window.location.reload();
        }
    } catch (err) {
        console.warn('Service worker cleanup skipped:', err);
    }
};

export const registerServiceWorker = () => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    // Never cache localhost / Vite dev / native shells with a Service Worker
    if (import.meta.env?.DEV || isLocalhostOrigin() || isNativeShell()) {
        clearLocalServiceWorkersAndCaches();
        return;
    }

    const register = () => {
        navigator.serviceWorker.register('/sw.js', { scope: '/' }).then((reg) => {
            reg.update().catch(() => {});
            console.log('✅ Service worker registered successfully with scope:', reg.scope);
        }).catch((err) => {
            console.warn('Service worker registration failed:', err);
        });
    };

    if (document.readyState === 'complete') {
        register();
    } else {
        window.addEventListener('load', register);
    }
};

