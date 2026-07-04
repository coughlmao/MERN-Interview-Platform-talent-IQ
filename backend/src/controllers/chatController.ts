import type { Request, Response } from "express";

import AppError from "../errors/AppError.js";
import { chatClient } from "../lib/stream.js";

export async function getStreamToken(
  req: Request,
  res: Response,
): Promise<void> {
  const user = req.user;

  if (!user) {
    throw new AppError(401, "Unauthorized");
  }

  const token = chatClient.createToken(user.clerkId);

  res.status(200).json({
    token,
    userId: user.clerkId,
    userName: user.name,
    image: user.profileImage,
  });
}
