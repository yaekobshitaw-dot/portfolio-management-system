CREATE TABLE public.admin_revoked_tokens (
    jti text PRIMARY KEY,
    admin_id uuid NOT NULL REFERENCES public.admins (id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL,
    created_at timestamptz DEFAULT now()
);

CREATE INDEX admin_revoked_tokens_expires_at_idx
    ON public.admin_revoked_tokens (expires_at);

-- Safe manual cleanup: this only removes tokens that can no longer be valid.
-- DELETE FROM public.admin_revoked_tokens WHERE expires_at <= now();
