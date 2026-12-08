-- ====================================================================
-- Circuitify: User Profile, Username Rules & 30-Day Rate Limit
-- Run this in your Supabase Dashboard -> SQL Editor -> Run
-- ====================================================================

-- 1. Ensure required columns exist on the profiles table
ALTER TABLE public.profiles 
    ADD COLUMN IF NOT EXISTS full_name text,
    ADD COLUMN IF NOT EXISTS bio text,
    ADD COLUMN IF NOT EXISTS avatar_color text DEFAULT '#10b981',
    ADD COLUMN IF NOT EXISTS avatar_url text,
    ADD COLUMN IF NOT EXISTS username_changed_at timestamptz;

-- 2. Clear accidental lock on existing accounts (so username is editable until explicitly changed)
UPDATE public.profiles 
SET username_changed_at = NULL 
WHERE username_changed_at IS NOT NULL;

-- 2. Enforce username format rule:
--    Allows letters (a-z, A-Z), digits (0-9), dots (.), hyphens (-), and underscores (_)
--    Length between 3 and 32 characters
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS username_format_check;
ALTER TABLE public.profiles 
    ADD CONSTRAINT username_format_check 
    CHECK (username ~* '^[a-zA-Z0-9._-]{3,32}$');

-- 3. Trigger Function: Enforce 30-day (once per month) rate limit on username changes
CREATE OR REPLACE FUNCTION public.check_username_cooldown()
RETURNS TRIGGER AS $$
BEGIN
    -- Only enforce cooldown when the username is actually changed
    IF (OLD.username IS NOT NULL AND NEW.username IS NOT NULL AND LOWER(OLD.username) <> LOWER(NEW.username)) THEN
        IF OLD.username_changed_at IS NOT NULL AND (now() - OLD.username_changed_at) < INTERVAL '30 days' THEN
            RAISE EXCEPTION 'Username can only be changed once per month (30 days). Last changed at %', OLD.username_changed_at;
        END IF;
        -- Record the timestamp of this change
        NEW.username_changed_at := now();
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4. Attach trigger to public.profiles
DROP TRIGGER IF EXISTS trg_check_username_cooldown ON public.profiles;
CREATE TRIGGER trg_check_username_cooldown
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.check_username_cooldown();


