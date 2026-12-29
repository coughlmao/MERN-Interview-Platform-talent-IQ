import crypto from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";

import AppError from "../errors/AppError.js";
import { protectRoute } from "./protectRoute.js";

function hasValidServiceSecret(req: Request): boolean {
  const configuredSecret = process.env.AI_SECRET_KEY;
  const suppliedSecret = req.header("X-Service-Secret");

  if (!configuredSecret || !suppliedSecret) {
    return false;
  }

  const configured = Buffer.from(configuredSecret);
  const supplied = Buffer.from(suppliedSecret);

  return (
    configured.length === supplied.length &&
    crypto.timingSafeEqual(configured, supplied)
  );
}

export async function protectExecutionRoute(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (hasValidServiceSecret(req)) {
    next();
    return;
  }

  const { userId } = getAuth(req);
  if (!userId) {
    next(new AppError(401, "Unauthorized"));
    return;
  }

  const attachUser = protectRoute[1];
  if (!attachUser) {
    next(new AppError(500, "Authentication middleware unavailable"));
    return;
  }

  await attachUser(req, res, next);
}
