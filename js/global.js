// js/global.js

// Restore saved theme as early as possible
(() => {
    try {
        const savedTheme = localStorage.getItem('circuitflow_theme') || 'light';
        let effective = savedTheme;
        if (savedTheme === 'system') {
            effective = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
        }
        const isDark = effective === 'dark';
        document.documentElement.setAttribute('data-theme', effective);
        document.documentElement.classList.toggle('dark', isDark);
    } catch (e) { }
})();

// Listen for system color scheme changes when theme is set to 'system'
if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        try {
            if (localStorage.getItem('circuitflow_theme') === 'system') {
                const effective = e.matches ? 'dark' : 'light';
                document.documentElement.setAttribute('data-theme', effective);
                document.documentElement.classList.toggle('dark', e.matches);
                if (typeof window.applySimTheme === 'function') {
                    window.applySimTheme(effective);
                }
                if (typeof window.syncThemeSwitchers === 'function') {
                    window.syncThemeSwitchers();
                }
                if (typeof window.syncSettingsPreferencesUI === 'function') {
                    window.syncSettingsPreferencesUI();
                }
            }
        } catch (err) { }
    });
}

/* ─────────────── 5 Default Vector Avatars (Global) ─────────────── */
window.DEFAULT_AVATAR_SVGS = {
    'avatar-chip': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%"><defs><linearGradient id="cf-chip-g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#10b981"/><stop offset="100%" stop-color="#047857"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(#cf-chip-g)"/><rect x="28" y="28" width="44" height="44" rx="8" fill="#ffffff" fill-opacity="0.15" stroke="#ffffff" stroke-width="3"/><rect x="38" y="38" width="24" height="24" rx="4" fill="#ffffff"/><path d="M40 20v8M50 20v8M60 20v8M40 72v8M50 72v8M60 72v8M20 40h8M20 50h8M20 60h8M72 40h8M72 50h8M72 60h8" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/></svg>`,

    'avatar-gate': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%"><defs><linearGradient id="cf-gate-g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#06b6d4"/><stop offset="100%" stop-color="#0e7490"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(#cf-gate-g)"/><path d="M32 30h16c14 0 24 9 24 20s-10 20-24 20h-16z" fill="#ffffff" fill-opacity="0.2" stroke="#ffffff" stroke-width="3.5" stroke-linejoin="round"/><path d="M18 39h14M18 61h14M72 50h14" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/><circle cx="72" cy="50" r="3.5" fill="#ffffff"/></svg>`,

    'avatar-bot': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%"><defs><linearGradient id="cf-bot-g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#8b5cf6"/><stop offset="100%" stop-color="#6d28d9"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(#cf-bot-g)"/><line x1="50" y1="18" x2="50" y2="28" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="18" r="4" fill="#ffffff"/><rect x="25" y="28" width="50" height="44" rx="12" fill="#ffffff" fill-opacity="0.2" stroke="#ffffff" stroke-width="3.5"/><rect x="33" y="40" width="34" height="12" rx="6" fill="#ffffff"/><circle cx="42" cy="46" r="2.5" fill="#6d28d9"/><circle cx="58" cy="46" r="2.5" fill="#6d28d9"/><line x1="39" y1="61" x2="61" y2="61" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/><rect x="20" y="42" width="5" height="14" rx="2.5" fill="#ffffff"/><rect x="75" y="42" width="5" height="14" rx="2.5" fill="#ffffff"/></svg>`,

    'avatar-voltage': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%"><defs><linearGradient id="cf-volt-g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(#cf-volt-g)"/><circle cx="50" cy="50" r="34" fill="#ffffff" fill-opacity="0.15" stroke="#ffffff" stroke-width="2" stroke-dasharray="4 4"/><path d="M54 22L32 52h18l-6 26 26-34H52l6-22z" fill="#ffffff" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/></svg>`,

    'avatar-atom': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%"><defs><linearGradient id="cf-atom-g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(#cf-atom-g)"/><ellipse cx="50" cy="50" rx="36" ry="14" fill="none" stroke="#ffffff" stroke-width="3" transform="rotate(30 50 50)"/>\n    <ellipse cx="50" cy="50" rx="36" ry="14" fill="none" stroke="#ffffff" stroke-width="3" transform="rotate(-30 50 50)"/>\n    <circle cx="50" cy="50" r="7.5" fill="#ffffff"/>\n    <circle cx="78" cy="36" r="3.5" fill="#ffffff"/>\n    <circle cx="22" cy="64" r="3.5" fill="#ffffff"/>\n</svg>`
};

window.renderAvatarMarkup = function (avatarKeyOrUrl, initial, color) {
    if (avatarKeyOrUrl && window.DEFAULT_AVATAR_SVGS[avatarKeyOrUrl]) {
        return window.DEFAULT_AVATAR_SVGS[avatarKeyOrUrl];
    }
    if (avatarKeyOrUrl && (avatarKeyOrUrl.startsWith('http://') || avatarKeyOrUrl.startsWith('https://') || avatarKeyOrUrl.startsWith('data:image/'))) {
        return `<img src="${avatarKeyOrUrl}" alt="Avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;" onerror="this.parentElement.textContent='${initial || 'U'}';">`;
    }
    return initial || 'U';
};

window.setCircuitFlowTheme = function (themeChoice) {
    try {
        localStorage.setItem('circuitflow_theme', themeChoice);
        localStorage.setItem('circuitflow_sim_theme', themeChoice);
    } catch (e) { }

    let effectiveTheme = themeChoice;
    if (themeChoice === 'system') {
        effectiveTheme = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    }

    const isDark = effectiveTheme === 'dark';
    document.documentElement.setAttribute('data-theme', effectiveTheme);
    document.documentElement.classList.toggle('dark', isDark);

    // If simulator editor is present, invoke its theme renderer
    if (typeof window.applySimTheme === 'function') {
        window.applySimTheme(effectiveTheme);
    }

    // Keep Settings Preferences UI & theme switchers in sync
    if (typeof window.syncSettingsPreferencesUI === 'function') {
        window.syncSettingsPreferencesUI();
    }
    if (typeof window.syncThemeSwitchers === 'function') {
        window.syncThemeSwitchers();
    }
};

window.syncThemeSwitchers = function () {
    const choice = localStorage.getItem('circuitflow_theme') || 'light';
    const labels = { system: 'System', dark: 'Dark', light: 'Light' };

    document.querySelectorAll('.cf-theme-switcher').forEach(sw => {
        const labelEl = sw.querySelector('.cf-theme-label');
        if (labelEl) labelEl.textContent = labels[choice] || 'Light';

        sw.querySelectorAll('.cf-theme-icon').forEach(icon => {
            icon.classList.toggle('hidden', icon.dataset.icon !== choice);
        });

        sw.querySelectorAll('.cf-theme-opt').forEach(opt => {
            const active = opt.dataset.themeVal === choice;
            opt.classList.toggle('active', active);
            opt.setAttribute('aria-checked', active ? 'true' : 'false');
            const dot = opt.querySelector('.cf-theme-opt-dot');
            if (dot) dot.textContent = active ? '●' : '';
        });
    });

    const dropdown = document.getElementById('auth-user-dropdown');
    if (dropdown) {
        dropdown.querySelectorAll('.auth-menu-theme-btn').forEach(b => {
            const bullet = b.querySelector('.auth-theme-bullet');
            if (bullet) bullet.textContent = (b.dataset.themeVal === choice) ? '●' : '';
        });
    }
};

function createThemeSwitcherElement(compact) {
    const wrap = document.createElement('div');
    wrap.className = 'cf-theme-switcher' + (compact ? ' cf-theme-switcher-sim' : '');
    wrap.id = compact ? 'sim-theme-switcher' : 'cf-guest-theme-switcher';
    wrap.innerHTML = `
        <button type="button" class="cf-theme-trigger" aria-haspopup="menu" aria-expanded="false" title="Switch Theme (System, Dark, or Light)">
            <svg class="cf-theme-icon hidden" data-icon="dark" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
            </svg>
            <svg class="cf-theme-icon" data-icon="light" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="5"></circle>
                <line x1="12" y1="1" x2="12" y2="3"></line>
                <line x1="12" y1="21" x2="12" y2="23"></line>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                <line x1="1" y1="12" x2="3" y2="12"></line>
                <line x1="21" y1="12" x2="23" y2="12"></line>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
            </svg>
            <svg class="cf-theme-icon hidden" data-icon="system" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                <line x1="8" y1="21" x2="16" y2="21"></line>
                <line x1="12" y1="17" x2="12" y2="21"></line>
            </svg>
            <span class="cf-theme-label">Light</span>
            <svg class="cf-theme-caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
        </button>
        <div class="cf-theme-menu hidden" role="menu">
            <div class="cf-theme-menu-head">Theme</div>
            <button type="button" class="cf-theme-opt" data-theme-val="system" role="menuitemradio" aria-checked="false">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>
                <span>System</span>
                <span class="cf-theme-opt-dot"></span>
            </button>
            <button type="button" class="cf-theme-opt" data-theme-val="dark" role="menuitemradio" aria-checked="false">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>
                <span>Dark</span>
                <span class="cf-theme-opt-dot"></span>
            </button>
            <button type="button" class="cf-theme-opt" data-theme-val="light" role="menuitemradio" aria-checked="false">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>
                <span>Light</span>
                <span class="cf-theme-opt-dot"></span>
            </button>
        </div>
    `;

    const trigger = wrap.querySelector('.cf-theme-trigger');
    const menu = wrap.querySelector('.cf-theme-menu');

    trigger.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isHidden = menu.classList.contains('hidden');
        document.querySelectorAll('.cf-theme-menu').forEach(m => m.classList.add('hidden'));
        document.querySelectorAll('.cf-theme-trigger').forEach(t => t.setAttribute('aria-expanded', 'false'));
        if (isHidden) {
            menu.classList.remove('hidden');
            trigger.setAttribute('aria-expanded', 'true');
        }
    });

    wrap.querySelectorAll('.cf-theme-opt').forEach(opt => {
        opt.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const val = opt.dataset.themeVal;
            if (val && window.setCircuitFlowTheme) {
                window.setCircuitFlowTheme(val);
            }
            menu.classList.add('hidden');
            trigger.setAttribute('aria-expanded', 'false');
        });
    });

    return wrap;
}

