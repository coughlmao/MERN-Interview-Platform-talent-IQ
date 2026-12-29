import type { Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";

import AppError from "../errors/AppError.js";
import { protectRoute } from "./protectRoute.js";

export async function protectExecutionRoute(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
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
