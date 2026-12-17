import { rateLimit } from "express-rate-limit";

const createLimiter = (limit, windowMs, message) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: { message },
    },
  });

export const adminLoginLimiter = createLimiter(
  5,
  15 * 60 * 1000,
  "Too many sign-in attempts. Please try again later.",
);

export const contactSubmissionLimiter = createLimiter(
  5,
  60 * 60 * 1000,
  "Too many messages were submitted. Please try again later.",
);
