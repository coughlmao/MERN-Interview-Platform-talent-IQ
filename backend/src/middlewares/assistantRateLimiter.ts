import rateLimit from "express-rate-limit";

export const assistantRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: "Too many assistant requests, please try again later" },
  standardHeaders: true,
  legacyHeaders: false,
});
