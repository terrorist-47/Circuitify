// js/supabase/project.js
// Cloud project save / load / starter logic for Circuitify
// Features: 10-project quota, public/private toggle, creator search, public profiles

(function () {
    'use strict';

    const MAX_PROJECTS_LIMIT = 10;
    const CIRCUIT_SUMMARY_COLS = 'id, user_id, name, description, is_public, created_at, updated_at';
    const profileCacheByUid = new Map();
    const profileInflightByUid = new Map();
    const CIRCUITS_CACHE_PREFIX = 'cf_cache_circuits_';

    function getClient() {
        return window.supaClient || (window.getSupabaseClient ? window.getSupabaseClient() : null);
    }

    function readCircuitsCache(uid) {
        if (!uid) return null;
        try {
            const raw = sessionStorage.getItem(CIRCUITS_CACHE_PREFIX + uid);
            return raw ? JSON.parse(raw) : null;
        } catch (_) {
            return null;
        }
    }

    function writeCircuitsCache(uid, list) {
        if (!uid || !Array.isArray(list)) return;
        try {
            const slim = list.map(({ circuit_data, ...rest }) => rest);
            sessionStorage.setItem(CIRCUITS_CACHE_PREFIX + uid, JSON.stringify(slim));
        } catch (_) {}
    }

    function invalidateCircuitsCache(uid) {
        if (!uid) return;
        try { sessionStorage.removeItem(CIRCUITS_CACHE_PREFIX + uid); } catch (_) {}
    }

    function toast(msg, type) {
        if (window.CircuitFlowAuth?.showToast) {
            window.CircuitFlowAuth.showToast(msg, type);
            return;
        }
        if (typeof window.showSimToast === 'function') {
            window.showSimToast(msg, type);
            return;
        }
        console.log('[project]', msg);
    }

    async function getUser() {
        const cachedUser = window.CircuitFlowAuth?.getCurrentUser?.();
        if (cachedUser?.id) return cachedUser;

        const client = getClient();
        if (!client) return null;
        try {
            const { data: { session } } = await client.auth.getSession();
            return session?.user || null;
        } catch (e) {
            console.warn('[project] getUser error', e);
            return null;
        }
    }

    /* ──────────── Ensure user profile in profiles table ───────── */
    async function ensureUserProfile(user, forceRefresh = false) {
        const client = getClient();
        if (!client || !user) return null;

        if (!forceRefresh && profileCacheByUid.has(user.id)) {
            return profileCacheByUid.get(user.id);
        }
        if (profileInflightByUid.has(user.id)) {
            return profileInflightByUid.get(user.id);
        }

        const task = (async () => {
            try {
                const email = user.email || '';
                const defaultUsername = email ? email.split('@')[0] : 'user';

                const { data: existing } = await client
                    .from('profiles')
                    .select('*')
                    .or(`user_id.eq.${user.id},id.eq.${user.id}`)
                    .maybeSingle();

                if (existing) {
                    profileCacheByUid.set(user.id, existing);
                    return existing;
                }

                const payload = {
                    id: user.id,
                    user_id: user.id,
                    username: defaultUsername,
                    full_name: user.user_metadata?.full_name || defaultUsername,
                    bio: 'Circuit designer & digital logic enthusiast.',
                    avatar_color: '#10b981',
                    avatar_url: user.user_metadata?.avatar_url || null,
                    username_changed_at: null,
                    created_at: new Date().toISOString()
                };

                const { data: inserted, error: insertErr } = await client.from('profiles').insert([payload]).select();
                if (!insertErr && inserted?.[0]) {
                    profileCacheByUid.set(user.id, inserted[0]);
                    return inserted[0];
                }

                const fallback = await client.from('profiles').insert([{
                    user_id: user.id,
                    username: defaultUsername
                }]).select();
                if (!fallback.error && fallback.data?.[0]) {
                    profileCacheByUid.set(user.id, fallback.data[0]);
                    return fallback.data[0];
                }
            } catch (err) {
                console.warn('[profiles] ensureUserProfile warning:', err);
            } finally {
                profileInflightByUid.delete(user.id);
            }
            return null;
        })();

        profileInflightByUid.set(user.id, task);
        return task;
    }

    /* ──────────── Starter project hook ───────── */
    async function ensureStarterProject(user) {
        if (user) {
            return await ensureUserProfile(user);
        }
        return null;
    }

    /* ──────────── Save current circuit to cloud ───────── */
    async function saveCircuitToCloud(name, description, circuitData, isPublic) {
        const client = getClient();
        if (!client) { toast('Database client not ready.', 'error'); return null; }

        const user = await getUser();
        if (!user) { toast('Please sign in to save circuits to the cloud.', 'error'); return null; }

        // Check project quota (Max 10 projects)
        try {
            const { count, error: countErr } = await client
                .from('circuits')
                .select('*', { count: 'exact', head: true })
                .eq('user_id', user.id);

            if (!countErr && typeof count === 'number' && count >= MAX_PROJECTS_LIMIT) {
                toast(`Project storage limit reached (${count}/${MAX_PROJECTS_LIMIT}). Please delete a circuit before creating a new one.`, 'error');
                return { error: 'QUOTA_REACHED', message: `Storage limit reached (max ${MAX_PROJECTS_LIMIT}).` };
            }
        } catch (err) {
            console.warn('[project] count check error', err);
        }

        const payload = {
            user_id: user.id,
            name: name || 'Untitled Circuit',
            description: description || '',
            circuit_data: circuitData,
            is_public: !!isPublic,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        const { data, error } = await client.from('circuits').insert([payload]).select();
        if (error) { toast('Save failed: ' + error.message, 'error'); return null; }
        invalidateCircuitsCache(user.id);
        toast('Circuit saved to cloud project table!', 'success');
        return data?.[0] || null;
    }

    /* ──────────── Update an existing circuit ───────────── */
    async function updateCircuit(circuitId, updates) {
        const client = getClient();
        if (!client) return null;

        const user = await getUser();
        if (!user) { toast('Please sign in first.', 'error'); return null; }

        updates.updated_at = new Date().toISOString();
        const { data, error } = await client.from('circuits')
            .update(updates)
            .eq('id', circuitId)
            .eq('user_id', user.id)
            .select();
        if (error) { toast('Update failed: ' + error.message, 'error'); return null; }
        invalidateCircuitsCache(user.id);
        toast('Circuit updated!', 'success');
        return data?.[0] || null;
    }

    /* ──────────── Toggle Circuit Public / Private ───────────── */
    async function toggleCircuitPublic(circuitId, isPublic) {
        const client = getClient();
        if (!client) return null;

        const user = await getUser();
        if (!user) { toast('Please sign in first.', 'error'); return null; }

        const { data, error } = await client.from('circuits')
            .update({
                is_public: !!isPublic,
                updated_at: new Date().toISOString()
            })
            .eq('id', circuitId)
            .eq('user_id', user.id)
            .select();

        if (error) {
            toast('Failed to update visibility: ' + error.message, 'error');
            return null;
        }

        invalidateCircuitsCache(user.id);
        toast(isPublic ? 'Circuit is now Public on your profile!' : 'Circuit is now Private.', 'success');
        return data?.[0] || null;
    }

    /* ──────────── List user's circuits ─────────────────── */
    async function listMyCircuits(options = {}) {
        const client = getClient();
        if (!client) return [];

        const user = await getUser();
        if (!user) return [];

        const cols = options.summaryOnly ? CIRCUIT_SUMMARY_COLS : '*';
        const { data, error } = await client.from('circuits')
            .select(cols)
            .eq('user_id', user.id)
            .order('updated_at', { ascending: false });
        if (error) {
            console.error('[project] list error', error);
            return [];
        }
        const list = data || [];
        writeCircuitsCache(user.id, list);
        return list;
    }

    function getCachedCircuits(uid) {
        return readCircuitsCache(uid);
    }

    /* ──────────── Get Project Count ────────────────────── */
    async function getProjectCount(userId) {
        const client = getClient();
        if (!client) return 0;

        const uid = userId || (await getUser())?.id;
        if (!uid) return 0;

        try {
            const { count, error } = await client
                .from('circuits')
                .select('*', { count: 'exact', head: true })
                .eq('user_id', uid);
            return error ? 0 : (count || 0);
        } catch (e) {
            return 0;
        }
    }

    /* ──────────── Load a single circuit by id ─────────── */
    async function loadCircuit(circuitId) {
        const client = getClient();
        if (!client) return null;

        const { data, error } = await client.from('circuits')
            .select('*')
            .eq('id', circuitId)
            .single();
        if (error) { toast('Failed to load circuit: ' + error.message, 'error'); return null; }
        return data;
    }

    /* ──────────── Delete a circuit ─────────────────────── */
    async function deleteCircuit(circuitId) {
        const client = getClient();
        if (!client) return false;

        const user = await getUser();
        if (!user) return false;

        const { error } = await client.from('circuits')
            .delete()
            .eq('id', circuitId)
            .eq('user_id', user.id);
        if (error) { toast('Delete failed: ' + error.message, 'error'); return false; }
        invalidateCircuitsCache(user.id);
        toast('Circuit deleted.', 'info');
        return true;
    }

    /* ──────────── Search Users / Community ────────────── */
    async function searchUsers(query) {
        const client = getClient();
        if (!client) return [];
        const q = (query || '').trim();

        try {
            let req = client.from('profiles').select('*');

            if (q) {
                req = req.or(`username.ilike.%${q}%,full_name.ilike.%${q}%`);
            } else {
                req = req.order('created_at', { ascending: false });
            }

            let { data, error } = await req.limit(30);

            if (error) {
                // If failed due to full_name column not in schema, fallback to username only
                if (q && error.message && error.message.includes('full_name')) {
                    const fallback = await client
                        .from('profiles')
                        .select('*')
                        .ilike('username', `%${q}%`)
                        .limit(30);
                    return fallback.data || [];
                }
                console.warn('[project] searchUsers error', error);
                return [];
            }
            return data || [];
        } catch (e) {
            console.warn('[project] searchUsers exception', e);
            return [];
        }
    }

    /* ──────────── Get User Profile ────────────────────── */
    async function getUserProfile(userIdOrUsername) {
        const client = getClient();
        if (!client) return null;

        let target = userIdOrUsername;
        if (!target) {
            const user = await getUser();
            target = user?.id;
        }
        if (!target) return null;

        target = String(target).trim();
        const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(target);

        try {
            let req = client.from('profiles').select('*');

            if (isUUID) {
                // Target is a valid UUID — match against id or user_id
                req = req.or(`id.eq.${target},user_id.eq.${target}`);
            } else {
                // Target is a username string — match case-insensitively
                req = req.ilike('username', target);
            }

            const { data, error } = await req.maybeSingle();

            if (error) {
                console.warn('[project] getUserProfile error', error);
                // Fallback attempt for non-UUID: exact match
                if (!isUUID) {
                    const fallback = await client.from('profiles').select('*').eq('username', target).maybeSingle();
                    return fallback.data || null;
                }
                return null;
            }

            // If avatar_url or full_name is missing from table row but present in auth user metadata for current user:
            const user = await getUser();
            if (data && user && (user.id === data.user_id || user.id === data.id)) {
                if (!data.avatar_url && user.user_metadata?.avatar_url) {
                    data.avatar_url = user.user_metadata.avatar_url;
                }
                if (!data.full_name && user.user_metadata?.full_name) {
                    data.full_name = user.user_metadata.full_name;
                }
            }

            return data;
        } catch (e) {
            console.warn('[project] getUserProfile exception', e);
            return null;
        }
    }

    /* ──────────── Upload Avatar Image Helper ─────────── */
    async function uploadAvatarImage(file) {
        const client = getClient();
        const user = await getUser();
        if (!file) return null;

        if (!file.type || !file.type.startsWith('image/')) {
            toast('Please select a valid image file (PNG, JPG, WEBP, or GIF).', 'error');
            return null;
        }

        if (file.size > 5 * 1024 * 1024) {
            toast('Image file size must be less than 5MB.', 'error');
            return null;
        }

        // 1. Try uploading to Supabase Storage bucket 'avatars'
        if (client && user) {
            try {
                const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
                const filePath = `${user.id}/${Date.now()}.${ext}`;

                const { data: uploadData, error: uploadErr } = await client.storage
                    .from('avatars')
                    .upload(filePath, file, { cacheControl: '3600', upsert: true });

                if (!uploadErr && uploadData) {
                    const { data: urlData } = client.storage.from('avatars').getPublicUrl(filePath);
                    if (urlData?.publicUrl) {
                        return urlData.publicUrl;
                    }
                } else if (uploadErr) {
                    console.warn('[storage] avatars bucket notice:', uploadErr.message);
                }
            } catch (storageEx) {
                console.warn('[storage] storage exception:', storageEx);
            }
        }

        // 2. Client-side fallback: Convert to Data URL (works without storage bucket setup)
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => {
                toast('Failed to read image file.', 'error');
                resolve(null);
            };
            reader.readAsDataURL(file);
        });
    }

    /* ──────────── Update User Profile ─────────────────── */
    async function updateUserProfile(profileData) {
        const client = getClient();
        if (!client) return null;

        const user = await getUser();
        if (!user) { toast('Please sign in first.', 'error'); return null; }

        // Validate username format: allows letters, numbers, dot (.), hyphen (-), underscore (_)
        const rawUsername = (profileData.username || '').trim();
        const validUsernamePattern = /^[a-zA-Z0-9._-]{3,32}$/;
        if (!validUsernamePattern.test(rawUsername)) {
            toast('Username must be 3-32 characters long and only contain letters, numbers, dots (.), hyphens (-), or underscores (_).', 'error');
            return null;
        }

        try {
            // Also save to user metadata so avatar and name are instantly cached and never lost
            try {
                await client.auth.updateUser({
                    data: {
                        avatar_url: profileData.avatar_url || null,
                        full_name: profileData.full_name || rawUsername
                    }
                });
            } catch (authMetaErr) {
                console.warn('[auth] user_metadata update notice:', authMetaErr);
            }

            // Check existing profile to see if username is being changed and enforce 30-day cooldown
            const { data: existingProfile } = await client
                .from('profiles')
                .select('*')
                .or(`user_id.eq.${user.id},id.eq.${user.id}`)
                .maybeSingle();

            const updates = {
                full_name: profileData.full_name !== undefined ? profileData.full_name.trim() : '',
                bio: profileData.bio !== undefined ? profileData.bio.trim() : '',
                avatar_color: profileData.avatar_color || '#10b981',
                avatar_url: profileData.avatar_url || null,
                updated_at: new Date().toISOString()
            };

            const currentDbUsername = (existingProfile?.username || '').trim().toLowerCase();
            const fallbackUsername = (user?.email ? user.email.split('@')[0] : '').trim().toLowerCase();
            const currentUsername = currentDbUsername || fallbackUsername;
            const newUsername = rawUsername.toLowerCase();

            // A username is ONLY considered changing if explicitly flagged by caller OR if a non-empty old username exists and differs
            let isUsernameChanging = false;
            if (typeof profileData.isUsernameChanging === 'boolean') {
                isUsernameChanging = profileData.isUsernameChanging;
            } else if (currentUsername) {
                isUsernameChanging = (currentUsername !== newUsername);
            }

            // Username handle is locked once set; preserve existing username
            if (existingProfile?.username) {
                updates.username = existingProfile.username;
            } else {
                updates.username = rawUsername;
            }

            let currentUpdates = { ...updates };
            let hadMissingColumns = false;

            let { data, error } = await client
                .from('profiles')
                .update(currentUpdates)
                .or(`user_id.eq.${user.id},id.eq.${user.id}`)
                .select();

            // Auto-recovery: If database schema is missing columns (e.g. avatar_url, full_name, bio, username_changed_at),
            // dynamically remove the missing column and retry updating the remaining columns!
            while (error && error.message && error.message.includes('schema cache')) {
                const match = error.message.match(/Could not find the '([^']+)' column/);
                if (match && match[1] && currentUpdates[match[1]] !== undefined) {
                    console.warn(`[profiles] Column '${match[1]}' not in database schema, retrying without it.`);
                    delete currentUpdates[match[1]];
                    hadMissingColumns = true;
                    const retry = await client
                        .from('profiles')
                        .update(currentUpdates)
                        .or(`user_id.eq.${user.id},id.eq.${user.id}`)
                        .select();
                    data = retry.data;
                    error = retry.error;
                } else {
                    break;
                }
            }

            if (error) {
                if (error.message && error.message.includes('30 days')) {
                    toast('Database restriction: Username can only be changed once every 30 days.', 'error');
                } else {
                    toast('Profile update failed: ' + error.message, 'error');
                }
                return null;
            }

            if (hadMissingColumns) {
                toast('Avatar saved! Please run the SQL in Supabase SQL Editor to add the avatar_url column.', 'info');
            } else {
                toast('Profile updated successfully!', 'success');
            }

            const resultProfile = {
                ...(existingProfile || {}),
                ...(data?.[0] || {}),
                ...updates
            };
            if (!isUsernameChanging) {
                resultProfile.username_changed_at = existingProfile?.username_changed_at || null;
            }
            return resultProfile;
        } catch (e) {
            console.error('[project] updateUserProfile exception', e);
            toast('Profile update failed.', 'error');
            return null;
        }
    }

    /* ──────────── Reset / Unlock Username Cooldown ────── */
    async function unlockUsernameCooldown() {
        const client = getClient();
        if (!client) return false;
        const user = await getUser();
        if (!user) return false;

        try {
            const { error } = await client
                .from('profiles')
                .update({ username_changed_at: null })
                .or(`user_id.eq.${user.id},id.eq.${user.id}`);

            if (error) {
                console.warn('[project] unlockUsernameCooldown error', error.message);
                return false;
            }
            toast('Username unlocked! You can now change your username handle.', 'success');
            return true;
        } catch (e) {
            console.warn('[project] unlockUsernameCooldown exception', e);
            return false;
        }
    }

    /* ──────────── Get User's Public Circuits ──────────── */
    async function getUserPublicCircuits(userId) {
        const client = getClient();
        if (!client || !userId) return [];

        try {
            const { data, error } = await client
                .from('circuits')
                .select('*')
                .eq('user_id', userId)
                .eq('is_public', true)
                .order('updated_at', { ascending: false });

            if (error) {
                console.warn('[project] getUserPublicCircuits error', error);
                return [];
            }
            return data || [];
        } catch (e) {
            console.warn('[project] getUserPublicCircuits exception', e);
            return [];
        }
    }

    /* ──────────── Public API ──────────────────────────── */
    window.CircuitFlowProject = {
        MAX_PROJECTS_LIMIT,
        saveCircuitToCloud,
        updateCircuit,
        toggleCircuitPublic,
        listMyCircuits,
        getCachedCircuits,
        getProjectCount,
        loadCircuit,
        deleteCircuit,
        ensureStarterProject,
        ensureUserProfile,
        searchUsers,
        getUserProfile,
        updateUserProfile,
        unlockUsernameCooldown,
        uploadAvatarImage,
        getUserPublicCircuits
    };
})();
