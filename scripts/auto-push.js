// scripts/auto-push.js
// Watches workspace changes and automatically validates JS syntax, commits, and pushes to GitHub.
// Usage:
//   node scripts/auto-push.js               # Live watcher (debounced 8s)
//   node scripts/auto-push.js --delay=12    # Live watcher with custom debounce seconds
//   node scripts/auto-push.js --once        # One-shot check, commit, and push
//   node scripts/auto-push.js --once --message="feat: update UI"

const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const runOnce = args.includes('--once');

const delayArg = args.find(a => a.startsWith('--delay='));
const customMsgArg = args.find(a => a.startsWith('--message='));
const DEBOUNCE_MS = Math.max(2, Number(delayArg ? delayArg.split('=')[1] : (process.env.AUTO_PUSH_DELAY_SEC || 8))) * 1000;
const CUSTOM_MSG = customMsgArg ? customMsgArg.slice('--message='.length).trim() : '';

function resolveGitBin() {
    const candidates = [
        'git',
        'C:\\Program Files\\Git\\cmd\\git.exe',
        'C:\\Program Files\\Git\\bin\\git.exe'
    ];
    for (const bin of candidates) {
        try {
            cp.execFileSync(bin, ['--version'], { stdio: 'ignore' });
            return bin;
        } catch (_) {}
    }
    console.error('[auto-push] Git executable not found. Install Git and reopen your terminal.');
    process.exit(1);
}

const GIT_BIN = resolveGitBin();

function git(gitArgs, options = {}) {
    return cp.execFileSync(GIT_BIN, gitArgs, {
        cwd: ROOT_DIR,
        encoding: 'utf8',
        stdio: options.inherit ? 'inherit' : ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, ...(options.env || {}) }
    });
}

function getPendingChanges() {
    const out = git(['status', '--porcelain']).trim();
    if (!out) return [];
    return out.split(/\r?\n/).filter(Boolean).map(line => {
        const status = line.slice(0, 2).trim();
        let file = line.slice(3).trim();
        if (file.includes(' -> ')) file = file.split(' -> ')[1].trim();
        if (file.startsWith('"') && file.endsWith('"')) file = file.slice(1, -1);
        return { status, file };
    });
}

function checkChangedJsSyntax(changes) {
    const jsFiles = changes
        .filter(c => !c.status.includes('D') && c.file.endsWith('.js'))
        .map(c => path.join(ROOT_DIR, c.file))
        .filter(full => fs.existsSync(full));

    for (const filePath of jsFiles) {
        try {
            cp.execFileSync(process.execPath, ['--check', filePath], { stdio: 'pipe' });
        } catch (err) {
            const rel = path.relative(ROOT_DIR, filePath);
            console.error(`[auto-push] Syntax error in ${rel} — skipping push until fixed.`);
            if (err.stderr) console.error(err.stderr.toString());
            return false;
        }
    }
    return true;
}

function buildCommitMessage(changes) {
    if (CUSTOM_MSG) return CUSTOM_MSG;
    const files = changes.map(c => c.file);
    const preview = files.slice(0, 3).join(', ');
    const extra = files.length > 3 ? ` (+${files.length - 3} more)` : '';
    const stamp = new Date().toISOString().replace('T', ' ').slice(0, 16);
    return `auto: update ${preview}${extra} [${stamp}]`;
}

let isSyncing = false;
let needsFollowUp = false;

function syncNow() {
    if (isSyncing) {
        needsFollowUp = true;
        return;
    }
    isSyncing = true;
    try {
        const changes = getPendingChanges();
        if (changes.length === 0) {
            if (runOnce) console.log('[auto-push] Working tree is clean — nothing to push.');
            return;
        }

        // Guard against leaking forbidden local secret files
        const blocked = changes.filter(c =>
            c.file === '.env' ||
            c.file === 'js/supabase/env.local.js' ||
            c.file.endsWith('.msi')
        );
        if (blocked.length > 0) {
            console.error(`[auto-push] Refusing to stage sensitive/binary file(s): ${blocked.map(b => b.file).join(', ')}`);
            return;
        }

        if (!checkChangedJsSyntax(changes)) {
            return;
        }

        const msg = buildCommitMessage(changes);
        console.log(`[auto-push] Staging ${changes.length} file(s)...`);
        git(['add', '-A']);

        // Re-check staged diff in case only ignored/unchanged metadata was touched
        const staged = git(['diff', '--cached', '--name-only']).trim();
        if (!staged) {
            if (runOnce) console.log('[auto-push] Nothing staged to commit.');
            return;
        }

        console.log(`[auto-push] Committing: ${msg}`);
        git(['commit', '-m', msg], { env: { CIRCUITIFY_SKIP_POST_COMMIT: '1' } });

        console.log('[auto-push] Pushing to origin...');
        git(['push'], { inherit: true });
        console.log('[auto-push] Synced to GitHub successfully.');
    } catch (err) {
        const errText = err.stderr ? err.stderr.toString() : (err.message || String(err));
        console.error('[auto-push] Sync failed:', errText.trim());
    } finally {
        isSyncing = false;
        if (needsFollowUp && !runOnce) {
            needsFollowUp = false;
            scheduleSync();
        }
    }
}

let debounceTimer = null;
function scheduleSync() {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
        debounceTimer = null;
        syncNow();
    }, DEBOUNCE_MS);
}

const IGNORE_PREFIXES = ['.git', 'node_modules'];
const IGNORE_FILES = new Set(['.env', 'js/supabase/env.local.js', 'commands.txt']);

function shouldIgnoreEvent(filename) {
    if (!filename) return true;
    const norm = filename.replace(/\\/g, '/');
    if (IGNORE_FILES.has(norm)) return true;
    for (const prefix of IGNORE_PREFIXES) {
        if (norm === prefix || norm.startsWith(prefix + '/')) return true;
    }
    if (norm.endsWith('.msi') || norm.endsWith('.tmp') || norm.endsWith('~')) return true;
    return false;
}

if (runOnce) {
    syncNow();
} else {
    console.log(`[auto-push] Watching ${ROOT_DIR}`);
    console.log(`[auto-push] Auto-commit & push enabled (debounce: ${DEBOUNCE_MS / 1000}s). Press Ctrl+C to stop.`);

    // Sync any already-pending edits on startup
    if (getPendingChanges().length > 0) {
        scheduleSync();
    }

    fs.watch(ROOT_DIR, { recursive: true }, (eventType, filename) => {
        if (shouldIgnoreEvent(filename)) return;
        const norm = filename.replace(/\\/g, '/');
        console.log(`[auto-push] Detected ${eventType}: ${norm} — waiting ${DEBOUNCE_MS / 1000}s...`);
        scheduleSync();
    });
}
