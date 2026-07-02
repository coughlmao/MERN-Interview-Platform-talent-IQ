import express, { Router } from "express";
import { clerkMiddleware } from "@clerk/express";

import { executeController } from "../controllers/executionController.js";

const router: Router = express.Router();

// protect execution endpoint
router.post("/", clerkMiddleware(), executeController);

export default router;
