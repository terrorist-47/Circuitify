// js/supabase/auth.js
// Authentication, Session Persistence, Profile Management, and Starter Project Registration

(function () {
    'use strict';

    function getClient() {
        return window.supaClient || (window.getSupabaseClient ? window.getSupabaseClient() : null);
    }

    /* ─────────────────────── State ─────────────────────── */
    let currentUser = null;

    /* ───────────── Instant synchronous cache restore ───────────── */
    // Reads cached session from localStorage immediately so there is zero flicker on tab re-open
    function tryInstantSessionRestore() {
        try {
            const raw1 = localStorage.getItem('circuitflow_supabase_auth');
            const defaultKey = window.getSupabaseDefaultStorageKey ? window.getSupabaseDefaultStorageKey() : '';
            const raw2 = defaultKey ? localStorage.getItem(defaultKey) : null;
            const cached = raw1 || raw2;
            if (cached) {
                const parsed = JSON.parse(cached);
                const user = parsed?.user || parsed?.currentSession?.user;
                if (user && user.email) {
                    currentUser = user;
                    updateHeaderUI(user);
                }
            }
        } catch (_) {}
    }

    // Run instant cache restore synchronously so inline page scripts see currentUser immediately
    tryInstantSessionRestore();

    /* ─────────────────── DOM references ────────────────── */
    function getElements() {
        return {
            signInBtns:        document.querySelectorAll('#auth-sign-in-btn, .auth-sign-in-btn, [data-auth-action="signin"]'),
            userMenuBtns:      document.querySelectorAll('#auth-user-menu-btn, .auth-user-menu'),
            userMenuDropdown:  document.getElementById('auth-user-dropdown'),
            userEmailDisplays: document.querySelectorAll('#auth-user-email, .auth-user-email'),
            userInitials:      document.querySelectorAll('#auth-user-initials, .auth-user-initials'),
            navProjectsLinks:  document.querySelectorAll('#nav-link-projects, .auth-nav-projects'),
            signedInOnlyEls:   document.querySelectorAll('.auth-signed-in-only'),
            logoutBtns:        document.querySelectorAll('#auth-logout-btn, .auth-logout-btn'),
            profileModalBtns:  document.querySelectorAll('#auth-view-profile-btn, .auth-view-profile-btn'),
            
            // Auth Modal
            authModal:         document.getElementById('auth-modal'),
            authModalClose:    document.getElementById('auth-modal-close'),
            authTabSignIn:     document.getElementById('auth-tab-signin'),
            authTabSignUp:     document.getElementById('auth-tab-signup'),
            authFormSignIn:    document.getElementById('auth-form-signin'),
            authFormSignUp:    document.getElementById('auth-form-signup'),
            authError:         document.getElementById('auth-error'),
            authSuccess:       document.getElementById('auth-success'),

            // Profile Modal
            profileModal:      document.getElementById('auth-profile-modal'),
            profileModalClose: document.getElementById('auth-profile-modal-close')
        };
    }

    /* ─────────────── 5 Vector Avatars Fallback ─────────────── */
    const LOCAL_DEFAULT_AVATARS = {
        'avatar-chip': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%"><defs><linearGradient id="cf-chip-g-auth" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#10b981"/><stop offset="100%" stop-color="#047857"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(#cf-chip-g-auth)"/><rect x="28" y="28" width="44" height="44" rx="8" fill="#ffffff" fill-opacity="0.15" stroke="#ffffff" stroke-width="3"/><rect x="38" y="38" width="24" height="24" rx="4" fill="#ffffff"/><path d="M40 20v8M50 20v8M60 20v8M40 72v8M50 72v8M60 72v8M20 40h8M20 50h8M20 60h8M72 40h8M72 50h8M72 60h8" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/></svg>`,

        'avatar-gate': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%"><defs><linearGradient id="cf-gate-g-auth" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#06b6d4"/><stop offset="100%" stop-color="#0e7490"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(#cf-gate-g-auth)"/><path d="M32 30h16c14 0 24 9 24 20s-10 20-24 20h-16z" fill="#ffffff" fill-opacity="0.2" stroke="#ffffff" stroke-width="3.5" stroke-linejoin="round"/><path d="M18 39h14M18 61h14M72 50h14" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/><circle cx="72" cy="50" r="3.5" fill="#ffffff"/></svg>`,

        'avatar-bot': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%"><defs><linearGradient id="cf-bot-g-auth" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#8b5cf6"/><stop offset="100%" stop-color="#6d28d9"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(#cf-bot-g-auth)"/><line x1="50" y1="18" x2="50" y2="28" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="18" r="4" fill="#ffffff"/><rect x="25" y="28" width="50" height="44" rx="12" fill="#ffffff" fill-opacity="0.2" stroke="#ffffff" stroke-width="3.5"/><rect x="33" y="40" width="34" height="12" rx="6" fill="#ffffff"/><circle cx="42" cy="46" r="2.5" fill="#6d28d9"/><circle cx="58" cy="46" r="2.5" fill="#6d28d9"/><line x1="39" y1="61" x2="61" y2="61" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/><rect x="20" y="42" width="5" height="14" rx="2.5" fill="#ffffff"/><rect x="75" y="42" width="5" height="14" rx="2.5" fill="#ffffff"/></svg>`,

        'avatar-voltage': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%"><defs><linearGradient id="cf-volt-g-auth" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(#cf-volt-g-auth)"/><circle cx="50" cy="50" r="34" fill="#ffffff" fill-opacity="0.15" stroke="#ffffff" stroke-width="2" stroke-dasharray="4 4"/><path d="M54 22L32 52h18l-6 26 26-34H52l6-22z" fill="#ffffff" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/></svg>`,

        'avatar-atom': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%"><defs><linearGradient id="cf-atom-g-auth" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(#cf-atom-g-auth)"/><ellipse cx="50" cy="50" rx="36" ry="14" fill="none" stroke="#ffffff" stroke-width="3" transform="rotate(30 50 50)"/><ellipse cx="50" cy="50" rx="36" ry="14" fill="none" stroke="#ffffff" stroke-width="3" transform="rotate(-30 50 50)"/><circle cx="50" cy="50" r="7.5" fill="#ffffff"/><circle cx="78" cy="36" r="3.5" fill="#ffffff"/><circle cx="22" cy="64" r="3.5" fill="#ffffff"/></svg>`
    };

    function updateElementAvatar(el, avatarUrl, initial, color) {
        if (!el) return;
        const svgs = window.DEFAULT_AVATAR_SVGS || LOCAL_DEFAULT_AVATARS;
        const svg = (avatarUrl && svgs) ? svgs[avatarUrl] : null;

        if (svg) {
            el.innerHTML = svg;
            el.style.backgroundColor = 'transparent';
        } else if (avatarUrl && (avatarUrl.startsWith('http://') || avatarUrl.startsWith('https://') || avatarUrl.startsWith('data:image/'))) {
            el.innerHTML = `<img src="${avatarUrl}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;" onerror="this.remove();">`;
            el.style.backgroundColor = 'transparent';
        } else {
            el.textContent = initial || 'U';
            if (color) el.style.backgroundColor = color;
        }
    }

    /* ────────────────── Modern Dropdown Renderer ────────────────── */
    function renderUserDropdown(user) {
        const dropdown = document.getElementById('auth-user-dropdown');
        if (!dropdown || !user) return;

        const isInsidePages = window.location.pathname.includes('/pages/') || window.location.pathname.includes('\\pages\\');
        const profileHref = isInsidePages ? 'user-profile.html' : 'pages/user-profile.html';
        const projectsHref = isInsidePages ? 'projects.html' : 'pages/projects.html';
        const simHref = isInsidePages ? 'simulator.html' : 'pages/simulator.html';
        const settingsHref = isInsidePages ? 'settings.html' : 'pages/settings.html';

        const email = user.email || 'user@example.com';
        const currentTheme = localStorage.getItem('circuitflow_theme') || 'light';

        dropdown.innerHTML = `
            <div class="auth-dropdown-inner">
                <!-- 1. User Header / Profile -->
                <a href="${profileHref}" class="auth-menu-row auth-menu-user" title="${email}">
                    <svg class="auth-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                        <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                    <span class="auth-menu-text auth-menu-email">${email}</span>
                </a>

                <!-- 2. Settings (Security & Preferences) -->
                <a href="${settingsHref}" class="auth-menu-row" id="auth-dropdown-settings" title="Settings">
                    <svg class="auth-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <circle cx="12" cy="12" r="3"></circle>
                        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                    </svg>
                    <span class="auth-menu-text" style="font-weight:600;">Settings</span>
                </a>
                <div class="auth-sub-items-group">
                    <a href="${settingsHref}?tab=security" class="auth-menu-row auth-sub-item" id="auth-dropdown-security">
                        <svg class="auth-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                        </svg>
                        <span class="auth-menu-text">Security</span>
                    </a>
                    <a href="${settingsHref}?tab=preferences" class="auth-menu-row auth-sub-item" id="auth-dropdown-preferences">
                        <svg class="auth-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <circle cx="12" cy="12" r="3"></circle>
                            <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"></path>
                        </svg>
                        <span class="auth-menu-text">Preferences</span>
                    </a>
                </div>

                <!-- 3. All Projects -->
                <a href="${projectsHref}" class="auth-menu-row" id="auth-dropdown-projects">
                    <svg class="auth-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                        <polyline points="2 17 12 22 22 17"></polyline>
                        <polyline points="2 12 12 17 22 12"></polyline>
                    </svg>
                    <span class="auth-menu-text">All Projects</span>
                </a>

                <!-- 4. Open Simulator -->
                <a href="${simHref}" class="auth-menu-row" id="auth-dropdown-simulator">
                    <svg class="auth-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <rect x="4" y="4" width="16" height="16" rx="2" ry="2"></rect>
                        <rect x="9" y="9" width="6" height="6"></rect>
                        <line x1="9" y1="1" x2="9" y2="4"></line>
                        <line x1="15" y1="1" x2="15" y2="4"></line>
                        <line x1="9" y1="20" x2="9" y2="23"></line>
                        <line x1="15" y1="20" x2="15" y2="23"></line>
                        <line x1="20" y1="9" x2="23" y2="9"></line>
                        <line x1="20" y1="14" x2="23" y2="14"></line>
                        <line x1="1" y1="9" x2="4" y2="9"></line>
                        <line x1="1" y1="14" x2="4" y2="14"></line>
                    </svg>
                    <span class="auth-menu-text">Open Simulator</span>
                </a>

                <!-- 5. Theme Section -->
                <div class="auth-menu-section-title">Theme</div>

                <button type="button" class="auth-menu-row auth-menu-theme-btn" data-theme-val="system">
                    <span class="auth-theme-bullet">${currentTheme === 'system' ? '●' : ''}</span>
                    <span class="auth-menu-text">System</span>
                </button>
                <button type="button" class="auth-menu-row auth-menu-theme-btn" data-theme-val="dark">
                    <span class="auth-theme-bullet">${currentTheme === 'dark' ? '●' : ''}</span>
                    <span class="auth-menu-text">Dark</span>
                </button>
                <button type="button" class="auth-menu-row auth-menu-theme-btn" data-theme-val="light">
                    <span class="auth-theme-bullet">${currentTheme === 'light' ? '●' : ''}</span>
                    <span class="auth-menu-text">Light</span>
                </button>

                <div class="auth-dropdown-divider"></div>

                <!-- 6. Sign out -->
                <button type="button" class="auth-menu-row auth-menu-logout" id="auth-dropdown-logout-btn">
                    <svg class="auth-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                        <polyline points="16 17 21 12 16 7"></polyline>
                        <line x1="21" y1="12" x2="9" y2="12"></line>
                    </svg>
                    <span class="auth-menu-text">Sign out</span>
                </button>
            </div>
        `;

        // Wire Theme Buttons
        dropdown.querySelectorAll('.auth-menu-theme-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const themeVal = btn.dataset.themeVal;
                if (window.setCircuitFlowTheme) {
                    window.setCircuitFlowTheme(themeVal);
                } else {
                    let eff = themeVal;
                    if (themeVal === 'system') {
                        eff = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
                    }
                    const isDark = eff === 'dark';
                    document.documentElement.setAttribute('data-theme', eff);
                    document.documentElement.classList.toggle('dark', isDark);
                    try {
                        localStorage.setItem('circuitflow_theme', themeVal);
                        localStorage.setItem('circuitflow_sim_theme', themeVal);
                    } catch (_) {}
                    if (typeof window.applySimTheme === 'function') {
                        window.applySimTheme(eff);
                    }
                }

                // Update bullets live across all theme options
                dropdown.querySelectorAll('.auth-menu-theme-btn').forEach(b => {
                    const bullet = b.querySelector('.auth-theme-bullet');
                    if (bullet) bullet.textContent = (b.dataset.themeVal === themeVal) ? '●' : '';
                });
            });
        });

        // Wire Settings & Sub-Settings navigation (supports both .html and Cloudflare Pages pretty URLs)
        const isSettingsPage = /\/settings(\.html)?$/i.test(window.location.pathname);
        if (isSettingsPage) {
            dropdown.querySelector('#auth-dropdown-settings')?.addEventListener('click', () => {
                dropdown.classList.add('hidden');
            });
            dropdown.querySelector('#auth-dropdown-security')?.addEventListener('click', (e) => {
                e.preventDefault();
                dropdown.classList.add('hidden');
                if (typeof window.switchSettingsTab === 'function') {
                    window.switchSettingsTab('security');
                }
            });
            dropdown.querySelector('#auth-dropdown-preferences')?.addEventListener('click', (e) => {
                e.preventDefault();
                dropdown.classList.add('hidden');
                if (typeof window.switchSettingsTab === 'function') {
                    window.switchSettingsTab('preferences');
                }
            });
        }

        // Wire Sign Out button
        const logoutBtn = dropdown.querySelector('#auth-dropdown-logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                handleLogout();
            });
        }
    }

    /* ─────────────────── UI State Toggle ───────────────── */
    function updateHeaderUI(user) {
        currentUser = user;
        const els = getElements();

        const guestThemeBtn = document.getElementById('cf-guest-theme-switcher');

        if (user) {
            // User is signed in: REMOVE / HIDE sign in buttons & guest-only theme pill
            els.signInBtns.forEach(btn => {
                btn.classList.add('hidden');
                btn.style.setProperty('display', 'none', 'important');
            });
            if (guestThemeBtn) {
                guestThemeBtn.classList.add('hidden');
                guestThemeBtn.style.setProperty('display', 'none', 'important');
            }

            // Show user profile button & dropdown
            els.userMenuBtns.forEach(el => {
                el.classList.remove('hidden');
                el.style.removeProperty('display');
            });

            // Show "My Projects" & signed-in-only controls
            els.navProjectsLinks.forEach(link => {
                link.classList.remove('hidden');
                link.style.removeProperty('display');
            });
            els.signedInOnlyEls.forEach(el => {
                el.classList.remove('hidden');
                el.style.removeProperty('display');
            });

            // Display email and initials/avatar
            const email = user.email || '';
            const initial = (email.charAt(0) || 'U').toUpperCase();
            const avatarUrl = user.user_metadata?.avatar_url || localStorage.getItem('circuitflow_avatar_url') || null;
            const avatarColor = user.user_metadata?.avatar_color || localStorage.getItem('circuitflow_avatar_color') || '#10b981';

            els.userEmailDisplays.forEach(el => el.textContent = email);
            els.userInitials.forEach(el => {
                updateElementAvatar(el, avatarUrl, initial, avatarColor);
            });

            // Render modern dropdown menu
            renderUserDropdown(user);

            // Populate profile modal fields if present
            const profEmail = document.getElementById('profile-modal-email');
            const profId = document.getElementById('profile-modal-id');
            const profInitial = document.getElementById('profile-modal-initial');
            if (profEmail) profEmail.textContent = email;
            if (profId) profId.textContent = user.id ? user.id.substring(0, 18) + '...' : '—';
            if (profInitial) {
                updateElementAvatar(profInitial, avatarUrl, initial, avatarColor);
            }

        } else {
            // User is signed out: SHOW sign in button & guest theme switcher
            els.signInBtns.forEach(btn => {
                btn.classList.remove('hidden');
                btn.style.removeProperty('display');
            });
            if (guestThemeBtn) {
                guestThemeBtn.classList.remove('hidden');
                guestThemeBtn.style.removeProperty('display');
            }

            // Hide user profile menu & navbar projects link
            els.userMenuBtns.forEach(el => {
                el.classList.add('hidden');
                el.style.setProperty('display', 'none', 'important');
            });
            els.navProjectsLinks.forEach(link => {
                link.classList.add('hidden');
                link.style.setProperty('display', 'none', 'important');
            });
            els.signedInOnlyEls.forEach(el => {
                el.classList.add('hidden');
                el.style.setProperty('display', 'none', 'important');
            });

            if (els.userMenuDropdown) {
                els.userMenuDropdown.classList.add('hidden');
                els.userMenuDropdown.style.setProperty('display', 'none', 'important');
            }
        }
    }

    /* ─────────────────── Modal Controls ────────────────── */
    function openAuthModal(tab) {
        const els = getElements();
        clearMessages();
        if (els.authModal) {
            els.authModal.classList.remove('hidden');
            switchAuthTab(tab || 'signin');
        }
    }

    function closeAuthModal() {
        const els = getElements();
        if (els.authModal) els.authModal.classList.add('hidden');
    }

    function switchAuthTab(tab) {
        const els = getElements();
        clearMessages();
        if (tab === 'signup') {
            els.authTabSignUp?.classList.add('active');
            els.authTabSignIn?.classList.remove('active');
            els.authFormSignIn?.classList.add('hidden');
            els.authFormSignUp?.classList.remove('hidden');
        } else {
            els.authTabSignIn?.classList.add('active');
            els.authTabSignUp?.classList.remove('active');
            els.authFormSignIn?.classList.remove('hidden');
            els.authFormSignUp?.classList.add('hidden');
        }
    }

    function showAuthError(msg) {
        const els = getElements();
        if (!els.authError) return;
        els.authError.textContent = msg;
        els.authError.classList.remove('hidden');
        els.authSuccess?.classList.add('hidden');
    }

    function showAuthSuccess(msg) {
        const els = getElements();
        if (!els.authSuccess) return;
        els.authSuccess.textContent = msg;
        els.authSuccess.classList.remove('hidden');
        els.authError?.classList.add('hidden');
    }

    function clearMessages() {
        const els = getElements();
        els.authError?.classList.add('hidden');
        els.authSuccess?.classList.add('hidden');
    }

    /* ─────────────────── Settings Modal (Security & Preferences) ─────────────────── */
    function openSettingsModal(tab = 'preferences') {
        const els = getElements();
        if (els.userMenuDropdown) els.userMenuDropdown.classList.add('hidden');

        let modal = document.getElementById('auth-settings-modal');
        if (!modal) {
            modal = createDynamicSettingsModal();
        }

        modal.classList.remove('hidden');
        switchSettingsTab(tab);
        syncSettingsModalState();
    }

    function closeSettingsModal() {
        const modal = document.getElementById('auth-settings-modal');
        if (modal) modal.classList.add('hidden');
    }

    function switchSettingsTab(tab) {
        const tabSecurity = document.getElementById('tab-btn-security');
        const tabPrefs = document.getElementById('tab-btn-preferences');
        const paneSecurity = document.getElementById('settings-pane-security');
        const panePrefs = document.getElementById('settings-pane-preferences');

        if (tab === 'security') {
            tabSecurity?.classList.add('active');
            tabPrefs?.classList.remove('active');
            paneSecurity?.classList.remove('hidden');
            panePrefs?.classList.add('hidden');
        } else {
            tabPrefs?.classList.add('active');
            tabSecurity?.classList.remove('active');
            panePrefs?.classList.remove('hidden');
            paneSecurity?.classList.add('hidden');
        }
    }

    function syncSettingsModalState() {
        const emailEl = document.getElementById('settings-current-email');
        if (emailEl) {
            emailEl.textContent = currentUser?.email || '—';
        }

        const currentTheme = localStorage.getItem('circuitflow_theme') || 'light';
        document.querySelectorAll('#settings-theme-cards .theme-card').forEach(card => {
            card.classList.toggle('active', card.dataset.themeVal === currentTheme);
        });

        const currentGrid = localStorage.getItem('circuitflow_canvas_grid') || 'dots';
        document.querySelectorAll('#settings-grid-cards .grid-card').forEach(card => {
            card.classList.toggle('active', card.dataset.gridVal === currentGrid);
        });

        const emailStatus = document.getElementById('settings-email-status');
        const passStatus = document.getElementById('settings-password-status');
        if (emailStatus) emailStatus.classList.add('hidden');
        if (passStatus) passStatus.classList.add('hidden');
    }

    function createDynamicSettingsModal() {
        let modal = document.getElementById('auth-settings-modal');
        if (modal) return modal;

        modal = document.createElement('div');
        modal.id = 'auth-settings-modal';
        modal.className = 'auth-modal-overlay hidden';

        const email = currentUser?.email || '—';

        modal.innerHTML = `
            <div class="settings-modal-card">
                <div class="settings-modal-header">
                    <div class="settings-modal-title-row">
                        <div class="settings-modal-icon">
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <circle cx="12" cy="12" r="3"></circle>
                                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                            </svg>
                        </div>
                        <div>
                            <h3>Settings</h3>
                            <p class="settings-modal-subtitle">Manage security credentials and simulator preferences</p>
                        </div>
                    </div>
                    <button class="close-btn" id="settings-modal-close">&times;</button>
                </div>

                <div class="settings-nav-tabs">
                    <button type="button" class="settings-tab-btn" data-tab="security" id="tab-btn-security">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                        </svg>
                        <span>Security</span>
                    </button>
                    <button type="button" class="settings-tab-btn active" data-tab="preferences" id="tab-btn-preferences">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="12" cy="12" r="3"></circle>
                            <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"></path>
                        </svg>
                        <span>Preferences</span>
                    </button>
                </div>

                <div class="settings-modal-body">
                    <!-- Pane 1: Security -->
                    <div class="settings-pane hidden" id="settings-pane-security">
                        <div class="settings-card-box">
                            <div class="settings-row-label">
                                <span class="label-title">Connected Email</span>
                                <span class="label-val" id="settings-current-email">${email}</span>
                            </div>
                            <div class="settings-row-label">
                                <span class="label-title">Account Status</span>
                                <span class="label-val" style="color:var(--accent, #10b981);font-weight:600;">Active User</span>
                            </div>
                        </div>

                        <!-- Change Email -->
                        <div class="settings-section">
                            <h4 class="settings-section-title">Change Email Address</h4>
                            <p class="settings-section-desc">Enter your new email address. A confirmation link may be sent to finalize.</p>
                            <form id="form-change-email" class="settings-form">
                                <div class="settings-input-group">
                                    <input type="email" id="settings-new-email" placeholder="New email address" required autocomplete="email">
                                    <button type="submit" class="btn btn-primary" id="btn-submit-change-email">Update Email</button>
                                </div>
                                <div id="settings-email-status" class="settings-status-msg hidden"></div>
                            </form>
                        </div>

                        <div class="settings-divider"></div>

                        <!-- Change Password -->
                        <div class="settings-section">
                            <h4 class="settings-section-title">Change Password</h4>
                            <p class="settings-section-desc">Verify your current password and create a new secure password (minimum 6 characters).</p>
                            <form id="form-change-password" class="settings-form">
                                <div class="settings-input-group" style="margin-bottom:0.65rem;">
                                    <input type="password" id="settings-current-password" placeholder="Current password" required autocomplete="current-password">
                                </div>
                                <div class="form-row-2">
                                    <input type="password" id="settings-new-password" placeholder="New password" minlength="6" required autocomplete="new-password">
                                    <input type="password" id="settings-confirm-password" placeholder="Confirm new password" minlength="6" required autocomplete="new-password">
                                </div>
                                <div style="display:flex;justify-content:flex-end;margin-top:0.75rem;">
                                    <button type="submit" class="btn btn-primary" id="btn-submit-change-password">Change Password</button>
                                </div>
                                <div id="settings-password-status" class="settings-status-msg hidden"></div>
                            </form>
                        </div>
                    </div>

                    <!-- Pane 2: Preferences -->
                    <div class="settings-pane" id="settings-pane-preferences">
                        <!-- Theme -->
                        <div class="settings-section">
                            <h4 class="settings-section-title">Interface Theme</h4>
                            <p class="settings-section-desc">Choose between System, Dark, or Light themes across Circuitify.</p>
                            <div class="theme-options-cards" id="settings-theme-cards">
                                <div class="theme-card" data-theme-val="system">
                                    <div class="theme-card-preview theme-preview-system">
                                        <div class="half-light"></div>
                                        <div class="half-dark"></div>
                                    </div>
                                    <div class="theme-card-info">
                                        <div class="theme-card-name">System</div>
                                        <div class="theme-card-sub">Follows OS</div>
                                    </div>
                                    <span class="theme-card-check">✓</span>
                                </div>
                                <div class="theme-card" data-theme-val="dark">
                                    <div class="theme-card-preview theme-preview-dark"></div>
                                    <div class="theme-card-info">
                                        <div class="theme-card-name">Dark</div>
                                        <div class="theme-card-sub">Dark charcoal</div>
                                    </div>
                                    <span class="theme-card-check">✓</span>
                                </div>
                                <div class="theme-card" data-theme-val="light">
                                    <div class="theme-card-preview theme-preview-light"></div>
                                    <div class="theme-card-info">
                                        <div class="theme-card-name">Light</div>
                                        <div class="theme-card-sub">Clean white</div>
                                    </div>
                                    <span class="theme-card-check">✓</span>
                                </div>
                            </div>
                        </div>

                        <div class="settings-divider"></div>

                        <!-- Simulator Canvas Grid -->
                        <div class="settings-section">
                            <h4 class="settings-section-title">Simulator Canvas Grid</h4>
                            <p class="settings-section-desc">Switch the simulator workspace canvas into your preferred background style.</p>
                            <div class="grid-options-cards" id="settings-grid-cards">
                                <!-- 1. Dots Grid -->
                                <div class="grid-card" data-grid-val="dots">
                                    <div class="grid-card-preview">
                                        <svg width="100%" height="38" viewBox="0 0 100 38" class="grid-card-svg">
                                            <circle cx="15" cy="10" r="1.5" fill="currentColor"/>
                                            <circle cx="35" cy="10" r="1.5" fill="currentColor"/>
                                            <circle cx="55" cy="10" r="1.5" fill="currentColor"/>
                                            <circle cx="75" cy="10" r="1.5" fill="currentColor"/>
                                            <circle cx="15" cy="20" r="1.5" fill="currentColor"/>
                                            <circle cx="35" cy="20" r="1.5" fill="currentColor"/>
                                            <circle cx="55" cy="20" r="1.5" fill="currentColor"/>
                                            <circle cx="75" cy="20" r="1.5" fill="currentColor"/>
                                            <circle cx="15" cy="30" r="1.5" fill="currentColor"/>
                                            <circle cx="35" cy="30" r="1.5" fill="currentColor"/>
                                            <circle cx="55" cy="30" r="1.5" fill="currentColor"/>
                                            <circle cx="75" cy="30" r="1.5" fill="currentColor"/>
                                        </svg>
                                    </div>
                                    <div class="grid-card-info">
                                        <div class="grid-card-name">Dots Grid</div>
                                        <div class="grid-card-sub">Subtle alignment points</div>
                                    </div>
                                    <span class="grid-card-check">✓</span>
                                </div>

                                <!-- 2. Graph Paper Grid -->
                                <div class="grid-card" data-grid-val="graph">
                                    <div class="grid-card-preview">
                                        <svg width="100%" height="38" viewBox="0 0 100 38" class="grid-card-svg">
                                            <path d="M0 10h100M0 20h100M0 30h100M20 0v38M40 0v38M60 0v38M80 0v38" stroke="currentColor" stroke-width="0.8" fill="none"/>
                                        </svg>
                                    </div>
                                    <div class="grid-card-info">
                                        <div class="grid-card-name">Graph Paper</div>
                                        <div class="grid-card-sub">Coordinate graph lines</div>
                                    </div>
                                    <span class="grid-card-check">✓</span>
                                </div>

                                <!-- 3. United Table Grid -->
                                <div class="grid-card" data-grid-val="table">
                                    <div class="grid-card-preview">
                                        <svg width="100%" height="38" viewBox="0 0 100 38" class="grid-card-svg">
                                            <path d="M0 7h100M0 14h100M0 21h100M0 28h100M0 35h100M14 0v38M28 0v38M42 0v38M56 0v38M70 0v38M84 0v38" stroke="currentColor" stroke-width="0.5" stroke-opacity="0.5" fill="none"/>
                                            <path d="M0 21h100M56 0v38" stroke="currentColor" stroke-width="1.3" fill="none"/>
                                        </svg>
                                    </div>
                                    <div class="grid-card-info">
                                        <div class="grid-card-name">United Table Grid</div>
                                        <div class="grid-card-sub">Table cells with major guides</div>
                                    </div>
                                    <span class="grid-card-check">✓</span>
                                </div>

                                <!-- 4. Clean Blank -->
                                <div class="grid-card" data-grid-val="blank">
                                    <div class="grid-card-preview" style="display:flex;align-items:center;justify-content:center;">
                                        <span style="font-size:0.7rem;opacity:0.6;">Clean Canvas</span>
                                    </div>
                                    <div class="grid-card-info">
                                        <div class="grid-card-name">Blank Canvas</div>
                                        <div class="grid-card-sub">Minimal without grid</div>
                                    </div>
                                    <span class="grid-card-check">✓</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Bind Close
        modal.querySelector('#settings-modal-close').addEventListener('click', closeSettingsModal);
        modal.addEventListener('click', (e) => { if (e.target === modal) closeSettingsModal(); });

        // Bind Nav Tabs
        modal.querySelector('#tab-btn-security').addEventListener('click', () => switchSettingsTab('security'));
        modal.querySelector('#tab-btn-preferences').addEventListener('click', () => switchSettingsTab('preferences'));

        // Bind Change Email Form
        const formEmail = modal.querySelector('#form-change-email');
        formEmail.addEventListener('submit', async (e) => {
            e.preventDefault();
            const newEmail = modal.querySelector('#settings-new-email').value.trim();
            const statusEl = modal.querySelector('#settings-email-status');
            const submitBtn = modal.querySelector('#btn-submit-change-email');

            if (!newEmail) return;
            if (newEmail.toLowerCase() === currentUser?.email?.toLowerCase()) {
                statusEl.textContent = 'This is already your current email address.';
                statusEl.className = 'settings-status-msg settings-status-error';
                statusEl.classList.remove('hidden');
                return;
            }

            submitBtn.disabled = true;
            submitBtn.textContent = 'Updating...';
            statusEl.classList.add('hidden');

            const client = getClient();
            try {
                const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
                const confirmUrl = window.location.origin + (isLocal ? '/pages/confirm.html' : '/pages/confirm');
                const { data, error } = await client.auth.updateUser(
                    { email: newEmail },
                    { emailRedirectTo: confirmUrl }
                );
                if (error) {
                    statusEl.textContent = error.message;
                    statusEl.className = 'settings-status-msg settings-status-error';
                    statusEl.classList.remove('hidden');
                } else {
                    statusEl.textContent = 'Confirmation link sent to your new email! Please check your inbox to confirm the update.';
                    statusEl.className = 'settings-status-msg settings-status-success';
                    statusEl.classList.remove('hidden');
                    modal.querySelector('#settings-new-email').value = '';
                    showToast('Confirmation email sent!', 'success');
                }
            } catch (err) {
                statusEl.textContent = err.message || 'Failed to update email.';
                statusEl.className = 'settings-status-msg settings-status-error';
                statusEl.classList.remove('hidden');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Update Email';
            }
        });

        // Bind Change Password Form
        const formPass = modal.querySelector('#form-change-password');
        formPass.addEventListener('submit', async (e) => {
            e.preventDefault();
            const currentPass = modal.querySelector('#settings-current-password')?.value;
            const newPass = modal.querySelector('#settings-new-password').value;
            const confirmPass = modal.querySelector('#settings-confirm-password').value;
            const statusEl = modal.querySelector('#settings-password-status');
            const submitBtn = modal.querySelector('#btn-submit-change-password');

            if (!currentPass) {
                statusEl.textContent = 'Please enter your current password.';
                statusEl.className = 'settings-status-msg settings-status-error';
                statusEl.classList.remove('hidden');
                return;
            }
            if (newPass.length < 6) {
                statusEl.textContent = 'New password must be at least 6 characters.';
                statusEl.className = 'settings-status-msg settings-status-error';
                statusEl.classList.remove('hidden');
                return;
            }
            if (newPass !== confirmPass) {
                statusEl.textContent = 'New passwords do not match.';
                statusEl.className = 'settings-status-msg settings-status-error';
                statusEl.classList.remove('hidden');
                return;
            }
            if (newPass === currentPass) {
                statusEl.textContent = 'New password must be different from your current password.';
                statusEl.className = 'settings-status-msg settings-status-error';
                statusEl.classList.remove('hidden');
                return;
            }

            submitBtn.disabled = true;
            submitBtn.textContent = 'Verifying...';
            statusEl.classList.add('hidden');

            const client = getClient();
            try {
                const { data: userData } = await client.auth.getUser();
                const userEmail = userData?.user?.email || currentUser?.email;
                if (!userEmail) {
                    statusEl.textContent = 'Unable to verify your account email. Please sign in again.';
                    statusEl.className = 'settings-status-msg settings-status-error';
                    statusEl.classList.remove('hidden');
                    return;
                }

                const { error: verifyError } = await client.auth.signInWithPassword({
                    email: userEmail,
                    password: currentPass
                });
                if (verifyError) {
                    statusEl.textContent = /invalid login credentials/i.test(verifyError.message)
                        ? 'Current password is incorrect.'
                        : verifyError.message;
                    statusEl.className = 'settings-status-msg settings-status-error';
                    statusEl.classList.remove('hidden');
                    return;
                }

                submitBtn.textContent = 'Updating...';
                const { error } = await client.auth.updateUser({ password: newPass });
                if (error) {
                    statusEl.textContent = error.message;
                    statusEl.className = 'settings-status-msg settings-status-error';
                    statusEl.classList.remove('hidden');
                } else {
                    statusEl.textContent = 'Password updated successfully!';
                    statusEl.className = 'settings-status-msg settings-status-success';
                    statusEl.classList.remove('hidden');
                    if (modal.querySelector('#settings-current-password')) {
                        modal.querySelector('#settings-current-password').value = '';
                    }
                    modal.querySelector('#settings-new-password').value = '';
                    modal.querySelector('#settings-confirm-password').value = '';
                    showToast('Password updated successfully!', 'success');
                }
            } catch (err) {
                statusEl.textContent = err.message || 'Failed to update password.';
                statusEl.className = 'settings-status-msg settings-status-error';
                statusEl.classList.remove('hidden');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Change Password';
            }
        });

        // Bind Theme Cards
        modal.querySelectorAll('#settings-theme-cards .theme-card').forEach(card => {
            card.addEventListener('click', () => {
                const themeVal = card.dataset.themeVal;
                if (window.setCircuitFlowTheme) {
                    window.setCircuitFlowTheme(themeVal);
                }
                modal.querySelectorAll('#settings-theme-cards .theme-card').forEach(c => {
                    c.classList.toggle('active', c.dataset.themeVal === themeVal);
                });
                const dropdown = document.getElementById('auth-user-dropdown');
                if (dropdown) {
                    dropdown.querySelectorAll('.auth-menu-theme-btn').forEach(b => {
                        const bullet = b.querySelector('.auth-theme-bullet');
                        if (bullet) bullet.textContent = (b.dataset.themeVal === themeVal) ? '●' : '';
                    });
                }
            });
        });

        // Bind Grid Cards (Simulator Canvas)
        modal.querySelectorAll('#settings-grid-cards .grid-card').forEach(card => {
            card.addEventListener('click', () => {
                const gridVal = card.dataset.gridVal;
                if (window.setCircuitFlowCanvasGrid) {
                    window.setCircuitFlowCanvasGrid(gridVal);
                } else if (window.setSimulatorGridStyle) {
                    window.setSimulatorGridStyle(gridVal);
                } else {
                    try { localStorage.setItem('circuitflow_canvas_grid', gridVal); } catch (_) {}
                }

                modal.querySelectorAll('#settings-grid-cards .grid-card').forEach(c => {
                    c.classList.toggle('active', c.dataset.gridVal === gridVal);
                });

                showToast(`Canvas style set to ${card.querySelector('.grid-card-name')?.textContent || gridVal}`, 'info');
            });
        });

        return modal;
    }

    /* ─────────────────── Profile Modal ─────────────────── */
    function openProfileModal() {
        const els = getElements();
        if (els.userMenuDropdown) els.userMenuDropdown.classList.add('hidden');
        if (els.profileModal) {
            els.profileModal.classList.remove('hidden');
        } else {
            // If page doesn't have profile modal yet, create it dynamically
            createDynamicProfileModal();
        }
    }

    function closeProfileModal() {
        const modal = document.getElementById('auth-profile-modal');
        if (modal) modal.classList.add('hidden');
    }

    function createDynamicProfileModal() {
        let modal = document.getElementById('auth-profile-modal');
        if (modal) {
            modal.classList.remove('hidden');
            return;
        }

        modal = document.createElement('div');
        modal.id = 'auth-profile-modal';
        modal.className = 'auth-modal-overlay';
        const email = currentUser?.email || 'user@example.com';
        const initial = email.charAt(0).toUpperCase();
        const uid = currentUser?.id || '—';

        modal.innerHTML = `
            <div class="profile-modal-card">
                <button class="close-btn" id="auth-profile-modal-close">&times;</button>
                <div class="profile-badge-row">
                    <div class="profile-badge-avatar">${initial}</div>
                    <div>
                        <h3 style="font-size:1.1rem;font-weight:700;">Account Profile</h3>
                        <p style="font-size:0.8rem;color:var(--text-muted);word-break:break-all;">${email}</p>
                    </div>
                </div>
                <div class="profile-info-group">
                    <div class="profile-info-item">
                        <span class="label">Status</span>
                        <span class="val" style="color:#10b981;">Active User</span>
                    </div>
                    <div class="profile-info-item">
                        <span class="label">User ID</span>
                        <span class="val" style="font-size:0.75rem;">${uid.substring(0, 16)}...</span>
                    </div>
                    <div class="profile-info-item">
                        <span class="label">Database Sync</span>
                        <span class="val" style="color:#10b981;">Connected (Supabase)</span>
                    </div>
                </div>
                <div style="display:flex;flex-direction:column;gap:0.75rem;">
                    <a href="${window.location.pathname.includes('/pages/') ? 'user-profile.html' : 'pages/user-profile.html'}" class="btn btn-primary" style="width:100%;text-align:center;justify-content:center;">
                        👤 Open Full Dashboard &amp; Profile
                    </a>
                    <a href="${window.location.pathname.includes('/pages/') ? 'projects.html' : 'pages/projects.html'}" class="btn btn-outline" style="width:100%;text-align:center;justify-content:center;">
                        📁 Go to My Projects
                    </a>
                    <button id="profile-modal-logout-btn" class="btn" style="width:100%;background:rgba(239,68,68,0.15);color:#f87171;border:1px solid rgba(239,68,68,0.3);">
                        Sign Out
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        modal.querySelector('#auth-profile-modal-close').addEventListener('click', closeProfileModal);
        modal.addEventListener('click', (e) => { if (e.target === modal) closeProfileModal(); });
        modal.querySelector('#profile-modal-logout-btn').addEventListener('click', () => {
            closeProfileModal();
            handleLogout();
        });
    }

    /* ─────────────────── Auth Actions ──────────────────── */
    async function handleSignIn(e) {
        if (e) e.preventDefault();
        clearMessages();
        const client = getClient();
        if (!client) { showAuthError('Supabase client not initialized.'); return; }

        const email = document.getElementById('auth-signin-email')?.value.trim();
        const password = document.getElementById('auth-signin-password')?.value;
        if (!email || !password) { showAuthError('Please fill in both email and password.'); return; }

        const submitBtn = e?.target?.querySelector('button[type="submit"]');
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Signing in...'; }

        try {
            const { data, error } = await client.auth.signInWithPassword({ email, password });
            if (error) {
                showAuthError(error.message);
                return;
            }

            updateHeaderUI(data.user);
            closeAuthModal();
            showToast('Signed in successfully!', 'success');

            // Register profile in background (non-blocking & deduplicated)
            if (window.CircuitFlowProject?.ensureStarterProject) {
                window.CircuitFlowProject.ensureStarterProject(data.user);
            } else if (window.CircuitFlowProject?.ensureUserProfile) {
                window.CircuitFlowProject.ensureUserProfile(data.user);
            }

            maybePromptProfileSetup(data.user);
        } catch (err) {
            showAuthError(err.message || 'Failed to sign in.');
        } finally {
            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Sign In'; }
        }
    }

    async function handleSignUp(e) {
        if (e) e.preventDefault();
        clearMessages();
        const client = getClient();
        if (!client) { showAuthError('Supabase client not initialized.'); return; }

        const email = document.getElementById('auth-signup-email')?.value.trim();
        const password = document.getElementById('auth-signup-password')?.value;
        const confirmPw = document.getElementById('auth-signup-confirm')?.value;

        if (!email || !password) { showAuthError('Please fill in all fields.'); return; }
        if (password !== confirmPw) { showAuthError('Passwords do not match.'); return; }
        if (password.length < 6) { showAuthError('Password must be at least 6 characters.'); return; }

        const submitBtn = e?.target?.querySelector('button[type="submit"]');
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Creating account...'; }

        try {
            const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
            const redirectUrl = window.location.origin + (isLocal ? '/pages/confirm.html' : '/pages/confirm');
            const { data, error } = await client.auth.signUp({
                email,
                password,
                options: {
                    emailRedirectTo: redirectUrl,
                    data: {
                        needs_profile_setup: true
                    }
                }
            });
            if (error) {
                showAuthError(error.message);
                return;
            }

            if (data.user && !data.session) {
                showAuthSuccess('Account created! A confirmation email has been sent. Please check your inbox and click the verification link to complete your sign-up.');
            } else {
                updateHeaderUI(data.user);
                closeAuthModal();
                showToast('Account created & signed in!', 'success');

                // Automatically register user in project table
                if (window.CircuitFlowProject?.ensureStarterProject) {
                    window.CircuitFlowProject.ensureStarterProject(data.user);
                }

                maybePromptProfileSetup(data.user);
            }
        } catch (err) {
            showAuthError(err.message || 'Account creation error.');
        } finally {
            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Create Account'; }
        }
    }

    async function handleLogout() {
        const client = getClient();
        try {
            if (client) await client.auth.signOut();
        } catch (_) {}

        try {
            localStorage.removeItem('circuitflow_supabase_auth');
            const defaultKey = window.getSupabaseDefaultStorageKey ? window.getSupabaseDefaultStorageKey() : '';
            if (defaultKey) localStorage.removeItem(defaultKey);
            localStorage.removeItem('circuitflow_avatar_url');
            localStorage.removeItem('circuitflow_avatar_color');
        } catch (_) {}

        updateHeaderUI(null);
        showToast('Signed out successfully.', 'info');

        // If on projects page, trigger reload or state update
        if (/\/projects(\.html)?$/i.test(window.location.pathname)) {
            window.location.reload();
        }
    }

    /* ─────────────── Toast notification ────────────────── */
    function showToast(message, type) {
        if (typeof window.showSimToast === 'function') {
            window.showSimToast(message, type === 'success' ? 'success' : 'info');
            return;
        }

        let container = document.getElementById('auth-toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'auth-toast-container';
            container.style.cssText = 'position:fixed;bottom:24px;right:24px;z-index:9999;display:flex;flex-direction:column;gap:8px;pointer-events:none;';
            document.body.appendChild(container);
        }
        const toast = document.createElement('div');
        toast.className = 'auth-toast auth-toast-' + (type || 'info');
        toast.textContent = message;
        container.appendChild(toast);
        setTimeout(() => { toast.classList.add('auth-toast-hide'); }, 2500);
        setTimeout(() => { toast.remove(); }, 3000);
    }

    /* ─────────────── Custom Confirmation Modal ─────────── */
    function showConfirmModal(options = {}) {
        const {
            title = 'Confirm Action',
            message = 'Are you sure you want to continue?',
            confirmText = 'Confirm',
            cancelText = 'Cancel',
            danger = false
        } = options;

        return new Promise((resolve) => {
            const existing = document.getElementById('cf-confirm-modal');
            if (existing) existing.remove();

            const overlay = document.createElement('div');
            overlay.id = 'cf-confirm-modal';
            overlay.className = 'auth-modal-overlay';

            const iconSvg = danger
                ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>`
                : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;

            overlay.innerHTML = `
                <div class="auth-modal-card confirm-modal-card ${danger ? 'danger' : ''}" role="alertdialog" aria-modal="true" aria-labelledby="cf-confirm-title">
                    <div class="confirm-header">
                        <div class="confirm-icon-badge">${iconSvg}</div>
                        <div>
                            <h3 class="confirm-title" id="cf-confirm-title"></h3>
                            <p class="confirm-message" id="cf-confirm-message"></p>
                        </div>
                    </div>
                    <div class="confirm-actions">
                        <button type="button" class="confirm-btn confirm-btn-cancel" id="cf-confirm-cancel"></button>
                        <button type="button" class="confirm-btn ${danger ? 'confirm-btn-danger' : 'confirm-btn-primary'}" id="cf-confirm-ok"></button>
                    </div>
                </div>
            `;

            overlay.querySelector('#cf-confirm-title').textContent = title;
            overlay.querySelector('#cf-confirm-message').textContent = message;
            overlay.querySelector('#cf-confirm-cancel').textContent = cancelText;
            overlay.querySelector('#cf-confirm-ok').textContent = confirmText;

            function cleanup(result) {
                document.removeEventListener('keydown', onKeyDown);
                overlay.remove();
                resolve(result);
            }

            function onKeyDown(e) {
                if (e.key === 'Escape') cleanup(false);
            }

            overlay.querySelector('#cf-confirm-cancel').addEventListener('click', () => cleanup(false));
            overlay.querySelector('#cf-confirm-ok').addEventListener('click', () => cleanup(true));
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) cleanup(false);
            });
            document.addEventListener('keydown', onKeyDown);

            document.body.appendChild(overlay);
            overlay.querySelector('#cf-confirm-cancel')?.focus();
        });
    }

    /* ─────────────── Event Wiring ──────────────────────── */
    function bindEvents() {
        const els = getElements();

        // Sign In button clicks
        els.signInBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                openAuthModal('signin');
            });
        });

        // Close auth modal
        els.authModalClose?.addEventListener('click', closeAuthModal);
        els.authModal?.addEventListener('click', (e) => {
            if (e.target === els.authModal) closeAuthModal();
        });

        // Switch tabs in auth modal
        els.authTabSignIn?.addEventListener('click', () => switchAuthTab('signin'));
        els.authTabSignUp?.addEventListener('click', () => switchAuthTab('signup'));

        // Form submits
        els.authFormSignIn?.addEventListener('submit', handleSignIn);
        els.authFormSignUp?.addEventListener('submit', handleSignUp);

        // Sign Out clicks
        els.logoutBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                handleLogout();
            });
        });

        // Avatar menu toggle
        els.userMenuBtns.forEach(menu => {
            menu.addEventListener('click', (e) => {
                e.stopPropagation();
                els.userMenuDropdown?.classList.toggle('hidden');
            });
        });

        // Profile Modal button
        els.profileModalBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                if (btn.tagName === 'A' && btn.getAttribute('href') && !btn.getAttribute('href').startsWith('#')) {
                    return; // Normal link navigation to dedicated page
                }
                e.preventDefault();
                openProfileModal();
            });
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (els.userMenuDropdown && !els.userMenuDropdown.classList.contains('hidden')) {
                let insideMenu = false;
                els.userMenuBtns.forEach(m => { if (m.contains(e.target)) insideMenu = true; });
                if (!insideMenu && !els.userMenuDropdown.contains(e.target)) {
                    els.userMenuDropdown.classList.add('hidden');
                }
            }
        });
    }

    /* ────────── Session Initialization & Restore ────────── */
    async function initSession() {
        // Step 1: Instant synchronous check from localStorage cache
        tryInstantSessionRestore();

        // Step 2: Bind DOM events
        bindEvents();

        // Step 3: Verify and sync with Supabase client
        const client = getClient();
        if (!client) {
            console.warn('[auth] Supabase client not ready yet');
            return;
        }

        try {
            const { data: { session }, error } = await client.auth.getSession();
            if (!error && session?.user) {
                updateHeaderUI(session.user);

                // Single deduplicated profile fetch/create (shared with project.js & user-profile.js)
                const profilePromise = window.CircuitFlowProject?.ensureStarterProject
                    ? window.CircuitFlowProject.ensureStarterProject(session.user)
                    : client.from('profiles')
                        .select('avatar_url, avatar_color, full_name, username')
                        .or(`user_id.eq.${session.user.id},id.eq.${session.user.id}`)
                        .maybeSingle()
                        .then(({ data }) => data || null);

                Promise.resolve(profilePromise).then((prof) => {
                    if (prof) {
                        if (prof.avatar_url) {
                            try { localStorage.setItem('circuitflow_avatar_url', prof.avatar_url); } catch (_) {}
                        }
                        if (prof.avatar_color) {
                            try { localStorage.setItem('circuitflow_avatar_color', prof.avatar_color); } catch (_) {}
                        }
                        const initial = ((prof.full_name || prof.username || session.user.email || 'U').charAt(0)).toUpperCase();
                        updateUserAvatar(prof.avatar_url || session.user.user_metadata?.avatar_url, initial, prof.avatar_color || session.user.user_metadata?.avatar_color);
                    }
                }).catch(() => {});

                maybePromptProfileSetup(session.user);
            } else if (!session) {
                updateHeaderUI(null);
            }
        } catch (e) {
            console.warn('[auth] Session verification error:', e);
        }

        // Step 4: Listen for future auth transitions (skip duplicate INITIAL_SESSION)
        client.auth.onAuthStateChange((event, session) => {
            if (event === 'INITIAL_SESSION') return;
            const prevUid = currentUser?.id || null;
            const user = session?.user || null;
            updateHeaderUI(user);
            if (event === 'SIGNED_IN' && user && prevUid !== user.id) {
                if (window.CircuitFlowProject?.ensureStarterProject) {
                    window.CircuitFlowProject.ensureStarterProject(user);
                }
                maybePromptProfileSetup(user);
            }
        });
    }

    /* ────────── Post-Authorization Profile Setup Modal ────────── */
    function maybePromptProfileSetup(user) {
        if (!user) return;
        if (user.user_metadata?.needs_profile_setup === true && user.user_metadata?.profile_setup_done !== true) {
            openProfileSetupModal(user);
        }
    }

    function openProfileSetupModal(user) {
        if (!user || document.getElementById('auth-profile-setup-modal')) return;

        const modal = document.createElement('div');
        modal.id = 'auth-profile-setup-modal';
        modal.className = 'auth-modal-overlay';

        const suggestedHandle = (user.email ? user.email.split('@')[0] : '')
            .replace(/[^a-zA-Z0-9._-]/g, '_')
            .slice(0, 32);

        modal.innerHTML = `
            <div class="auth-modal-card profile-setup-card" role="dialog" aria-modal="true" aria-labelledby="setup-profile-title">
                <div class="setup-eyebrow">&#10003; Account Authorized</div>
                <div class="setup-header">
                    <h2 id="setup-profile-title">Complete Your Profile</h2>
                    <p>Set your public <strong>Display Name</strong> and your permanent <strong>@username</strong> handle to get started.</p>
                </div>

                <div id="setup-profile-error" class="auth-msg auth-msg-error hidden" style="margin-bottom:1rem;"></div>

                <form id="auth-profile-setup-form" class="auth-form">
                    <div>
                        <label for="setup-display-name">Display Name</label>
                        <input type="text" id="setup-display-name" placeholder="e.g. Alex Mercer" maxlength="50" required autocomplete="name">
                        <span class="setup-field-hint">Shown on your profile and circuits. You can edit this anytime later.</span>
                    </div>

                    <div>
                        <label for="setup-username">@username Handle</label>
                        <div class="setup-handle-wrap">
                            <span class="setup-at-prefix">@</span>
                            <input type="text" id="setup-username" value="${suggestedHandle}" placeholder="your_handle" maxlength="32" required autocomplete="username">
                        </div>
                        <span class="setup-field-hint">3–32 characters: letters, numbers, dot (.), hyphen (-), or underscore (_).</span>
                        <div class="setup-lock-note">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="flex-shrink:0;">
                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                            </svg>
                            <span>Permanent handle: <strong>@username</strong> cannot be changed once saved.</span>
                        </div>
                    </div>

                    <button type="submit" class="btn-submit" id="btn-submit-profile-setup" style="margin-top:0.35rem;">Save &amp; Continue</button>
                </form>
            </div>
        `;

        document.body.appendChild(modal);
        setTimeout(() => modal.querySelector('#setup-display-name')?.focus(), 50);

        const form = modal.querySelector('#auth-profile-setup-form');
        const errBox = modal.querySelector('#setup-profile-error');
        const submitBtn = modal.querySelector('#btn-submit-profile-setup');

        function showSetupError(msg) {
            if (!errBox) return;
            errBox.textContent = msg;
            errBox.classList.remove('hidden');
        }

        form?.addEventListener('submit', async (e) => {
            e.preventDefault();
            errBox?.classList.add('hidden');

            const displayName = modal.querySelector('#setup-display-name')?.value.trim() || '';
            const rawHandle = modal.querySelector('#setup-username')?.value.trim().replace(/^@+/, '') || '';

            if (!displayName) {
                showSetupError('Please enter a Display Name.');
                return;
            }
            if (!/^[a-zA-Z0-9._-]{3,32}$/.test(rawHandle)) {
                showSetupError('@username must be 3–32 characters and only contain letters, numbers, dots (.), hyphens (-), or underscores (_).');
                return;
            }

            const client = getClient();
            if (!client) {
                showSetupError('Supabase client is not ready. Please refresh.');
                return;
            }

            submitBtn.disabled = true;
            submitBtn.textContent = 'Saving...';

            try {
                // 1. Check if another user already owns this @username
                const { data: taken } = await client
                    .from('profiles')
                    .select('id, user_id')
                    .ilike('username', rawHandle)
                    .maybeSingle();

                if (taken && taken.id !== user.id && taken.user_id !== user.id) {
                    showSetupError(`@${rawHandle} is already taken. Please choose a different handle.`);
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Save & Continue';
                    return;
                }

                // 2. Update existing profile row or insert a new one
                const { data: existingProf } = await client
                    .from('profiles')
                    .select('id, user_id')
                    .or(`user_id.eq.${user.id},id.eq.${user.id}`)
                    .maybeSingle();

                let dbErr = null;
                if (existingProf) {
                    const { error } = await client
                        .from('profiles')
                        .update({
                            username: rawHandle,
                            full_name: displayName
                        })
                        .or(`user_id.eq.${user.id},id.eq.${user.id}`);
                    dbErr = error;
                } else {
                    const { error } = await client
                        .from('profiles')
                        .insert([{
                            id: user.id,
                            user_id: user.id,
                            username: rawHandle,
                            full_name: displayName,
                            bio: 'Circuit designer & digital logic enthusiast.',
                            avatar_color: '#10b981',
                            username_changed_at: null,
                            created_at: new Date().toISOString()
                        }]);
                    dbErr = error;
                }

                if (dbErr) {
                    const msg = /duplicate|unique|23505/i.test(dbErr.message)
                        ? `@${rawHandle} is already taken. Please choose another handle.`
                        : dbErr.message;
                    showSetupError(msg);
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Save & Continue';
                    return;
                }

                // 3. Persist setup completion in Supabase auth metadata
                const { data: updatedAuth, error: authErr } = await client.auth.updateUser({
                    data: {
                        needs_profile_setup: false,
                        profile_setup_done: true,
                        full_name: displayName,
                        username: rawHandle
                    }
                });

                if (authErr) {
                    showSetupError(authErr.message);
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Save & Continue';
                    return;
                }

                const freshUser = updatedAuth?.user || user;
                updateHeaderUI(freshUser);
                const initial = displayName.charAt(0).toUpperCase();
                updateUserAvatar(freshUser.user_metadata?.avatar_url, initial, freshUser.user_metadata?.avatar_color || '#10b981');

                modal.remove();
                showToast(`Welcome, @${rawHandle}! Your profile is ready.`, 'success');
            } catch (err) {
                showSetupError(err.message || 'Failed to save your profile.');
                submitBtn.disabled = false;
                submitBtn.textContent = 'Save & Continue';
            }
        });
    }

    // Run on DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initSession);
    } else {
        initSession();
    }

    function updateUserAvatar(avatarUrl, initial, color) {
        if (avatarUrl) {
            try { localStorage.setItem('circuitflow_avatar_url', avatarUrl); } catch (_) {}
        }
        if (color) {
            try { localStorage.setItem('circuitflow_avatar_color', color); } catch (_) {}
        }
        const els = getElements();
        els.userInitials.forEach(el => {
            updateElementAvatar(el, avatarUrl, initial, color);
        });
        const profInitial = document.getElementById('profile-modal-initial');
        if (profInitial) {
            updateElementAvatar(profInitial, avatarUrl, initial, color);
        }
    }

    /* ─────────────── Public API ────────────────────────── */
    window.CircuitFlowAuth = {
        getCurrentUser: () => currentUser,
        openAuthModal,
        closeAuthModal,
        openProfileModal,
        closeProfileModal,
        openSettingsModal,
        closeSettingsModal,
        handleLogout,
        showToast,
        showConfirmModal,
        updateUserAvatar
    };
})();
