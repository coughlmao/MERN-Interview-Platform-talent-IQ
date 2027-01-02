import express, { Router } from "express";

import { handleAssistantAsk } from "../services/assistantService.js";
import { protectRoute } from "../middlewares/protectRoute.js";
import { assistantRateLimiter } from "../middlewares/assistantRateLimiter.js";

const router: Router = express.Router();

router.post("/ask", ...protectRoute, assistantRateLimiter, handleAssistantAsk);

export default router;
