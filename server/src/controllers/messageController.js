import pool from "../config/db.js";

const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;

const invalidMessage = (res, message) =>
  res.status(400).json({
    success: false,
    error: { message },
  });

export const createMessage = async (req, res) => {
  const input = req.body;
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return invalidMessage(res, "A JSON object is required.");
  }

  const { sender_name: senderName, sender_email: senderEmail, subject, body } = input;

  if (typeof senderName !== "string" || !senderName.trim() || senderName.trim().length > 120) {
    return invalidMessage(res, "sender_name must be a non-empty string of at most 120 characters.");
  }

  if (
    typeof senderEmail !== "string" ||
    !isValidEmail(senderEmail.trim())
  ) {
    return invalidMessage(res, "sender_email must be a valid email address of at most 254 characters.");
  }

  if (
    subject !== undefined &&
    subject !== null &&
    (typeof subject !== "string" || subject.trim().length > 200)
  ) {
    return invalidMessage(res, "subject must be a string of at most 200 characters.");
  }

  if (typeof body !== "string" || !body.trim() || body.trim().length > 5000) {
    return invalidMessage(res, "body must be a non-empty string of at most 5000 characters.");
  }

  const { rows } = await pool.query(
    `INSERT INTO public.messages (sender_name, sender_email, subject, body)
     VALUES ($1, $2, $3, $4)
     RETURNING id, created_at`,
    [
      senderName.trim(),
      senderEmail.trim(),
      typeof subject === "string" && subject.trim() ? subject.trim() : null,
      body.trim(),
    ],
  );

  return res.status(201).json({ success: true, data: rows[0] });
};
