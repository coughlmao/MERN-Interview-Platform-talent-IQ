import express, { Router } from "express";

import { protectRoute } from "../middlewares/protectRoute.js";
import {
  createSession,
  getActiveSessions,
  getMyRecentSessions,
  getSessionById,
  joinSession,
  heartbeatSession,
  leaveSession,
  endSession,
} from "../controllers/sessionController.js";

const router: Router = express.Router();

router.post("/", protectRoute, createSession);
router.get("/active", protectRoute, getActiveSessions);
router.get("/my-recent", protectRoute, getMyRecentSessions);

router.get("/:id", protectRoute, getSessionById);
router.post("/:id/join", protectRoute, joinSession);
router.post("/:id/heartbeat", protectRoute, heartbeatSession);
router.post("/:id/leave", protectRoute, leaveSession);
router.post("/:id/end", protectRoute, endSession);

export default router;
