import type { Request } from "express";

import AppError from "../errors/AppError.js";

export function getAuthenticatedUser(req: Request) {
  if (!req.user) {
    throw new AppError(401, "Unauthorized");
  }

  return req.user;
}
