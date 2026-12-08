// js/user-profile.js
// Dedicated logic for Circuitify User Profile, Community & Creator Search

(function () {
    'use strict';

    const MAX_QUOTA = 10;

    // State
    let currentUser = null;
    let currentProfile = null;
    let userCircuits = [];
    let activeFilter = 'all'; // 'all' | 'public' | 'private'
    let searchQuery = '';
    let isPublicView = false;
    let publicTargetUser = null;
    let selectedColor = '#10b981';

    // DOM Elements
    const els = {
        guestBanner: document.getElementById('dash-guest-banner'),
        guestSigninBtn: document.getElementById('guest-signin-btn'),
        guestSignupBtn: document.getElementById('guest-signup-btn'),
        content: document.getElementById('dash-content'),
        profileHeroSection: document.getElementById('profile-hero-section'),

        // Profile Header
        avatar: document.getElementById('profile-avatar'),
        nameText: document.getElementById('profile-name-text'),
        handle: document.getElementById('profile-handle'),
        bio: document.getElementById('profile-bio'),
        publicBadge: document.getElementById('public-view-badge'),
        ownerActions: document.getElementById('owner-actions'),
        publicViewActions: document.getElementById('public-view-actions'),
        btnEditProfile: document.getElementById('btn-edit-profile'),
        btnShareProfile: document.getElementById('btn-share-profile'),
        btnOpenSettings: document.getElementById('btn-open-settings'),

        // Stats & Quota
        statTotal: document.getElementById('stat-total-circuits'),
        statPublic: document.getElementById('stat-public-circuits'),
        statJoined: document.getElementById('stat-joined-date'),
        quotaBox: document.getElementById('storage-quota-box'),
        quotaText: document.getElementById('storage-quota-text'),
        quotaFill: document.getElementById('storage-quota-fill'),
        quotaHint: document.getElementById('storage-quota-hint'),

        // Tabs
        tabBar: document.getElementById('dashboard-tab-bar'),
        tabBtns: document.querySelectorAll('.tab-btn'),
        tabPanes: document.querySelectorAll('.tab-pane'),
        tabBtnCircuits: document.getElementById('tab-btn-circuits'),
        circuitsTabLabel: document.getElementById('circuits-tab-label'),
        circuitsTabCount: document.getElementById('circuits-tab-count'),
        tabBtnCommunity: document.getElementById('tab-btn-community'),

        // Circuits Panel
        circuitsLoginPrompt: document.getElementById('circuits-login-prompt'),
        circuitsActiveView: document.getElementById('circuits-active-view'),
        circuitsTabSigninBtn: document.getElementById('circuits-tab-signin-btn'),
        filterBtns: document.querySelectorAll('.filter-btn'),
        filterBtnPrivate: document.getElementById('filter-btn-private'),
        countAll: document.getElementById('count-all'),
        countPublic: document.getElementById('count-public'),
        countPrivate: document.getElementById('count-private'),
        circuitSearchInput: document.getElementById('circuit-search-input'),
        circuitsLoading: document.getElementById('circuits-loading'),
        circuitsGrid: document.getElementById('circuits-grid'),
        circuitsEmpty: document.getElementById('circuits-empty'),
        emptyTitle: document.getElementById('empty-state-title'),
        emptyText: document.getElementById('empty-state-text'),
        emptyBtn: document.getElementById('empty-state-btn'),

        // Community Panel
        communitySearchInput: document.getElementById('community-search-input'),
        btnSearchCreators: document.getElementById('btn-search-creators'),
        btnClearCreators: document.getElementById('btn-clear-creators'),
        creatorsLoading: document.getElementById('creators-loading'),
        creatorsGrid: document.getElementById('creators-grid'),
        creatorsEmpty: document.getElementById('creators-empty'),

        // Edit Profile Modal
        editModal: document.getElementById('edit-profile-modal'),
        editForm: document.getElementById('edit-profile-form'),
        editUsername: document.getElementById('edit-username'),
        editFullname: document.getElementById('edit-fullname'),
        editBio: document.getElementById('edit-bio'),
        btnCancelEdit: document.getElementById('btn-cancel-edit'),
        colorPalette: document.getElementById('color-palette'),
        editAvatarPreview: document.getElementById('edit-avatar-preview'),
        avatarOptionsGrid: document.getElementById('avatar-options-grid'),
        presetInitialsView: document.getElementById('preset-initials-view'),
        usernameCooldownNotice: document.getElementById('username-cooldown-notice'),
        usernameStatusBadge: document.getElementById('username-status-badge')
    };

    let editSelectedAvatarUrl = '';

    /* ─────────────── 5 Default Vector Avatars ─────────────── */
    const DEFAULT_AVATAR_SVGS = {
        'avatar-chip': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%"><defs><linearGradient id="cf-chip" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#10b981"/><stop offset="100%" stop-color="#047857"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(#cf-chip)"/><rect x="28" y="28" width="44" height="44" rx="8" fill="#ffffff" fill-opacity="0.15" stroke="#ffffff" stroke-width="3"/><rect x="38" y="38" width="24" height="24" rx="4" fill="#ffffff"/><path d="M40 20v8M50 20v8M60 20v8M40 72v8M50 72v8M60 72v8M20 40h8M20 50h8M20 60h8M72 40h8M72 50h8M72 60h8" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/></svg>`,

        'avatar-gate': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%"><defs><linearGradient id="cf-gate" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#06b6d4"/><stop offset="100%" stop-color="#0e7490"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(#cf-gate)"/><path d="M32 30h16c14 0 24 9 24 20s-10 20-24 20h-16z" fill="#ffffff" fill-opacity="0.2" stroke="#ffffff" stroke-width="3.5" stroke-linejoin="round"/><path d="M18 39h14M18 61h14M72 50h14" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/><circle cx="72" cy="50" r="3.5" fill="#ffffff"/></svg>`,

        'avatar-bot': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%"><defs><linearGradient id="cf-bot" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#8b5cf6"/><stop offset="100%" stop-color="#6d28d9"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(#cf-bot)"/><line x1="50" y1="18" x2="50" y2="28" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="18" r="4" fill="#ffffff"/><rect x="25" y="28" width="50" height="44" rx="12" fill="#ffffff" fill-opacity="0.2" stroke="#ffffff" stroke-width="3.5"/><rect x="33" y="40" width="34" height="12" rx="6" fill="#ffffff"/><circle cx="42" cy="46" r="2.5" fill="#6d28d9"/><circle cx="58" cy="46" r="2.5" fill="#6d28d9"/><line x1="39" y1="61" x2="61" y2="61" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/><rect x="20" y="42" width="5" height="14" rx="2.5" fill="#ffffff"/><rect x="75" y="42" width="5" height="14" rx="2.5" fill="#ffffff"/></svg>`,

        'avatar-voltage': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%"><defs><linearGradient id="cf-volt" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(#cf-volt)"/><circle cx="50" cy="50" r="34" fill="#ffffff" fill-opacity="0.15" stroke="#ffffff" stroke-width="2" stroke-dasharray="4 4"/><path d="M54 22L32 52h18l-6 26 26-34H52l6-22z" fill="#ffffff" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/></svg>`,

        'avatar-atom': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%"><defs><linearGradient id="cf-atom" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(#cf-atom)"/><ellipse cx="50" cy="50" rx="36" ry="14" fill="none" stroke="#ffffff" stroke-width="3" transform="rotate(30 50 50)"/><ellipse cx="50" cy="50" rx="36" ry="14" fill="none" stroke="#ffffff" stroke-width="3" transform="rotate(-30 50 50)"/><circle cx="50" cy="50" r="7.5" fill="#ffffff"/><circle cx="78" cy="36" r="3.5" fill="#ffffff"/><circle cx="22" cy="64" r="3.5" fill="#ffffff"/></svg>`
    };
    window.DEFAULT_AVATAR_SVGS = DEFAULT_AVATAR_SVGS;

    function renderAvatarElement(targetEl, avatarKeyOrUrl, initial, color) {
        if (!targetEl) return;
        if (avatarKeyOrUrl && DEFAULT_AVATAR_SVGS[avatarKeyOrUrl]) {
            targetEl.innerHTML = DEFAULT_AVATAR_SVGS[avatarKeyOrUrl];
            targetEl.style.backgroundColor = 'transparent';
        } else if (avatarKeyOrUrl && (avatarKeyOrUrl.startsWith('http') || avatarKeyOrUrl.startsWith('data:'))) {
            targetEl.innerHTML = `<img src="${esc(avatarKeyOrUrl)}" alt="Avatar" onerror="this.parentElement.textContent='${initial}'; this.parentElement.style.backgroundColor='${color}';">`;
            targetEl.style.backgroundColor = 'transparent';
        } else {
            targetEl.textContent = initial || 'U';
            targetEl.style.backgroundColor = color || '#10b981';
        }
    }

    /* ────────────────── Toast Helper ────────────────── */
    function toast(msg, type = 'info') {
        if (window.CircuitFlowAuth?.showToast) {
            window.CircuitFlowAuth.showToast(msg, type);
        } else {
            alert(msg);
        }
    }

    /* ────────────────── Escape HTML ────────────────── */
    function esc(s) {
        if (!s) return '';
        const d = document.createElement('div');
        d.textContent = s;
        return d.innerHTML;
    }

    /* ─────────────── Initialize View ─────────────── */
    async function init() {
        setupEventListeners();

        // Check URL parameters:
        // 1. ?u=username OR ?id=userId (Public profile view)
        // 2. ?tab=community (Directly open community search tab)
        const params = new URLSearchParams(window.location.search);
        const targetUsername = params.get('u');
        const targetUserId = params.get('id') || params.get('user');
        const reqTab = params.get('tab');

        if (targetUsername || targetUserId) {
            isPublicView = true;
            publicTargetUser = targetUsername || targetUserId;
            await loadPublicProfile(publicTargetUser);
            return;
        }

        // Normal mode: Load dashboard
        await loadMyDashboard(reqTab);
    }

    /* ─────────────── Switch Tab Helper ─────────────── */
    function switchTab(tabName) {
        els.tabBtns.forEach(b => {
            if (b.dataset.tab === tabName) b.classList.add('active');
            else b.classList.remove('active');
        });

        els.tabPanes.forEach(p => {
            if (p.id === `pane-${tabName}`) p.classList.add('active');
            else p.classList.remove('active');
        });

        if (tabName === 'community') {
            if (!communityLoadedOnce) {
                communityLoadedOnce = true;
                searchCreators('');
            }
            if (els.communitySearchInput) els.communitySearchInput.focus();
        }
    }

    let communityLoadedOnce = false;

    /* ─────────────── Load Dashboard / Community ─────────────── */
    async function loadMyDashboard(defaultTab) {
        const client = window.supaClient || window.getSupabaseClient?.();
        if (!client) {
            setTimeout(() => loadMyDashboard(defaultTab), 50);
            return;
        }

        currentUser = window.CircuitFlowAuth?.getCurrentUser();
        if (!currentUser) {
            try {
                const { data: { session } } = await client.auth.getSession();
                currentUser = session?.user || null;
            } catch (e) {
                currentUser = null;
            }
        }

        // Always show the main content area
        els.content.classList.remove('hidden');
        els.content.style.removeProperty('display');

        if (!currentUser) {
            // Guest mode
            els.guestBanner.classList.remove('hidden');
            els.guestBanner.style.removeProperty('display');
            els.profileHeroSection.classList.add('hidden');

            // Set up circuits tab for guest
            els.circuitsActiveView.classList.add('hidden');
            els.circuitsLoginPrompt.classList.remove('hidden');
            els.circuitsLoginPrompt.style.removeProperty('display');

            if (!defaultTab || defaultTab === 'community') {
                switchTab('community');
            } else {
                switchTab('circuits');
            }
            return;
        }

        // Authenticated user mode
        els.guestBanner.classList.add('hidden');
        els.profileHeroSection.classList.remove('hidden');
        els.profileHeroSection.style.removeProperty('display');
        els.circuitsLoginPrompt.classList.add('hidden');
        els.circuitsActiveView.classList.remove('hidden');
        els.circuitsActiveView.style.removeProperty('display');

        // Paint cached circuits immediately while fetching fresh profile + circuits in parallel
        const cachedCircuits = window.CircuitFlowProject?.getCachedCircuits?.(currentUser.id);
        if (cachedCircuits) {
            userCircuits = cachedCircuits;
            updateStatsAndQuota();
            renderCircuitsList();
        }

        if (defaultTab === 'community') {
            switchTab('community');
        } else {
            switchTab('circuits');
        }

        // Run profile ensure + circuits list in parallel (eliminates waterfall & duplicate getUserProfile!)
        const [profile] = await Promise.all([
            window.CircuitFlowProject?.ensureUserProfile?.(currentUser),
            refreshCircuits(!cachedCircuits)
        ]);

        currentProfile = profile || null;
        renderProfileHeader(currentProfile, currentUser);
    }

    /* ─────────────── Load Public Profile ─────────────── */
    async function loadPublicProfile(target) {
        // Wait up to 3 seconds for Supabase client to initialize
        for (let i = 0; i < 30; i++) {
            if (window.supaClient || window.getSupabaseClient?.()) break;
            await new Promise(r => setTimeout(r, 100));
        }

        els.guestBanner.classList.add('hidden');
        els.content.classList.remove('hidden');

        // Adjust UI for public view
        els.profileHeroSection.classList.remove('hidden');
        els.publicBadge.classList.remove('hidden');
        els.ownerActions.classList.add('hidden');
        els.quotaBox.classList.add('hidden');
        els.filterBtnPrivate.classList.add('hidden');
        els.circuitsTabLabel.textContent = 'Public Circuits';

        // Check if visitor is signed in so we can show "Back to My Dashboard" button
        const user = window.CircuitFlowAuth?.getCurrentUser();
        if (user) {
            els.publicViewActions.classList.remove('hidden');
        }

        els.circuitsLoading.classList.remove('hidden');
        els.circuitsGrid.innerHTML = '';

        try {
            const profile = await window.CircuitFlowProject?.getUserProfile?.(target);
            if (!profile) {
                els.nameText.textContent = 'Creator Not Found';
                els.handle.textContent = '@' + target;
                els.bio.textContent = 'This profile could not be found or has not been created yet.';
                els.circuitsLoading.classList.add('hidden');
                els.circuitsEmpty.classList.remove('hidden');
                els.emptyTitle.textContent = 'No Profile Found';
                els.emptyText.textContent = 'The creator @' + target + ' does not exist or has not published circuits.';
                return;
            }

            renderProfileHeader(profile, null, true);

            // Fetch public circuits for this user
            const userId = profile.user_id || profile.id;
            const circuits = await window.CircuitFlowProject?.getUserPublicCircuits?.(userId);
            userCircuits = circuits || [];

            updateStatsAndQuota();
            renderCircuitsList();
        } catch (err) {
            console.error('[profile] loadPublicProfile error:', err);
        } finally {
            els.circuitsLoading.classList.add('hidden');
        }
    }

    /* ─────────────── Render Profile Header ─────────────── */
    function renderProfileHeader(profile, user, isPublic = false) {
        const username = profile?.username || (user?.email ? user.email.split('@')[0] : 'user');
        const fullName = profile?.full_name || username;
        const bio = profile?.bio || 'Circuit designer & digital logic enthusiast.';
        const avatarColor = profile?.avatar_color || '#10b981';
        const initial = (fullName.charAt(0) || username.charAt(0) || 'U').toUpperCase();
        const avatarUrl = profile?.avatar_url || null;

        renderAvatarElement(els.avatar, avatarUrl, initial, avatarColor);

        els.nameText.textContent = fullName;
        els.handle.textContent = '@' + username;
        els.bio.textContent = bio;

        // Keep navbar avatar in sync
        if (!isPublic) {
            window.CircuitFlowAuth?.updateUserAvatar?.(avatarUrl, initial, avatarColor);
        }

        // Joined date
        const createdAt = profile?.created_at || user?.created_at;
        if (createdAt) {
            const date = new Date(createdAt);
            els.statJoined.textContent = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        } else {
            els.statJoined.textContent = '2026';
        }
    }

    /* ─────────────── Refresh Circuits (Owner) ─────────── */
    async function refreshCircuits(showSpinner = true) {
        if (showSpinner && userCircuits.length === 0) {
            els.circuitsLoading.classList.remove('hidden');
        }
        els.circuitsEmpty.classList.add('hidden');

        try {
            userCircuits = await window.CircuitFlowProject?.listMyCircuits?.({ summaryOnly: true }) || [];
            updateStatsAndQuota();
            renderCircuitsList();
        } catch (err) {
            console.error('[profile] refreshCircuits error:', err);
        } finally {
            els.circuitsLoading.classList.add('hidden');
        }
    }

    /* ─────────────── Update Stats & Quota ─────────────── */
    function updateStatsAndQuota() {
        const total = userCircuits.length;
        const pubCount = isPublicView ? total : userCircuits.filter(c => c.is_public).length;
        const privCount = isPublicView ? 0 : (total - pubCount);

        els.statTotal.textContent = total;
        els.statPublic.textContent = pubCount;
        els.circuitsTabCount.textContent = total;

        els.countAll.textContent = total;
        els.countPublic.textContent = pubCount;
        if (els.countPrivate) els.countPrivate.textContent = privCount;

        // 10 Project Quota Meter
        const pct = Math.min(100, Math.round((total / MAX_QUOTA) * 100));
        els.quotaText.textContent = `${total} / ${MAX_QUOTA} used`;
        els.quotaFill.style.width = `${pct}%`;

        els.quotaFill.classList.remove('warning', 'danger');
        if (total >= MAX_QUOTA) {
            els.quotaFill.classList.add('danger');
            els.quotaHint.textContent = `Storage limit reached (${MAX_QUOTA}/${MAX_QUOTA}). Delete a circuit to make space.`;
            els.quotaHint.style.color = '#ef4444';
        } else if (total >= 8) {
            els.quotaFill.classList.add('warning');
            els.quotaHint.textContent = `Approaching limit (${total}/${MAX_QUOTA}). Free tier stores up to 10 circuits.`;
            els.quotaHint.style.color = '#f59e0b';
        } else {
            els.quotaHint.textContent = `Free tier allows up to ${MAX_QUOTA} stored logic circuits.`;
            els.quotaHint.style.color = 'var(--text-muted)';
        }
    }

    /* ─────────────── Render Circuits List ─────────────── */
    function renderCircuitsList() {
        els.circuitsGrid.innerHTML = '';

        // Filter circuits
        let filtered = userCircuits.filter(c => {
            if (isPublicView) return true;
            if (activeFilter === 'public') return c.is_public;
            if (activeFilter === 'private') return !c.is_public;
            return true;
        });

        // Search query filter
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase().trim();
            filtered = filtered.filter(c =>
                (c.name && c.name.toLowerCase().includes(q)) ||
                (c.description && c.description.toLowerCase().includes(q))
            );
        }

        if (filtered.length === 0) {
            els.circuitsEmpty.classList.remove('hidden');
            if (isPublicView) {
                els.emptyTitle.textContent = 'No published circuits';
                els.emptyText.textContent = 'This creator has not shared any public logic circuits yet.';
                els.emptyBtn.classList.add('hidden');
            } else if (searchQuery.trim()) {
                els.emptyTitle.textContent = 'No matching circuits';
                els.emptyText.textContent = `No saved circuits match "${esc(searchQuery)}".`;
                els.emptyBtn.classList.add('hidden');
            } else {
                els.emptyTitle.textContent = 'No circuits saved yet';
                els.emptyText.textContent = 'Open the simulator, build a schematic, and click Cloud Save to keep it in your account.';
                els.emptyBtn.classList.remove('hidden');
            }
            return;
        }

        els.circuitsEmpty.classList.add('hidden');

        filtered.forEach(c => {
            const card = document.createElement('div');
            card.className = 'circuit-card';

            const dateStr = new Date(c.updated_at || c.created_at).toLocaleDateString('en-US', {
                year: 'numeric', month: 'short', day: 'numeric'
            });

            const isPub = !!c.is_public;
            const badgeClass = isPub ? 'public' : 'private';
            const globeSvg = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>`;
            const lockSvg = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`;
            const badgeLabel = isPub ? `${globeSvg}<span>Public</span>` : `${lockSvg}<span>Private</span>`;
            const toggleLabel = isPub ? `${lockSvg}<span>Make Private</span>` : `${globeSvg}<span>Make Public</span>`;

            card.innerHTML = `
                <div class="circuit-card-top">
                    <div class="circuit-card-header">
                        <div class="circuit-title">${esc(c.name || 'Untitled Circuit')}</div>
                        <span class="circuit-badge ${badgeClass}">${badgeLabel}</span>
                    </div>
                    <div class="circuit-desc">${esc(c.description || 'No description provided.')}</div>
                    <div class="circuit-date">Updated ${dateStr}</div>
                </div>
                <div class="circuit-actions">
                    <button class="btn-sm btn-open-sim" data-id="${c.id}">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <polygon points="5 3 19 12 5 21 5 3"></polygon>
                        </svg>
                        Open in Simulator
                    </button>
                    ${!isPublicView ? `
                        <button class="btn-sm btn-toggle-vis" data-id="${c.id}" data-public="${isPub}">
                            ${toggleLabel}
                        </button>
                        <button class="btn-sm btn-del-circuit" data-id="${c.id}" title="Delete circuit">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </button>
                    ` : ''}
                </div>
            `;

            // Action: Open in Simulator (lazy-fetch circuit_data if loaded via summaryOnly)
            card.querySelector('.btn-open-sim').addEventListener('click', async (e) => {
                const btn = e.currentTarget;
                let circuitRow = c;
                if (!circuitRow.circuit_data) {
                    btn.disabled = true;
                    btn.textContent = 'Opening...';
                    circuitRow = await window.CircuitFlowProject?.loadCircuit?.(c.id);
                    if (!circuitRow) {
                        btn.disabled = false;
                        btn.textContent = 'Open in Simulator';
                        return;
                    }
                }
                let parsed = circuitRow.circuit_data;
                if (typeof parsed === 'string') {
                    try { parsed = JSON.parse(parsed); } catch (err) { parsed = {}; }
                }
                const payload = {
                    cloudId: circuitRow.id,
                    name: circuitRow.name,
                    description: circuitRow.description || '',
                    isPublic: !!circuitRow.is_public,
                    components: parsed?.components || [],
                    wires: parsed?.wires || []
                };
                try {
                    sessionStorage.setItem('circuitflow_load_circuit', JSON.stringify(payload));
                    localStorage.setItem('circuitflow_load_circuit', JSON.stringify(payload));
                } catch (err) {
                    console.warn('[profile] storage error', err);
                }
                window.location.href = `simulator.html?cloud_project=${c.id}`;
            });

            // Action: Toggle Public / Private
            const toggleBtn = card.querySelector('.btn-toggle-vis');
            if (toggleBtn) {
                toggleBtn.addEventListener('click', async () => {
                    toggleBtn.disabled = true;
                    toggleBtn.textContent = 'Updating...';
                    const newStatus = !isPub;
                    const res = await window.CircuitFlowProject?.toggleCircuitPublic(c.id, newStatus);
                    if (res) {
                        c.is_public = newStatus;
                        updateStatsAndQuota();
                        renderCircuitsList();
                    } else {
                        toggleBtn.disabled = false;
                        toggleBtn.innerHTML = toggleLabel;
                    }
                });
            }

            // Action: Delete circuit
            const delBtn = card.querySelector('.btn-del-circuit');
            if (delBtn) {
                delBtn.addEventListener('click', async () => {
                    const confirmed = window.CircuitFlowAuth?.showConfirmModal
                        ? await window.CircuitFlowAuth.showConfirmModal({
                            title: 'Delete Circuit',
                            message: `Permanently delete "${c.name || 'this circuit'}"? This action cannot be undone.`,
                            confirmText: 'Delete',
                            danger: true
                        })
                        : confirm(`Delete "${c.name}"? This cannot be undone.`);
                    if (!confirmed) return;
                    delBtn.disabled = true;
                    const ok = await window.CircuitFlowProject?.deleteCircuit(c.id);
                    if (ok) {
                        userCircuits = userCircuits.filter(item => item.id !== c.id);
                        updateStatsAndQuota();
                        renderCircuitsList();
                    } else {
                        delBtn.disabled = false;
                    }
                });
            }

            els.circuitsGrid.appendChild(card);
        });
    }

    /* ─────────────── Community Search (Tab 2) ─────────── */
    let searchDebounceTimer = null;
    async function searchCreators(query) {
        els.creatorsLoading.classList.remove('hidden');
        els.creatorsEmpty.classList.add('hidden');

        try {
            const results = await window.CircuitFlowProject?.searchUsers(query) || [];
            renderCreatorsList(results);
        } catch (err) {
            console.error('[profile] searchCreators error:', err);
        } finally {
            els.creatorsLoading.classList.add('hidden');
        }
    }

    function renderCreatorsList(creators) {
        els.creatorsGrid.innerHTML = '';

        if (!creators || creators.length === 0) {
            els.creatorsEmpty.classList.remove('hidden');
            return;
        }

        els.creatorsEmpty.classList.add('hidden');

        creators.forEach(u => {
            const card = document.createElement('div');
            card.className = 'creator-card';

            const username = u.username || 'creator';
            const fullName = u.full_name || username;
            const bio = u.bio || 'Circuitify creator & electronics explorer.';
            const avatarColor = u.avatar_color || '#10b981';
            const initial = (fullName.charAt(0) || username.charAt(0) || 'C').toUpperCase();

            card.innerHTML = `
                <div>
                    <div class="creator-header">
                        <div class="creator-avatar"></div>
                        <div class="creator-names">
                            <h3>${esc(fullName)}</h3>
                            <div class="creator-handle">@${esc(username)}</div>
                        </div>
                    </div>
                    <div class="creator-bio">${esc(bio)}</div>
                </div>
                <div class="creator-footer">
                    <span class="creator-badge">Community Member</span>
                    <a href="user-profile.html?u=${encodeURIComponent(username)}" class="btn btn-outline" style="font-size: 0.8rem; padding: 0.35rem 0.75rem;">
                        View Profile &rarr;
                    </a>
                </div>
            `;

            const avatarEl = card.querySelector('.creator-avatar');
            renderAvatarElement(avatarEl, u.avatar_url, initial, avatarColor);

            els.creatorsGrid.appendChild(card);
        });
    }

    /* ─────────────── Avatar Preview in Edit Modal ─────────────── */
    function updateEditAvatarPreview() {
        if (!els.editAvatarPreview) return;
        const displayName = els.editFullname?.value?.trim() || els.editUsername?.value?.trim() || 'U';
        const initial = displayName.charAt(0).toUpperCase() || 'U';

        renderAvatarElement(els.editAvatarPreview, editSelectedAvatarUrl, initial, selectedColor);

        if (els.presetInitialsView) {
            els.presetInitialsView.textContent = initial;
            els.presetInitialsView.style.backgroundColor = selectedColor;
        }
    }

    /* ─────────────── Edit Profile Modal ─────────────── */
    function openEditModal() {
        if (!currentProfile && !currentUser) return;

        const username = currentProfile?.username || (currentUser?.email ? currentUser.email.split('@')[0] : 'user');
        const fullName = currentProfile?.full_name || username;
        const bio = currentProfile?.bio || '';
        selectedColor = currentProfile?.avatar_color || '#10b981';
        editSelectedAvatarUrl = currentProfile?.avatar_url || '';

        els.editUsername.value = username;
        els.editFullname.value = fullName;
        els.editBio.value = bio;

        updateEditAvatarPreview();

        // Highlight active avatar preset button
        const activePresetKey = (editSelectedAvatarUrl && DEFAULT_AVATAR_SVGS[editSelectedAvatarUrl]) ? editSelectedAvatarUrl : 'initials';
        document.querySelectorAll('.avatar-preset-btn').forEach(btn => {
            if (btn.dataset.avatar === activePresetKey) {
                btn.classList.add('selected');
            } else {
                btn.classList.remove('selected');
            }
        });

        // Mark active color
        document.querySelectorAll('.color-option').forEach(opt => {
            if (opt.dataset.color === selectedColor) {
                opt.classList.add('selected');
            } else {
                opt.classList.remove('selected');
            }
        });

        // Username Handle is permanently uneditable in Edit Profile
        els.editUsername.readOnly = true;
        els.editUsername.disabled = true;
        els.editUsername.classList.add('cooldown-locked');
        if (els.usernameCooldownNotice) {
            els.usernameCooldownNotice.className = 'cooldown-notice active';
            els.usernameCooldownNotice.innerHTML = `
                <div style="display:flex;align-items:center;gap:0.45rem;">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                        <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                    </svg>
                    <span>Your <strong>@username</strong> handle is permanently locked and cannot be edited.</span>
                </div>
            `;
        }

        els.editModal.classList.remove('hidden');
    }

    function closeEditModal() {
        els.editModal.classList.add('hidden');
    }

    async function handleSaveProfile(e) {
        e.preventDefault();
        const username = (currentProfile?.username || els.editUsername.value || '').trim();
        const fullName = els.editFullname.value.trim();
        const bio = els.editBio.value.trim();

        if (!username) {
            toast('Username is required.', 'error');
            return;
        }

        const saveBtn = document.getElementById('btn-save-profile');
        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.textContent = 'Saving...';
        }

        const updated = await window.CircuitFlowProject?.updateUserProfile({
            username,
            full_name: fullName,
            bio,
            avatar_color: selectedColor,
            avatar_url: editSelectedAvatarUrl || null,
            isUsernameChanging: false
        });

        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.textContent = 'Save Changes';
        }

        if (updated && !updated.error) {
            currentProfile = updated;
            renderProfileHeader(updated, currentUser);
            closeEditModal();
        }
    }

    /* ─────────────── Copy Profile Link ─────────────── */
    function shareProfileLink() {
        const username = currentProfile?.username || els.handle.textContent.replace('@', '').trim();
        const url = `${window.location.origin}${window.location.pathname}?u=${encodeURIComponent(username)}`;

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(() => {
                toast('Public profile link copied to clipboard!', 'success');
            }).catch(() => {
                prompt('Copy your public profile link:', url);
            });
        } else {
            prompt('Copy your public profile link:', url);
        }
    }

    /* ─────────────── Setup Event Listeners ─────────── */
    function setupEventListeners() {
        // Guest banner buttons
        els.guestSigninBtn?.addEventListener('click', () => window.CircuitFlowAuth?.openAuthModal('signin'));
        els.guestSignupBtn?.addEventListener('click', () => window.CircuitFlowAuth?.openAuthModal('signup'));
        els.circuitsTabSigninBtn?.addEventListener('click', () => window.CircuitFlowAuth?.openAuthModal('signin'));

        // Tabs switching
        els.tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                switchTab(btn.dataset.tab);
            });
        });

        // Filter buttons (All / Public / Private)
        els.filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                els.filterBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                activeFilter = btn.dataset.filter;
                renderCircuitsList();
            });
        });

        // Search circuits input
        els.circuitSearchInput?.addEventListener('input', (e) => {
            searchQuery = e.target.value;
            renderCircuitsList();
        });

        // Search creators input (live debounce)
        els.communitySearchInput?.addEventListener('input', (e) => {
            const q = e.target.value;
            clearTimeout(searchDebounceTimer);
            searchDebounceTimer = setTimeout(() => {
                searchCreators(q);
            }, 250);
        });

        // Search button click
        els.btnSearchCreators?.addEventListener('click', () => {
            searchCreators(els.communitySearchInput?.value || '');
        });

        // Clear button click
        els.btnClearCreators?.addEventListener('click', () => {
            if (els.communitySearchInput) els.communitySearchInput.value = '';
            searchCreators('');
        });

        // Enter key in search input
        els.communitySearchInput?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                searchCreators(e.target.value);
            }
        });

        // Edit Profile modal trigger & close
        els.btnEditProfile?.addEventListener('click', openEditModal);
        els.btnCancelEdit?.addEventListener('click', closeEditModal);
        els.editModal?.addEventListener('click', (e) => {
            if (e.target === els.editModal) closeEditModal();
        });
        els.editForm?.addEventListener('submit', handleSaveProfile);

        // Share profile button
        els.btnShareProfile?.addEventListener('click', shareProfileLink);

        // Settings button
        els.btnOpenSettings?.addEventListener('click', (e) => {
            // Default <a> tag navigates cleanly to settings.html
        });

        // Avatar preset clicks
        els.avatarOptionsGrid?.addEventListener('click', (e) => {
            const btn = e.target.closest('.avatar-preset-btn');
            if (!btn) return;
            const chosen = btn.dataset.avatar;
            document.querySelectorAll('.avatar-preset-btn').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');

            if (chosen === 'initials') {
                editSelectedAvatarUrl = '';
            } else {
                editSelectedAvatarUrl = chosen;
            }
            updateEditAvatarPreview();
        });

        // Color palette selection in modal
        els.colorPalette?.addEventListener('click', (e) => {
            const opt = e.target.closest('.color-option');
            if (!opt) return;
            document.querySelectorAll('.color-option').forEach(o => o.classList.remove('selected'));
            opt.classList.add('selected');
            selectedColor = opt.dataset.color;
            updateEditAvatarPreview();
        });

        // Real-time update avatar preview on display name / username typing
        els.editFullname?.addEventListener('input', () => {
            updateEditAvatarPreview();
        });
        els.editUsername?.addEventListener('input', () => {
            updateEditAvatarPreview();
        });

        // Listen for Auth State changes (skip redundant INITIAL_SESSION & same-user SIGNED_IN)
        const client = window.supaClient || window.getSupabaseClient?.();
        if (client?.auth) {
            client.auth.onAuthStateChange(async (event, session) => {
                if (event === 'INITIAL_SESSION') return;
                const nextUser = session?.user || null;
                if (event === 'SIGNED_IN' && currentUser?.id && nextUser?.id === currentUser.id) {
                    return;
                }
                if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
                    currentUser = nextUser;
                    if (!isPublicView) {
                        await loadMyDashboard();
                    }
                } else if (event === 'SIGNED_OUT') {
                    currentUser = null;
                    currentProfile = null;
                    userCircuits = [];
                    if (!isPublicView) {
                        await loadMyDashboard('community');
                    }
                }
            });
        }
    }

    // Auto-initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
