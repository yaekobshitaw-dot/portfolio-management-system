ALTER TABLE public.messages
    ADD COLUMN IF NOT EXISTS submission_key uuid;

CREATE UNIQUE INDEX IF NOT EXISTS messages_submission_key_uidx
    ON public.messages (submission_key);

CREATE TABLE IF NOT EXISTS public.blog_posts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    title text NOT NULL CHECK (btrim(title) <> ''),
    slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    description text NOT NULL CHECK (btrim(description) <> ''),
    content text NOT NULL CHECK (btrim(content) <> ''),
    category text NOT NULL CHECK (btrim(category) <> ''),
    tags text[] NOT NULL DEFAULT ARRAY[]::text[],
    image_url text,
    status text NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'published')),
    published_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS blog_posts_published_at_idx
    ON public.blog_posts (published_at DESC, id DESC)
    WHERE status = 'published';
CREATE INDEX IF NOT EXISTS blog_posts_status_created_at_idx
    ON public.blog_posts (status, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS blog_posts_category_published_at_idx
    ON public.blog_posts (category, published_at DESC, id DESC)
    WHERE status = 'published';

CREATE TABLE IF NOT EXISTS public.admin_notifications (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    source_message_id uuid UNIQUE
        REFERENCES public.messages (id) ON DELETE CASCADE,
    title text NOT NULL CHECK (btrim(title) <> ''),
    message text NOT NULL CHECK (btrim(message) <> ''),
    is_read boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_notifications_created_at_idx
    ON public.admin_notifications (created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS admin_notifications_unread_created_at_idx
    ON public.admin_notifications (created_at DESC, id DESC)
    WHERE is_read = false;

ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_notifications ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.blog_posts FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.admin_notifications FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.blog_posts TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.admin_notifications TO service_role;

DROP POLICY IF EXISTS blog_posts_service_role_access ON public.blog_posts;
CREATE POLICY blog_posts_service_role_access
    ON public.blog_posts
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS admin_notifications_service_role_access
    ON public.admin_notifications;
CREATE POLICY admin_notifications_service_role_access
    ON public.admin_notifications
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

DROP TRIGGER IF EXISTS blog_posts_set_updated_at ON public.blog_posts;
CREATE TRIGGER blog_posts_set_updated_at
    BEFORE UPDATE ON public.blog_posts
    FOR EACH ROW EXECUTE FUNCTION public.set_portfolio_updated_at();
