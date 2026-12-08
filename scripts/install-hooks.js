// scripts/install-hooks.js
// Installs Git pre-commit (secret/syntax safety) and post-commit (auto-push) hooks into .git/hooks.

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const HOOKS_DIR = path.join(ROOT_DIR, '.git', 'hooks');

if (!fs.existsSync(HOOKS_DIR)) {
    console.error('[install-hooks] .git/hooks not found. Run `git init` first.');
    process.exit(1);
}

const preCommitHook = `#!/bin/sh
# Circuitify pre-commit safety check: block secrets/installers and check JS syntax
STAGED_FILES=$(git diff --cached --name-only --diff-filter=ACM)

for FILE in $STAGED_FILES; do
  case "$FILE" in
    .env|js/supabase/env.local.js|*.msi)
      echo "[pre-commit] Blocked sensitive/binary file: $FILE"
      exit 1
      ;;
    *.js)
      if [ -f "$FILE" ]; then
        node --check "$FILE" || {
          echo "[pre-commit] JavaScript syntax error in $FILE"
          exit 1
        }
      fi
      ;;
  esac
done
`;

const postCommitHook = `#!/bin/sh
# Circuitify post-commit auto-push hook
if [ "$CIRCUITIFY_SKIP_POST_COMMIT" = "1" ]; then
  exit 0
fi

BRANCH=$(git rev-parse --abbrev-ref HEAD 2>/dev/null)
if [ -n "$BRANCH" ] && git remote get-url origin >/dev/null 2>&1; then
  echo "[post-commit] Auto-pushing branch '$BRANCH' to origin..."
  git push origin "$BRANCH" || echo "[post-commit] Push failed (check network/auth). Commit is still saved locally."
fi
`;

const prePath = path.join(HOOKS_DIR, 'pre-commit');
const postPath = path.join(HOOKS_DIR, 'post-commit');

fs.writeFileSync(prePath, preCommitHook, { encoding: 'utf8', mode: 0o755 });
fs.writeFileSync(postPath, postCommitHook, { encoding: 'utf8', mode: 0o755 });

console.log('[install-hooks] Installed .git/hooks/pre-commit (secret & syntax guard)');
console.log('[install-hooks] Installed .git/hooks/post-commit (auto-push to origin)');
