import { rateLimit } from "express-rate-limit";

const MINUTE = 60 * 1000;

const message = { message: "Too many attempts. Please try again later." };

// Counts are kept in memory, which is enough for a single server.
export const loginLimiter = rateLimit({
  windowMs: 15 * MINUTE,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message,
});

export const registerLimiter = rateLimit({
  windowMs: 60 * MINUTE,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message,
});