window.mountThemeSwitcher = function () {
    const simMount = document.getElementById('sim-theme-mount');
    if (simMount && !simMount.querySelector('.cf-theme-switcher')) {
        simMount.appendChild(createThemeSwitcherElement(true));
    }

    const navActions = document.querySelector('.nav-actions');
    if (navActions && !navActions.querySelector('.cf-theme-switcher')) {
        const sw = createThemeSwitcherElement(false);
        const signedInUser = window.CircuitFlowAuth?.getCurrentUser?.();
        if (signedInUser) {
            sw.classList.add('hidden');
            sw.style.setProperty('display', 'none', 'important');
        }
        const signInBtn = navActions.querySelector('#auth-sign-in-btn');
        if (signInBtn) {
            navActions.insertBefore(sw, signInBtn);
        } else {
            navActions.prepend(sw);
        }
    }

    window.syncThemeSwitchers();
};

window.setCircuitFlowCanvasGrid = function (style) {
    try {
        localStorage.setItem('circuitflow_canvas_grid', style);
    } catch (_) { }
    if (typeof window.setSimulatorGridStyle === 'function') {
        window.setSimulatorGridStyle(style);
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.mountThemeSwitcher();

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.cf-theme-switcher')) {
            document.querySelectorAll('.cf-theme-menu').forEach(m => m.classList.add('hidden'));
            document.querySelectorAll('.cf-theme-trigger').forEach(t => t.setAttribute('aria-expanded', 'false'));
        }
    });

    // Theme Toggle Functionality
    const themeBtn = document.getElementById('theme-toggle');

    if (themeBtn) {
        themeBtn.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            window.setCircuitFlowTheme(newTheme);
        });
    }

    // Mobile Menu Placeholder Logic
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const navLinks = document.querySelector('.nav-links');

    if (mobileMenuBtn && navLinks) {
        mobileMenuBtn.addEventListener('click', () => {
            // Note: In a full app, we'd toggle a specific mobile menu class or overlay.
            // For phase 1.2, this serves as the foundational hook.
            const isVisible = navLinks.style.display === 'flex';
            navLinks.style.display = isVisible ? 'none' : 'flex';

            if (!isVisible) {
                navLinks.style.flexDirection = 'column';
                navLinks.style.position = 'absolute';
                navLinks.style.top = '70px';
                navLinks.style.left = '0';
                navLinks.style.width = '100%';
                navLinks.style.backgroundColor = 'var(--bg-primary)';
                navLinks.style.padding = '1rem';
                navLinks.style.borderBottom = '1px solid var(--border)';
                navLinks.style.boxShadow = 'var(--shadow-md)';
            } else {
                // Reset inline styles to let CSS media queries take over again on resize
                navLinks.removeAttribute('style');
            }
        });
    }
});