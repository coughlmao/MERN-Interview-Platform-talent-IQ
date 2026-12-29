import type { Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";

import AppError from "../errors/AppError.js";
import { attachAuthenticatedUser } from "./protectRoute.js";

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

  await attachAuthenticatedUser(req, res, next);
}
