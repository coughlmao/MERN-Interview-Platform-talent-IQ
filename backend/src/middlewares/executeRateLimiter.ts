import rateLimit from "express-rate-limit";

export const executeRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: "Too many execution requests, please try again later" },
  standardHeaders: true,
  legacyHeaders: false,
});
