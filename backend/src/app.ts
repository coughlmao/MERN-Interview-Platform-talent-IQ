import express from "express";
import path from "path";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { serve } from "inngest/express";
import { clerkMiddleware } from "@clerk/express";
import { fileURLToPath } from "url";
import fs from "fs";

import ENV from "./lib/env.js";
import logger from "./lib/logger.js";
import { inngest, functions } from "./lib/inngest.js";
import chatRoutes from "./routes/chatRoutes.js";
import sessionRoutes from "./routes/sessionRoutes.js";
import executionRoutes from "./routes/executionRoutes.js";
import errorHandler, { notFound } from "./middlewares/errorHandler.js";
import farmchatRoutes from "./routes/assistantRoutes.js";

import { handleAuthError } from "./middlewares/protectRoute.js";

const app = express();

if (ENV.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendDist = path.resolve(__dirname, "../../frontend/dist");

/* ----------------------------- Middleware ----------------------------- */

const jsonParser = express.json({ limit: "1mb" });

const globalLimiter = rateLimit({
  windowMs: 60_000,
  max: 300,
  message: { error: "Too many requests, please try again later" },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          "https://*.clerk.accounts.dev",
          "https://*.clerk.com",
          "https://cdn.jsdelivr.net",
        ],
        workerSrc: ["'self'", "blob:"],
        connectSrc: [
          "'self'",
          "https://*.clerk.accounts.dev",
          "https://*.clerk.com",
          "https://*.getstream.io",
          "https://*.stream-io.net",
          "wss://*.getstream.io",
          "wss://*.stream-io.net",
          "https://api.stripe.com",
        ],
        imgSrc: [
          "'self'",
          "data:",
          "https://*.clerk.com",
          "https://*.clerk.accounts.dev",
          "https://*.getstream.io",
        ],
        styleSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
        fontSrc: ["'self'", "data:", "https://cdn.jsdelivr.net"],
        mediaSrc: ["'self'", "https://*.getstream.io", "https://*.stream-io.net", "blob:"],
      },
    },
  }),
);
app.use(globalLimiter);
app.use((req, res, next) => {
  if (req.path.toLowerCase().startsWith("/api/execute")) {
    next();
  } else {
    jsonParser(req, res, next);
  }
});
app.use(
  cors({
    origin: ENV.CLIENT_URL,
    // allow cookies to be sent/received in cross-origin requests
    credentials: true,
  }),
);
const clerkAuth = clerkMiddleware();

app.use((req, res, next) => {
  clerkAuth(req, res, (err) => {
    if (err) {
      handleAuthError(err, req, res);
      return;
    }
    next();
  });
}); // adds auth field to req object: req.auth()

/* ------------------------------- Routes ------------------------------- */
app.use((req, res, next) => {
  logger.info({ method: req.method, path: req.originalUrl });
  next();
});

app.use("/api/inngest", serve({ client: inngest, functions }));

app.get("/health", (_req, res) => {
  res.status(200).json({
    message: "api is up and running",
  });
});

app.use("/api/chats", chatRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/execute", executionRoutes);
app.use("/api/assist", farmchatRoutes);

/* ---------------------------- Production ------------------------------ */

if (ENV.NODE_ENV === "production") {
  if (!fs.existsSync(frontendDist)) throw new Error(`Frontend build not found: ${frontendDist}`);

  app.use(express.static(frontendDist));

  app.get("/{*splat}", (req, res, next) => {
    if (req.path.startsWith("/api/") || path.extname(req.path)) {
      next();
      return;
    }

    res.sendFile(path.join(frontendDist, "index.html"));
  });
}

app.use(notFound);
app.use(errorHandler);

export default app;
