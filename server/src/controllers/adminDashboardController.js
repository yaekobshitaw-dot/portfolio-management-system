import pool from "../config/db.js";

export const getAdminDashboardStats = async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT
       (SELECT COUNT(*)
        FROM public.projects
        WHERE profile_id = (
          SELECT id
          FROM public.profiles
          ORDER BY created_at ASC, id ASC
          LIMIT 1
        )
          AND status <> $1) AS projects,
       (SELECT COUNT(*)
        FROM public.skills
        WHERE profile_id = (
          SELECT id
          FROM public.profiles
          ORDER BY created_at ASC, id ASC
          LIMIT 1
        )) AS skills,
       (SELECT COUNT(*)
        FROM public.education
        WHERE profile_id = (
          SELECT id
          FROM public.profiles
          ORDER BY created_at ASC, id ASC
          LIMIT 1
        )) AS education,
       (SELECT COUNT(*)
        FROM public.experiences
        WHERE profile_id = (
          SELECT id
          FROM public.profiles
          ORDER BY created_at ASC, id ASC
          LIMIT 1
        )) AS experiences,
       (SELECT COUNT(*)
        FROM public.services
        WHERE profile_id = (
          SELECT id
          FROM public.profiles
          ORDER BY created_at ASC, id ASC
          LIMIT 1
        )
          AND is_active = $2) AS services,
       (SELECT COUNT(*)
        FROM public.messages
        WHERE status = $3) AS "newMessages"`,
    ["archived", true, "new"],
  );
  const stats = Object.fromEntries(
    Object.entries(rows[0]).map(([key, value]) => [key, Number(value)]),
  );

  return res.json({ success: true, data: stats, message: "Dashboard statistics loaded." });
};
