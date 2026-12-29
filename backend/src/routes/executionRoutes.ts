import express, { Router, json } from "express";
import { clerkMiddleware } from "@clerk/express";

import { executeController } from "../controllers/executionController.js";
import { protectExecutionRoute } from "../middlewares/protectExecutionRoute.js";
import { executeRateLimiter } from "../middlewares/executeRateLimiter.js";

const router: Router = express.Router();

router.post(
  "/",
  clerkMiddleware(),
  executeRateLimiter,
  json({ limit: "1mb" }),
  protectExecutionRoute,
  executeController,
);

export default router;
