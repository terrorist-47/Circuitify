// js/settings.js
// Logic for pages/settings.html (Security & Preferences)

(function () {
    'use strict';

    function getClient() {
        return window.supaClient || (window.getSupabaseClient ? window.getSupabaseClient() : null);
    }

    // DOM Elements
    const els = {
        loginPrompt: document.getElementById('settings-login-prompt'),
        securityForms: document.getElementById('settings-security-forms'),
        btnLoginSettings: document.getElementById('btn-login-settings'),
        settingsContainer: document.getElementById('settings-container'),

        // Nav tabs
        tabNavSecurity: document.getElementById('tab-nav-security'),
        tabNavPreferences: document.getElementById('tab-nav-preferences'),
        panelSecurity: document.getElementById('panel-security'),
        panelPreferences: document.getElementById('panel-preferences'),

        // Overview
        overviewEmail: document.getElementById('overview-email'),
        overviewStatus: document.getElementById('overview-status'),
        overviewUserId: document.getElementById('overview-user-id'),
        btnCopyUserId: document.getElementById('btn-copy-user-id'),

        // Email form
        formEmail: document.getElementById('form-update-email'),
        inputCurrentEmail: document.getElementById('input-current-email'),
        inputNewEmail: document.getElementById('input-new-email'),
        btnSubmitEmail: document.getElementById('btn-submit-email'),
        msgEmailStatus: document.getElementById('msg-email-status'),

        // Password form
        formPassword: document.getElementById('form-update-password'),
        inputCurrentPassword: document.getElementById('input-current-password'),
        inputNewPassword: document.getElementById('input-new-password'),
        inputConfirmPassword: document.getElementById('input-confirm-password'),
        pwLiveHint: document.getElementById('pw-live-hint'),
        btnSubmitPassword: document.getElementById('btn-submit-password'),
        msgPasswordStatus: document.getElementById('msg-password-status'),

        // Delete account flow
        formDeleteAccount: document.getElementById('form-delete-account'),
        inputDeleteEmail: document.getElementById('input-delete-email'),
        inputDeletePassword: document.getElementById('input-delete-password'),
        chkConfirmDelete: document.getElementById('chk-confirm-delete'),
        btnDeleteAccount: document.getElementById('btn-delete-account'),
        msgDeleteStatus: document.getElementById('msg-delete-status'),

        // Theme & Grid cards
        themeCards: document.querySelectorAll('#page-theme-cards .theme-card'),
        gridCards: document.querySelectorAll('#page-grid-cards .grid-card'),
        prefThemeSaved: document.getElementById('pref-theme-saved'),
        prefGridSaved: document.getElementById('pref-grid-saved')
    };

    let currentFullUserId = '';
    let currentUserEmail = '';
    const savedTimers = new WeakMap();

    function flashSavedPill(pillEl) {
        if (!pillEl) return;
        pillEl.classList.add('visible');
        const prev = savedTimers.get(pillEl);
        if (prev) clearTimeout(prev);
        const timer = setTimeout(() => {
            pillEl.classList.remove('visible');
        }, 1800);
        savedTimers.set(pillEl, timer);
    }

    /* ───────── Tab Navigation ───────── */
    function switchTab(tabName) {
        const isPref = tabName === 'preferences';

        els.tabNavSecurity?.classList.toggle('active', !isPref);
        els.tabNavPreferences?.classList.toggle('active', isPref);

        els.panelSecurity?.classList.toggle('active', !isPref);
        els.panelPreferences?.classList.toggle('active', isPref);

        try {
            const url = new URL(window.location);
            url.searchParams.set('tab', tabName);
            window.history.replaceState({}, '', url);
        } catch (_) {}
    }
    window.switchSettingsTab = switchTab;

    /* ───────── Populate User Info ───────── */
    function renderUserData(user) {
        if (!user) {
            els.loginPrompt?.classList.remove('hidden');
            els.securityForms?.classList.add('hidden');
            els.settingsContainer?.classList.remove('hidden');
            try {
                const params = new URLSearchParams(window.location.search);
                if (!params.get('tab')) {
                    switchTab('preferences');
                }
            } catch (_) {
                switchTab('preferences');
            }
            return;
        }

        els.loginPrompt?.classList.add('hidden');
        els.securityForms?.classList.remove('hidden');
        els.settingsContainer?.classList.remove('hidden');

        const email = user.email || '—';
        currentUserEmail = user.email || '';
        if (els.overviewEmail) els.overviewEmail.textContent = email;
        if (els.inputCurrentEmail) els.inputCurrentEmail.value = email;

        currentFullUserId = user.id || '';
        if (els.overviewUserId) {
            els.overviewUserId.textContent = user.id ? user.id.substring(0, 18) + '...' : '—';
            els.overviewUserId.title = user.id || '';
        }

        if (els.overviewStatus) {
            const confirmed = user.email_confirmed_at || user.confirmed_at;
            if (confirmed) {
                els.overviewStatus.textContent = '✓ Email Confirmed';
                els.overviewStatus.className = 'badge-status-verified';
                els.overviewStatus.removeAttribute('style');
            } else {
                els.overviewStatus.textContent = '● Pending Confirmation';
                els.overviewStatus.style.background = 'rgba(234, 179, 8, 0.15)';
                els.overviewStatus.style.color = '#eab308';
            }
        }
    }

    /* ───────── Password Live Hint & Visibility ───────── */
    function updatePasswordLiveHint() {
        const p1 = els.inputNewPassword?.value || '';
        const p2 = els.inputConfirmPassword?.value || '';
        const hint = els.pwLiveHint;
        if (!hint) return;

        if (!p1 && !p2) {
            hint.classList.add('hidden');
            return;
        }

        hint.classList.remove('hidden');
        if (p1.length < 6) {
            hint.textContent = `Password needs at least ${6 - p1.length} more character${6 - p1.length === 1 ? '' : 's'}.`;
            hint.className = 'pw-live-hint warn';
        } else if (p2 && p1 !== p2) {
            hint.textContent = 'Passwords do not match yet.';
            hint.className = 'pw-live-hint warn';
        } else if (p2 && p1 === p2) {
            hint.textContent = '✓ Passwords match and meet length requirements.';
            hint.className = 'pw-live-hint ok';
        } else {
            hint.textContent = '✓ Minimum length met. Re-type password to confirm.';
            hint.className = 'pw-live-hint ok';
        }
    }

    function bindPasswordToggles() {
        document.querySelectorAll('.pw-toggle-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const targetId = btn.dataset.target;
                const input = targetId ? document.getElementById(targetId) : null;
                if (!input) return;

                const isPassword = input.type === 'password';
                input.type = isPassword ? 'text' : 'password';
                btn.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
                btn.querySelector('.eye-open')?.classList.toggle('hidden', isPassword);
                btn.querySelector('.eye-closed')?.classList.toggle('hidden', !isPassword);
            });
        });
    }

    /* ───────── Email Update Handler ───────── */
    async function handleEmailUpdate(e) {
        e.preventDefault();
        const newEmail = els.inputNewEmail?.value.trim();
        if (!newEmail) return;

        if (newEmail.toLowerCase() === (els.inputCurrentEmail?.value.trim().toLowerCase() || '')) {
            showFormStatus(els.msgEmailStatus, 'The new email must be different from your current email.', 'error');
            return;
        }

        els.btnSubmitEmail.disabled = true;
        els.btnSubmitEmail.textContent = 'Updating...';
        hideFormStatus(els.msgEmailStatus);

        const client = getClient();
        if (!client) {
            showFormStatus(els.msgEmailStatus, 'Supabase client is not ready. Please refresh.', 'error');
            els.btnSubmitEmail.disabled = false;
            els.btnSubmitEmail.textContent = 'Update Email';
            return;
        }

        try {
            const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
            const redirectUrl = window.location.origin + (isLocal ? '/pages/confirm.html' : '/pages/confirm');
            const { error } = await client.auth.updateUser(
                { email: newEmail },
                { emailRedirectTo: redirectUrl }
            );

            if (error) {
                showFormStatus(els.msgEmailStatus, error.message, 'error');
            } else {
                showFormStatus(
                    els.msgEmailStatus,
                    `Confirmation sent to ${newEmail}! Please check your inbox and click the verification link to complete the change.`,
                    'success'
                );
                if (els.inputNewEmail) els.inputNewEmail.value = '';
            }
        } catch (err) {
            showFormStatus(els.msgEmailStatus, err.message || 'Failed to update email address.', 'error');
        } finally {
            els.btnSubmitEmail.disabled = false;
            els.btnSubmitEmail.textContent = 'Update Email';
        }
    }

    /* ───────── Password Update Handler ───────── */
    async function handlePasswordUpdate(e) {
        e.preventDefault();
        const currentPass = els.inputCurrentPassword?.value;
        const newPass = els.inputNewPassword?.value;
        const confirmPass = els.inputConfirmPassword?.value;

        if (!currentPass) {
            showFormStatus(els.msgPasswordStatus, 'Please enter your current password.', 'error');
            return;
        }

        if (!newPass || !confirmPass) return;

        if (newPass.length < 6) {
            showFormStatus(els.msgPasswordStatus, 'New password must be at least 6 characters long.', 'error');
            return;
        }

        if (newPass !== confirmPass) {
            showFormStatus(els.msgPasswordStatus, 'New passwords do not match. Please verify.', 'error');
            return;
        }

        if (newPass === currentPass) {
            showFormStatus(els.msgPasswordStatus, 'New password must be different from your current password.', 'error');
            return;
        }

        els.btnSubmitPassword.disabled = true;
        els.btnSubmitPassword.textContent = 'Verifying...';
        hideFormStatus(els.msgPasswordStatus);

        const client = getClient();
        if (!client) {
            showFormStatus(els.msgPasswordStatus, 'Supabase client is not ready. Please refresh.', 'error');
            els.btnSubmitPassword.disabled = false;
            els.btnSubmitPassword.textContent = 'Update Password';
            return;
        }

        try {
            const { data: userData } = await client.auth.getUser();
            const userEmail = userData?.user?.email || els.inputCurrentEmail?.value?.trim();
            if (!userEmail) {
                showFormStatus(els.msgPasswordStatus, 'Unable to verify your account email. Please sign in again.', 'error');
                return;
            }

            // Verify current password before permitting password change
            const { error: verifyError } = await client.auth.signInWithPassword({
                email: userEmail,
                password: currentPass
            });

            if (verifyError) {
                const msg = /invalid login credentials/i.test(verifyError.message)
                    ? 'Current password is incorrect. Please try again.'
                    : verifyError.message;
                showFormStatus(els.msgPasswordStatus, msg, 'error');
                return;
            }

            els.btnSubmitPassword.textContent = 'Updating...';
            const { error } = await client.auth.updateUser({ password: newPass });
            if (error) {
                showFormStatus(els.msgPasswordStatus, error.message, 'error');
            } else {
                showFormStatus(els.msgPasswordStatus, 'Password updated successfully!', 'success');
                if (els.inputCurrentPassword) els.inputCurrentPassword.value = '';
                if (els.inputNewPassword) els.inputNewPassword.value = '';
                if (els.inputConfirmPassword) els.inputConfirmPassword.value = '';
                updatePasswordLiveHint();
            }
        } catch (err) {
            showFormStatus(els.msgPasswordStatus, err.message || 'Failed to update password.', 'error');
        } finally {
            els.btnSubmitPassword.disabled = false;
            els.btnSubmitPassword.textContent = 'Update Password';
        }
    }

    /* ───────── Status Banner Helpers ───────── */
    function showFormStatus(el, text, type) {
        if (!el) return;
        el.textContent = text;
        el.className = 'settings-status-msg ' + (type === 'success' ? 'settings-status-success' : 'settings-status-error');
        el.classList.remove('hidden');
    }

    function hideFormStatus(el) {
        if (!el) return;
        el.classList.add('hidden');
    }

    /* ───────── Delete Account (Edge Function) ───────── */
    async function extractFunctionErrorMessage(error) {
        if (!error) return 'Failed to delete account.';
        try {
            if (error.context && typeof error.context.json === 'function') {
                const payload = await error.context.json();
                if (payload?.error) return payload.error;
            }
        } catch (_) {}
        if (/failed to send a request to the edge function/i.test(error.message || '')) {
            return 'The delete-account Edge Function is not reachable yet. Please deploy supabase/functions/delete-account to your Supabase project.';
        }
        return error.message || 'Failed to delete account.';
    }

    async function handleDeleteAccount(e) {
        e.preventDefault();
        hideFormStatus(els.msgDeleteStatus);

        const enteredEmail = els.inputDeleteEmail?.value.trim() || '';
        const enteredPassword = els.inputDeletePassword?.value || '';

        if (!currentUserEmail) {
            showFormStatus(els.msgDeleteStatus, 'Unable to verify your current account. Please refresh and sign in again.', 'error');
            return;
        }

        if (enteredEmail.toLowerCase() !== currentUserEmail.toLowerCase()) {
            showFormStatus(els.msgDeleteStatus, 'The email you entered does not match your currently signed-in account.', 'error');
            return;
        }

        if (!enteredPassword) {
            showFormStatus(els.msgDeleteStatus, 'Please enter your current password.', 'error');
            return;
        }

        if (!els.chkConfirmDelete?.checked) {
            showFormStatus(els.msgDeleteStatus, 'Please confirm that you understand account deletion is permanent.', 'error');
            return;
        }

        const client = getClient();
        if (!client) {
            showFormStatus(els.msgDeleteStatus, 'Supabase client is not ready. Please refresh.', 'error');
            return;
        }

        els.btnDeleteAccount.disabled = true;
        els.btnDeleteAccount.textContent = 'Verifying...';

        try {
            // 1. Verify current password immediately on the client
            const { error: verifyError } = await client.auth.signInWithPassword({
                email: currentUserEmail,
                password: enteredPassword
            });

            if (verifyError) {
                const msg = /invalid login credentials/i.test(verifyError.message)
                    ? 'Current password is incorrect. Please try again.'
                    : verifyError.message;
                showFormStatus(els.msgDeleteStatus, msg, 'error');
                els.btnDeleteAccount.disabled = false;
                els.btnDeleteAccount.textContent = 'Permanently Delete Account';
                return;
            }

            // 2. Call Supabase Edge Function to verify password server-side and delete account + data
            els.btnDeleteAccount.textContent = 'Deleting Account...';
            const { data, error: fnError } = await client.functions.invoke('delete-account', {
                body: { password: enteredPassword }
            });

            if (fnError) {
                const msg = await extractFunctionErrorMessage(fnError);
                showFormStatus(els.msgDeleteStatus, msg, 'error');
                els.btnDeleteAccount.disabled = false;
                els.btnDeleteAccount.textContent = 'Permanently Delete Account';
                return;
            }

            if (data?.error) {
                showFormStatus(els.msgDeleteStatus, data.error, 'error');
                els.btnDeleteAccount.disabled = false;
                els.btnDeleteAccount.textContent = 'Permanently Delete Account';
                return;
            }

            // 3. Clear local session and redirect
            try {
                localStorage.removeItem('circuitflow_supabase_auth');
                const defaultKey = window.getSupabaseDefaultStorageKey ? window.getSupabaseDefaultStorageKey() : '';
                if (defaultKey) localStorage.removeItem(defaultKey);
                localStorage.removeItem('circuitflow_avatar_url');
                localStorage.removeItem('circuitflow_avatar_color');
            } catch (_) {}

            try { await client.auth.signOut({ scope: 'local' }); } catch (_) {}

            showFormStatus(els.msgDeleteStatus, 'Your account has been permanently deleted. Redirecting...', 'success');
            setTimeout(() => {
                window.location.href = '../index.html';
            }, 1500);
        } catch (err) {
            showFormStatus(els.msgDeleteStatus, err.message || 'Account deletion failed.', 'error');
            els.btnDeleteAccount.disabled = false;
            els.btnDeleteAccount.textContent = 'Permanently Delete Account';
        }
    }

    /* ───────── Theme & Grid Sync ───────── */
    function syncPreferencesUI() {
        const currentTheme = localStorage.getItem('circuitflow_theme') || 'light';
        els.themeCards.forEach(card => {
            const active = card.dataset.themeVal === currentTheme;
            card.classList.toggle('active', active);
            card.setAttribute('aria-pressed', active ? 'true' : 'false');
        });

        const currentGrid = localStorage.getItem('circuitflow_canvas_grid') || 'dots';
        els.gridCards.forEach(card => {
            const active = card.dataset.gridVal === currentGrid;
            card.classList.toggle('active', active);
            card.setAttribute('aria-pressed', active ? 'true' : 'false');
        });

        // Also sync dropdown theme bullets if present
        const dropdown = document.getElementById('auth-user-dropdown');
        if (dropdown) {
            dropdown.querySelectorAll('.auth-menu-theme-btn').forEach(btn => {
                const bullet = btn.querySelector('.auth-theme-bullet');
                if (bullet) bullet.textContent = (btn.dataset.themeVal === currentTheme) ? '●' : '';
            });
        }
    }
    window.syncSettingsPreferencesUI = syncPreferencesUI;

    /* ───────── Event Setup ───────── */
    function init() {
        // Tab click events
        els.tabNavSecurity?.addEventListener('click', () => switchTab('security'));
        els.tabNavPreferences?.addEventListener('click', () => switchTab('preferences'));

        // Sign in button
        els.btnLoginSettings?.addEventListener('click', () => {
            window.CircuitFlowAuth?.openAuthModal('signin');
        });

        // Copy Account ID
        els.btnCopyUserId?.addEventListener('click', async () => {
            if (!currentFullUserId) return;
            try {
                await navigator.clipboard.writeText(currentFullUserId);
                els.btnCopyUserId.classList.add('copied');
                window.CircuitFlowAuth?.showToast('Account ID copied to clipboard', 'info');
                setTimeout(() => els.btnCopyUserId?.classList.remove('copied'), 1500);
            } catch (_) {}
        });

        // Password visibility & live validation
        bindPasswordToggles();
        els.inputNewPassword?.addEventListener('input', updatePasswordLiveHint);
        els.inputConfirmPassword?.addEventListener('input', updatePasswordLiveHint);

        // Form submits
        els.formEmail?.addEventListener('submit', handleEmailUpdate);
        els.formPassword?.addEventListener('submit', handlePasswordUpdate);

        // Delete account event
        els.formDeleteAccount?.addEventListener('submit', handleDeleteAccount);

        // Theme card clicks
        els.themeCards.forEach(card => {
            card.addEventListener('click', () => {
                const themeVal = card.dataset.themeVal;
                if (window.setCircuitFlowTheme) {
                    window.setCircuitFlowTheme(themeVal);
                }
                syncPreferencesUI();
                flashSavedPill(els.prefThemeSaved);
            });
        });

        // Grid card clicks
        els.gridCards.forEach(card => {
            card.addEventListener('click', () => {
                const gridVal = card.dataset.gridVal;
                if (window.setCircuitFlowCanvasGrid) {
                    window.setCircuitFlowCanvasGrid(gridVal);
                }
                syncPreferencesUI();
                flashSavedPill(els.prefGridSaved);
            });
        });

        // Read query param ?tab=
        try {
            const params = new URLSearchParams(window.location.search);
            const reqTab = params.get('tab');
            if (reqTab === 'preferences' || reqTab === 'security') {
                switchTab(reqTab);
            }
        } catch (_) {}

        syncPreferencesUI();

        // Listen to Supabase auth state (use cached session first; avoid extra /user network round-trip)
        function pollAuth() {
            const user = window.CircuitFlowAuth?.getCurrentUser();
            if (user) {
                renderUserData(user);
            }
            const client = getClient();
            if (client?.auth) {
                if (!user) {
                    client.auth.getSession().then(({ data }) => {
                        renderUserData(data?.session?.user || null);
                    }).catch(() => {
                        renderUserData(null);
                    });
                }

                client.auth.onAuthStateChange((event, session) => {
                    if (event === 'INITIAL_SESSION') return;
                    renderUserData(session?.user || null);
                });
            } else if (!user) {
                setTimeout(pollAuth, 60);
            }
        }
        pollAuth();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
