import pool from "../config/db.js";

const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;

const invalidMessage = (res, message) =>
  res.status(400).json({
    success: false,
    error: { message },
  });

const isUuid = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export const createMessageHandler = (db) => async (req, res) => {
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

  const idempotencyKey = req.get?.("Idempotency-Key") ||
    req.headers?.["idempotency-key"] ||
    null;
  if (idempotencyKey !== null && !isUuid(idempotencyKey)) {
    return invalidMessage(res, "Idempotency-Key must be a valid UUID.");
  }

  const normalizedMessage = {
    sender_name: senderName.trim(),
    sender_email: senderEmail.trim(),
    subject: typeof subject === "string" && subject.trim() ? subject.trim() : null,
    body: body.trim(),
  };
  const { rows } = await db.query(
    `INSERT INTO public.messages
       (sender_name, sender_email, subject, body, submission_key)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (submission_key) DO NOTHING
     RETURNING id, created_at`,
    [
      normalizedMessage.sender_name,
      normalizedMessage.sender_email,
      normalizedMessage.subject,
      normalizedMessage.body,
      idempotencyKey,
    ],
  );

  const inserted = rows[0];
  let message = inserted;
  let status = 201;
  if (!inserted && idempotencyKey) {
    const existing = await db.query(
      `SELECT id, created_at, sender_name, sender_email, subject, body
       FROM public.messages
       WHERE submission_key = $1
       LIMIT 1`,
      [idempotencyKey],
    );
    const priorMessage = existing.rows[0];
    if (!priorMessage) {
      throw new Error("Message idempotency record could not be found.");
    }
    const matches =
      priorMessage.sender_name === normalizedMessage.sender_name &&
      priorMessage.sender_email === normalizedMessage.sender_email &&
      priorMessage.subject === normalizedMessage.subject &&
      priorMessage.body === normalizedMessage.body;
    if (!matches) {
      return res.status(409).json({
        success: false,
        error: { message: "This submission key was already used for a different message." },
      });
    }
    message = priorMessage;
    status = 200;
  }

  if (!message) {
    throw new Error("Message was not returned after successful insertion.");
  }

  try {
    await db.query(
      `INSERT INTO public.admin_notifications (source_message_id, title, message)
       VALUES ($1, $2, $3)
       ON CONFLICT (source_message_id) DO NOTHING`,
      [
        message.id,
        "New contact message",
        `${normalizedMessage.sender_name} sent you a contact message.`,
      ],
    );
  } catch (error) {
    const code = typeof error?.code === "string" ? error.code : "UNKNOWN";
    console.error(`[notifications] Contact notification creation failed (code: ${code}).`);
  }

  return res.status(status).json({ success: true, data: { id: message.id, created_at: message.created_at } });
};

export const createMessage = createMessageHandler(pool);
