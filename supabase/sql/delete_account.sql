-- ====================================================================
-- Circuitify: Self-Service Account Deletion RPC
-- Run this in your Supabase Dashboard -> SQL Editor -> Run
-- ====================================================================

CREATE OR REPLACE FUNCTION public.delete_own_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_uid uuid := auth.uid();
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    -- Remove user-owned application data first
    DELETE FROM public.circuits WHERE user_id = v_uid;
    DELETE FROM public.profiles WHERE user_id = v_uid OR id = v_uid;

    -- Remove the authentication account itself
    DELETE FROM auth.users WHERE id = v_uid;
END;
$$;

-- Restrict execution strictly to signed-in users
REVOKE ALL ON FUNCTION public.delete_own_account() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.delete_own_account() FROM anon;
GRANT EXECUTE ON FUNCTION public.delete_own_account() TO authenticated;

