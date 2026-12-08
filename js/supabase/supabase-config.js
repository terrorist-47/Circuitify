// js/supabase/supabase-config.js
// Supabase client configuration — reads credentials from gitignored env.local.js (generated from .env)

const RUNTIME_ENV = window.__CIRCUITIFY_ENV__ || {};
const SUPABASE_URL = RUNTIME_ENV.SUPABASE_URL || '';
const SUPABASE_ANON_KEY = RUNTIME_ENV.SUPABASE_ANON_KEY || '';

function getSupabaseProjectRef() {
    if (!SUPABASE_URL) return '';
    try {
        return new URL(SUPABASE_URL).hostname.split('.')[0] || '';
    } catch (_) {
        return '';
    }
}

window.getSupabaseProjectRef = getSupabaseProjectRef;
window.getSupabaseDefaultStorageKey = function() {
    const ref = getSupabaseProjectRef();
    return ref ? `sb-${ref}-auth-token` : '';
};

// Inject preconnect hint dynamically when Supabase URL is configured
if (SUPABASE_URL && typeof document !== 'undefined' && document.head) {
    try {
        const origin = new URL(SUPABASE_URL).origin;
        if (!document.head.querySelector(`link[rel="preconnect"][href="${origin}"]`)) {
            const link = document.createElement('link');
            link.rel = 'preconnect';
            link.href = origin;
            link.crossOrigin = 'anonymous';
            document.head.appendChild(link);
        }
    } catch (_) {}
}

const SUPABASE_CLIENT_OPTIONS = {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: window.localStorage,
        storageKey: 'circuitflow_supabase_auth'
    }
};

// Initialize the Supabase client safely
function initSupabaseClient() {
    if (window.supaClient) return window.supaClient;
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
        if (!window.__cfEnvWarned) {
            window.__cfEnvWarned = true;
            console.warn('[supabase] Missing SUPABASE_URL / SUPABASE_ANON_KEY. Create .env from .env.example and run: node scripts/build-env.js');
        }
        return null;
    }
    if (window.supabase && typeof window.supabase.createClient === 'function') {
        window.supaClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_CLIENT_OPTIONS);
        return window.supaClient;
    }
    return null;
}

// Immediate init if CDN script has loaded
initSupabaseClient();

// Getter helper
window.getSupabaseClient = function() {
    return window.supaClient || initSupabaseClient();
};
