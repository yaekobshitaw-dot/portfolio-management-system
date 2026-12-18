CREATE TABLE IF NOT EXISTS public.admins (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL CHECK (btrim(email) <> ''),
    password_hash text NOT NULL,
    full_name text NOT NULL CHECK (btrim(full_name) <> ''),
    is_active boolean NOT NULL DEFAULT true,
    last_login_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS admins_email_lower_uidx
    ON public.admins (lower(email));

CREATE TABLE IF NOT EXISTS public.site_settings (
    id boolean PRIMARY KEY DEFAULT true CHECK (id),
    settings jsonb NOT NULL DEFAULT '{}'::jsonb,
    updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.site_settings FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.site_settings FROM service_role;
GRANT SELECT, INSERT, UPDATE ON TABLE public.site_settings TO service_role;

DROP POLICY IF EXISTS site_settings_service_role_access ON public.site_settings;
CREATE POLICY site_settings_service_role_access
    ON public.site_settings
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

INSERT INTO public.site_settings (id, settings)
VALUES (
    true,
    '{
      "website_name": "",
      "website_title": "",
      "website_description": "",
      "logo_url": "",
      "favicon_url": "",
      "theme": "dark",
      "primary_color": "#78ff61",
      "seo_title": "",
      "seo_description": "",
      "meta_keywords": "",
      "og_image_url": "",
      "footer_text": "",
      "copyright_text": "",
      "footer_show_admin_link": true,
      "maintenance_mode": false,
      "maintenance_message": "We are making a few improvements. Please check back soon.",
      "default_language": "en",
      "timezone": "UTC",
      "social_twitter_url": "",
      "social_instagram_url": "",
      "social_facebook_url": "",
      "social_youtube_url": ""
    }'::jsonb
)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.profiles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name text NOT NULL CHECK (btrim(full_name) <> ''),
    headline text,
    bio text,
    email text,
    phone text,
    location text,
    avatar_url text,
    resume_url text,
    website_url text,
    linkedin_url text,
    github_url text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.education (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
    institution text NOT NULL CHECK (btrim(institution) <> ''),
    degree text,
    field_of_study text,
    start_date date,
    end_date date,
    is_current boolean NOT NULL DEFAULT false,
    description text,
    sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date),
    CHECK (NOT is_current OR end_date IS NULL)
);

CREATE TABLE IF NOT EXISTS public.skills (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
    name text NOT NULL CHECK (btrim(name) <> ''),
    category text,
    proficiency smallint CHECK (proficiency BETWEEN 0 AND 100),
    sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (profile_id, name)
);

CREATE TABLE IF NOT EXISTS public.projects (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
    title text NOT NULL CHECK (btrim(title) <> ''),
    slug text,
    summary text,
    description text,
    image_url text,
    project_url text,
    source_url text,
    technologies text[] NOT NULL DEFAULT ARRAY[]::text[],
    status text NOT NULL DEFAULT 'completed'
        CHECK (status IN ('planned', 'in_progress', 'completed', 'archived')),
    started_on date,
    completed_on date,
    is_featured boolean NOT NULL DEFAULT false,
    sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (profile_id, slug),
    CHECK (completed_on IS NULL OR started_on IS NULL OR completed_on >= started_on)
);

CREATE TABLE IF NOT EXISTS public.experiences (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
    company text NOT NULL CHECK (btrim(company) <> ''),
    job_title text NOT NULL CHECK (btrim(job_title) <> ''),
    employment_type text,
    location text,
    description text,
    start_date date NOT NULL,
    end_date date,
    is_current boolean NOT NULL DEFAULT false,
    sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CHECK (end_date IS NULL OR end_date >= start_date),
    CHECK (NOT is_current OR end_date IS NULL)
);

CREATE TABLE IF NOT EXISTS public.services (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
    title text NOT NULL CHECK (btrim(title) <> ''),
    description text,
    icon text,
    is_active boolean NOT NULL DEFAULT true,
    sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_name text NOT NULL CHECK (btrim(sender_name) <> ''),
    sender_email text NOT NULL CHECK (btrim(sender_email) <> ''),
    subject text,
    body text NOT NULL CHECK (btrim(body) <> ''),
    status text NOT NULL DEFAULT 'new'
        CHECK (status IN ('new', 'read', 'replied', 'archived')),
    read_at timestamptz,
    replied_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS education_profile_sort_idx
    ON public.education (profile_id, sort_order);
CREATE INDEX IF NOT EXISTS skills_profile_sort_idx
    ON public.skills (profile_id, sort_order);
CREATE INDEX IF NOT EXISTS projects_profile_sort_idx
    ON public.projects (profile_id, sort_order);
CREATE INDEX IF NOT EXISTS projects_profile_featured_idx
    ON public.projects (profile_id, is_featured);
CREATE INDEX IF NOT EXISTS experiences_profile_sort_idx
    ON public.experiences (profile_id, sort_order);
CREATE INDEX IF NOT EXISTS services_profile_sort_idx
    ON public.services (profile_id, sort_order);
CREATE INDEX IF NOT EXISTS messages_created_at_idx
    ON public.messages (created_at DESC);
CREATE INDEX IF NOT EXISTS messages_status_created_at_idx
    ON public.messages (status, created_at DESC);

CREATE OR REPLACE FUNCTION public.set_portfolio_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at := pg_catalog.now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS admins_set_updated_at ON public.admins;
CREATE TRIGGER admins_set_updated_at
    BEFORE UPDATE ON public.admins
    FOR EACH ROW EXECUTE FUNCTION public.set_portfolio_updated_at();

DROP TRIGGER IF EXISTS profiles_set_updated_at ON public.profiles;
CREATE TRIGGER profiles_set_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.set_portfolio_updated_at();

DROP TRIGGER IF EXISTS education_set_updated_at ON public.education;
CREATE TRIGGER education_set_updated_at
    BEFORE UPDATE ON public.education
    FOR EACH ROW EXECUTE FUNCTION public.set_portfolio_updated_at();

DROP TRIGGER IF EXISTS skills_set_updated_at ON public.skills;
CREATE TRIGGER skills_set_updated_at
    BEFORE UPDATE ON public.skills
    FOR EACH ROW EXECUTE FUNCTION public.set_portfolio_updated_at();

DROP TRIGGER IF EXISTS projects_set_updated_at ON public.projects;
CREATE TRIGGER projects_set_updated_at
    BEFORE UPDATE ON public.projects
    FOR EACH ROW EXECUTE FUNCTION public.set_portfolio_updated_at();

DROP TRIGGER IF EXISTS experiences_set_updated_at ON public.experiences;
CREATE TRIGGER experiences_set_updated_at
    BEFORE UPDATE ON public.experiences
    FOR EACH ROW EXECUTE FUNCTION public.set_portfolio_updated_at();

DROP TRIGGER IF EXISTS services_set_updated_at ON public.services;
CREATE TRIGGER services_set_updated_at
    BEFORE UPDATE ON public.services
    FOR EACH ROW EXECUTE FUNCTION public.set_portfolio_updated_at();

DROP TRIGGER IF EXISTS messages_set_updated_at ON public.messages;
CREATE TRIGGER messages_set_updated_at
    BEFORE UPDATE ON public.messages
    FOR EACH ROW EXECUTE FUNCTION public.set_portfolio_updated_at();
