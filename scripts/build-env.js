// scripts/build-env.js
// Generates gitignored js/supabase/env.local.js from .env for static browser usage.
// Zero third-party packages required — uses Node's built-in fs and path modules.

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const ENV_PATH = path.join(ROOT_DIR, '.env');
const EXAMPLE_PATH = path.join(ROOT_DIR, '.env.example');
const OUT_PATH = path.join(ROOT_DIR, 'js', 'supabase', 'env.local.js');

function parseEnv(content) {
    const vars = {};
    const lines = content.split(/\r?\n/);
    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const eqIdx = line.indexOf('=');
        if (eqIdx === -1) continue;
        const key = line.slice(0, eqIdx).trim();
        let val = line.slice(eqIdx + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
            val = val.slice(1, -1);
        }
        vars[key] = val;
    }
    return vars;
}

if (!fs.existsSync(ENV_PATH)) {
    console.error('[build-env] Missing .env file.');
    if (fs.existsSync(EXAMPLE_PATH)) {
        console.error('[build-env] Copy .env.example to .env and fill in SUPABASE_URL and SUPABASE_ANON_KEY.');
    }
    process.exit(1);
}

const envContent = fs.readFileSync(ENV_PATH, 'utf8');
const env = parseEnv(envContent);
const supabaseUrl = env.SUPABASE_URL || '';
const supabaseAnonKey = env.SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes('your-project-ref')) {
    console.warn('[build-env] Warning: SUPABASE_URL or SUPABASE_ANON_KEY looks missing or still a placeholder.');
}

const outSource = [
    '// Auto-generated from .env by scripts/build-env.js — DO NOT COMMIT',
    'window.__CIRCUITIFY_ENV__ = {',
    `    SUPABASE_URL: ${JSON.stringify(supabaseUrl)},`,
    `    SUPABASE_ANON_KEY: ${JSON.stringify(supabaseAnonKey)}`,
    '};',
    ''
].join('\n');

fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
fs.writeFileSync(OUT_PATH, outSource, 'utf8');
console.log('[build-env] Generated js/supabase/env.local.js from .env');
