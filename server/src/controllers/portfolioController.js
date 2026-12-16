import pool from "../config/db.js";

export const getProfile = async (_req, res) => {
  const { rows } = await pool.query(`
    SELECT full_name, headline, bio, email, phone, location, avatar_url,
           resume_url, website_url, linkedin_url, github_url
    FROM public.profiles
    ORDER BY created_at ASC, id ASC
    LIMIT 1
  `);

  return res.json({ success: true, data: rows[0] ?? null });
};

export const getEducation = async (_req, res) => {
  const { rows } = await pool.query(`
    SELECT institution, degree, field_of_study, start_date, end_date,
           is_current, description
    FROM public.education
    WHERE profile_id = (
      SELECT id FROM public.profiles ORDER BY created_at ASC, id ASC LIMIT 1
    )
    ORDER BY sort_order ASC, start_date DESC NULLS LAST, id ASC
  `);

  return res.json({ success: true, data: rows });
};

export const getSkills = async (_req, res) => {
  const { rows } = await pool.query(`
    SELECT name, category, proficiency
    FROM public.skills
    WHERE profile_id = (
      SELECT id FROM public.profiles ORDER BY created_at ASC, id ASC LIMIT 1
    )
    ORDER BY sort_order ASC, name ASC, id ASC
  `);

  return res.json({ success: true, data: rows });
};

export const getProjects = async (_req, res) => {
  const { rows } = await pool.query(`
    SELECT title, slug, summary, description, image_url, project_url,
           source_url, technologies, status, started_on, completed_on,
           is_featured
    FROM public.projects
    WHERE profile_id = (
      SELECT id FROM public.profiles ORDER BY created_at ASC, id ASC LIMIT 1
    )
      AND status <> 'archived'
    ORDER BY is_featured DESC, sort_order ASC, created_at DESC, id ASC
  `);

  return res.json({ success: true, data: rows });
};

export const getExperiences = async (_req, res) => {
  const { rows } = await pool.query(`
    SELECT company, job_title, employment_type, location, description,
           start_date, end_date, is_current
    FROM public.experiences
    WHERE profile_id = (
      SELECT id FROM public.profiles ORDER BY created_at ASC, id ASC LIMIT 1
    )
    ORDER BY sort_order ASC, start_date DESC, id ASC
  `);

  return res.json({ success: true, data: rows });
};

export const getServices = async (_req, res) => {
  const { rows } = await pool.query(`
    SELECT title, description, icon
    FROM public.services
    WHERE profile_id = (
      SELECT id FROM public.profiles ORDER BY created_at ASC, id ASC LIMIT 1
    )
      AND is_active = true
    ORDER BY sort_order ASC, title ASC, id ASC
  `);

  return res.json({ success: true, data: rows });
};
