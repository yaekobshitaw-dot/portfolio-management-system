-- Run manually as needed after applying 20261217_admin_revoked_tokens.sql.
-- The predicate deliberately preserves every unexpired revocation record.
DELETE FROM public.admin_revoked_tokens
WHERE expires_at <= now();
