# Circuitify — Digital Logic Circuit Simulator

Interactive browser-based digital logic studio for building, simulating, and verifying logic circuits in real time with multi-tab workspaces, per-circuit truth tables, and optional Supabase cloud persistence.

---

## Features

- **Interactive Canvas Simulator** (`pages/simulator.html`): Drag-and-drop switches, push buttons, logic gates (`AND`, `OR`, `NOT`, `NAND`, `NOR`, `XOR`, `XNOR`, `Buffer`), configurable `MUX` / `DEMUX` blocks, LEDs, and annotations (`Text`, `Note Box`, `Section Frame`).
- **Per-Circuit Truth Table Generator**: Automatically splits disconnected circuits on the same canvas into separate, color-badged Truth Tables (`C1`, `C2`, ...) with one-click **Locate** panning and hover highlighting, plus a **Selected Gate** mode.
- **Multi-Example Labs** (`pages/examples.html`): Search and inspect verified schematics (Half Adder, Full Adder, MUX/DEMUX, SR Latch, etc.) and queue multiple examples to launch together in separate simulator tabs or onto a shared canvas.
- **Guest & Account Themes**: Switch freely between **Light** (default), **Dark**, and **System** themes across every page, synced with OS `prefers-color-scheme`.
- **Cloud Sync & Community Profiles** *(optional Supabase integration)*: Save/update cloud projects directly from the Simulator, manage projects (`pages/projects.html`), browse public community circuits (`pages/user-profile.html`), and manage account security & preferences (`pages/settings.html`).

---

## Project Structure

```text
Circuitify/
├── index.html                  # Landing page & interactive preview
├── .env.example                # Environment template (copy to .env)
├── .gitignore                  # Excludes .env, env.local.js, installers
├── package.json                # Helper scripts (env:sync, dev, check)
├── css/                        # Page & simulator stylesheets
├── js/
│   ├── global.js               # Theme controller, guest switcher, avatar helpers
│   ├── home.js                 # Landing page flipbook & sandbox logic
│   ├── examples-data.js        # Built-in example circuit definitions
│   ├── examples.js             # Examples catalog & multi-try queue
│   ├── settings.js             # Account security & appearance settings
│   ├── user-profile.js         # Profile dashboard & community directory
│   ├── simulator/
│   │   └── editor.js           # Canvas engine, propagation, & truth tables
│   └── supabase/
│       ├── supabase-config.js  # Reads window.__CIRCUITIFY_ENV__ (no hardcoded keys)
│       ├── auth.js             # Authentication & header/account state
│       └── project.js          # Cloud CRUD & profile sync
├── pages/                      # App sub-pages (simulator, projects, examples, etc.)
├── scripts/
│   └── build-env.js            # Generates gitignored js/supabase/env.local.js from .env
└── supabase/
    ├── sql/
    │   ├── profile_setup.sql   # Profiles columns & username rate-limit trigger
    │   └── delete_account.sql  # Self-service account deletion RPC
    └── functions/
        └── delete-account/     # Password-verified account deletion Edge Function
```

---

## Local Setup & Environment Variables

Circuitify runs as a pure static frontend. Secrets and Supabase project credentials live in `.env` (gitignored) and are compiled into `js/supabase/env.local.js` (also gitignored) before running locally or deploying.

1. **Create your `.env` file** from the template:
   - Windows PowerShell:
     ```powershell
     Copy-Item .env.example .env
     ```
   - macOS / Linux:
     ```bash
     cp .env.example .env
     ```
2. **Edit `.env`** with your Supabase Project URL and Publishable/Anon Key:
   ```env
   SUPABASE_URL=https://your-project-ref.supabase.co
   SUPABASE_ANON_KEY=your-supabase-publishable-anon-key
   ```
3. **Generate `js/supabase/env.local.js`** (requires Node.js):
   ```powershell
   node scripts/build-env.js
   ```
4. **Serve locally**:
   ```powershell
   npx serve .
   ```
   *(On Windows PowerShell if `npm.ps1` / `npx.ps1` is blocked by execution policy, use `npm.cmd run env:sync` or `npx.cmd serve .`, or VS Code Live Server.)*

> **Note:** Even without `.env` configured, the offline Circuit Simulator, Examples, and Light/Dark/System themes still work cleanly for guest users.

---

## Supabase Backend Setup (Optional for Cloud Features)

1. Run [`supabase/sql/profile_setup.sql`](supabase/sql/profile_setup.sql) in the Supabase Dashboard **SQL Editor**.
2. Run [`supabase/sql/delete_account.sql`](supabase/sql/delete_account.sql) if using the SQL RPC fallback, or deploy [`supabase/functions/delete-account/index.ts`](supabase/functions/delete-account/index.ts) via Supabase CLI:
   ```bash
   npx supabase functions deploy delete-account --project-ref <your-project-ref>
   ```

---

## Auto-Push & Git Automation

Circuitify includes built-in scripts to automatically validate JS syntax, protect `.env`, commit, and push future enhancements to GitHub:

- **Install Git hooks (once per clone)**:
  ```powershell
  npm.cmd run hooks:install
  ```
  - `.git/hooks/pre-commit`: blocks `.env`, `js/supabase/env.local.js`, or `*.msi`, and validates staged `.js` files with `node --check`.
  - `.git/hooks/post-commit`: automatically pushes every commit to `origin`.
- **Live auto-push watcher while coding**:
  ```powershell
  npm.cmd run auto-push
  ```
  Watches the workspace, waits 8 seconds after your last save, runs JS syntax & secret checks, commits, and pushes automatically.
- **One-command manual sync**:
  ```powershell
  npm.cmd run sync
  ```

