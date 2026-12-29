import rateLimit from "express-rate-limit";

// Note: Default in-memory store is per-process. For multi-replica deployments,
// configure a shared store (e.g. Redis) via the `store` option so the per-IP
// quota is enforced consistently across all instances.
export const executeRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: "Too many execution requests, please try again later" },
  standardHeaders: true,
  legacyHeaders: false,
});
