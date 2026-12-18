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
