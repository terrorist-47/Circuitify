// js/supabase/confirm.js
// Handles Supabase email confirmation redirects:
// - Implicit hash tokens (#access_token=...&type=signup|email_change|recovery)
// - PKCE authorization code (?code=...)
// - Token hash verification (?token_hash=...&type=...)
// - Expired/invalid link errors & one-click confirmation resend

(function () {
    function getConfirmRedirectUrl() {
        const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        return window.location.origin + (isLocal ? '/pages/confirm.html' : '/pages/confirm');
    }

    function showSection(id) {
        ['confirm-state-loading', 'confirm-state-success', 'confirm-state-recovery', 'confirm-state-error'].forEach(secId => {
            const el = document.getElementById(secId);
            if (el) el.classList.toggle('hidden', secId !== id);
        });
    }

    function parseUrlAuthParams() {
        const query = new URLSearchParams(window.location.search);
        const rawHash = (window.location.hash || '').replace(/^#/, '');
        const hash = new URLSearchParams(rawHash);

        return {
            code: query.get('code'),
            tokenHash: query.get('token_hash') || hash.get('token_hash'),
            type: (query.get('type') || hash.get('type') || '').toLowerCase(),
            accessToken: hash.get('access_token'),
            refreshToken: hash.get('refresh_token'),
            error: query.get('error') || hash.get('error'),
            errorCode: query.get('error_code') || hash.get('error_code'),
            errorDescription: query.get('error_description') || hash.get('error_description')
        };
    }

    function cleanSensitiveUrl() {
        try {
            const cleanUrl = window.location.origin + window.location.pathname;
            window.history.replaceState({}, document.title, cleanUrl);
        } catch (_) {}
    }

    function formatErrorMessage(params, fallbackMsg) {
        const raw = (params.errorDescription || fallbackMsg || '').replace(/\+/g, ' ').trim();
        if (/expired/i.test(raw) || params.errorCode === 'otp_expired') {
            return 'This confirmation link has expired or was already used. Enter your email below to receive a fresh link.';
        }
        if (raw) return raw;
        return 'We could not verify this link. It may have expired or already been used.';
    }

    function showError(title, message) {
        const titleEl = document.getElementById('confirm-error-title');
        const subEl = document.getElementById('confirm-error-subtitle');
        if (titleEl && title) titleEl.textContent = title;
        if (subEl && message) subEl.textContent = message;
        showSection('confirm-state-error');
    }

    function startCountdownRedirect(targetUrl, seconds = 5) {
        const noteEl = document.getElementById('confirm-redirect-note');
        const countEl = document.getElementById('confirm-countdown');
        const cancelBtn = document.getElementById('btn-cancel-redirect');
        if (!noteEl || !countEl) return;

        let remaining = seconds;
        countEl.textContent = String(remaining);
        noteEl.classList.remove('hidden');

        const timer = setInterval(() => {
            remaining--;
            if (remaining <= 0) {
                clearInterval(timer);
                window.location.href = targetUrl;
            } else {
                countEl.textContent = String(remaining);
            }
        }, 1000);

        cancelBtn?.addEventListener('click', () => {
            clearInterval(timer);
            noteEl.classList.add('hidden');
        }, { once: true });
    }

    function showSuccess(user, flowType) {
        const titleEl = document.getElementById('confirm-success-title');
        const subEl = document.getElementById('confirm-success-subtitle');
        const emailPill = document.getElementById('confirm-email-pill');
        const emailText = document.getElementById('confirm-email-text');
        const primaryCta = document.getElementById('confirm-primary-cta');

        let redirectTarget = 'simulator.html';

        if (flowType === 'email_change') {
            if (titleEl) titleEl.textContent = 'Email Address Updated!';
            if (subEl) subEl.textContent = 'Your new email address has been confirmed and linked to your Circuitify account.';
            if (primaryCta) {
                primaryCta.textContent = 'Back to Account Settings';
                primaryCta.href = 'settings.html';
            }
            redirectTarget = 'settings.html';
        } else {
            if (titleEl) titleEl.textContent = 'Email Confirmed!';
            if (subEl) subEl.textContent = 'Welcome to Circuitify! Your account is verified and you are now signed in.';
        }

        if (user?.email && emailPill && emailText) {
            emailText.textContent = user.email;
            emailPill.classList.remove('hidden');
        }

        // Provision starter circuit for brand-new accounts if helper is loaded
        if (user && window.CircuitFlowProject?.ensureStarterProject) {
            window.CircuitFlowProject.ensureStarterProject(user).catch(() => {});
        }

        showSection('confirm-state-success');
        startCountdownRedirect(redirectTarget, 5);
    }

    function wireRecoveryForm(client) {
        const form = document.getElementById('confirm-recovery-form');
        const msgEl = document.getElementById('recovery-msg');
        const submitBtn = document.getElementById('btn-recovery-submit');
        if (!form) return;

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const pw = document.getElementById('recovery-new-password')?.value || '';
            const confirmPw = document.getElementById('recovery-confirm-password')?.value || '';

            msgEl.classList.add('hidden');
            if (pw.length < 6) {
                msgEl.textContent = 'Password must be at least 6 characters.';
                msgEl.className = 'confirm-inline-msg is-error';
                msgEl.classList.remove('hidden');
                return;
            }
            if (pw !== confirmPw) {
                msgEl.textContent = 'Passwords do not match.';
                msgEl.className = 'confirm-inline-msg is-error';
                msgEl.classList.remove('hidden');
                return;
            }

            submitBtn.disabled = true;
            submitBtn.textContent = 'Updating...';
            try {
                const { data, error } = await client.auth.updateUser({ password: pw });
                if (error) {
                    msgEl.textContent = error.message || 'Could not update password.';
                    msgEl.className = 'confirm-inline-msg is-error';
                    msgEl.classList.remove('hidden');
                } else {
                    showSuccess(data?.user, 'signup');
                    const titleEl = document.getElementById('confirm-success-title');
                    const subEl = document.getElementById('confirm-success-subtitle');
                    if (titleEl) titleEl.textContent = 'Password Updated!';
                    if (subEl) subEl.textContent = 'Your password has been reset and you are signed in to Circuitify.';
                }
            } catch (err) {
                msgEl.textContent = err.message || 'Unexpected error updating password.';
                msgEl.className = 'confirm-inline-msg is-error';
                msgEl.classList.remove('hidden');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Update Password';
            }
        });
    }

    function wireResendForm(client) {
        const form = document.getElementById('confirm-resend-form');
        const msgEl = document.getElementById('resend-msg');
        const submitBtn = document.getElementById('btn-resend-submit');
        if (!form) return;

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('resend-email-input')?.value.trim();
            if (!email) return;

            msgEl.classList.add('hidden');
            submitBtn.disabled = true;
            submitBtn.textContent = 'Sending...';
            try {
                const { error } = await client.auth.resend({
                    type: 'signup',
                    email,
                    options: {
                        emailRedirectTo: getConfirmRedirectUrl()
                    }
                });
                if (error) {
                    msgEl.textContent = error.message || 'Could not resend confirmation email.';
                    msgEl.className = 'confirm-inline-msg is-error';
                } else {
                    msgEl.textContent = `Fresh confirmation link sent to ${email}. Please check your inbox (and spam folder).`;
                    msgEl.className = 'confirm-inline-msg is-success';
                }
                msgEl.classList.remove('hidden');
            } catch (err) {
                msgEl.textContent = err.message || 'Failed to send confirmation email.';
                msgEl.className = 'confirm-inline-msg is-error';
                msgEl.classList.remove('hidden');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Send New Confirmation Link';
            }
        });
    }

    async function handleConfirmation() {
        const client = window.getSupabaseClient ? window.getSupabaseClient() : window.supaClient;
        if (!client) {
            showError('Configuration Missing', 'Supabase client is not configured for this environment.');
            return;
        }

        wireResendForm(client);
        wireRecoveryForm(client);

        const params = parseUrlAuthParams();

        // 1. Check explicit error returned by Supabase in query or hash
        if (params.error || params.errorDescription) {
            cleanSensitiveUrl();
            showError('Confirmation Link Invalid', formatErrorMessage(params));
            return;
        }

        try {
            let verifiedUser = null;
            let flowType = params.type || 'signup';

            // 2. Token-hash OTP verification (?token_hash=...&type=...)
            if (params.tokenHash && params.type) {
                const { data, error } = await client.auth.verifyOtp({
                    token_hash: params.tokenHash,
                    type: params.type
                });
                cleanSensitiveUrl();
                if (error) {
                    showError('Verification Failed', formatErrorMessage(params, error.message));
                    return;
                }
                verifiedUser = data?.user || data?.session?.user || null;
            }
            // 3. PKCE code exchange (?code=...)
            else if (params.code) {
                // detectSessionInUrl may already be exchanging the code; check session first
                const { data: existing } = await client.auth.getSession();
                if (existing?.session?.user) {
                    verifiedUser = existing.session.user;
                } else {
                    const { data, error } = await client.auth.exchangeCodeForSession(params.code);
                    if (error) {
                        cleanSensitiveUrl();
                        showError('Verification Failed', formatErrorMessage(params, error.message));
                        return;
                    }
                    verifiedUser = data?.user || data?.session?.user || null;
                }
                cleanSensitiveUrl();
            }
            // 4. Implicit hash tokens (#access_token=...&refresh_token=...)
            else if (params.accessToken && params.refreshToken) {
                const { data, error } = await client.auth.setSession({
                    access_token: params.accessToken,
                    refresh_token: params.refreshToken
                });
                cleanSensitiveUrl();
                if (error) {
                    showError('Verification Failed', formatErrorMessage(params, error.message));
                    return;
                }
                verifiedUser = data?.user || data?.session?.user || null;
            }
            // 5. Fallback: already verified via detectSessionInUrl or active session
            else {
                // Wait briefly in case Supabase detectSessionInUrl is finishing
                const { data } = await client.auth.getSession();
                verifiedUser = data?.session?.user || null;
                if (!verifiedUser) {
                    verifiedUser = await new Promise((resolve) => {
                        let done = false;
                        const { data: sub } = client.auth.onAuthStateChange((event, session) => {
                            if (!done && session?.user) {
                                done = true;
                                if (event === 'PASSWORD_RECOVERY') flowType = 'recovery';
                                sub?.subscription?.unsubscribe();
                                resolve(session.user);
                            }
                        });
                        setTimeout(() => {
                            if (!done) {
                                done = true;
                                sub?.subscription?.unsubscribe();
                                resolve(null);
                            }
                        }, 2000);
                    });
                }
                cleanSensitiveUrl();
            }

            if (!verifiedUser) {
                showError(
                    'No Active Confirmation Found',
                    'Please open this page from the confirmation link in your email, or request a fresh confirmation email below.'
                );
                return;
            }

            if (flowType === 'recovery') {
                showSection('confirm-state-recovery');
                return;
            }

            showSuccess(verifiedUser, flowType);
        } catch (err) {
            cleanSensitiveUrl();
            showError('Verification Error', formatErrorMessage(params, err.message));
        }
    }

    document.addEventListener('DOMContentLoaded', handleConfirmation);
})();
