import { requireAuth, getAuth } from "@clerk/express";
import type { Request, Response, NextFunction } from "express";

import UserModel, { UserDocument } from "../models/User.js";
import AppError from "../errors/AppError.js";
import { RequestUser } from "../types/auth.js";

function toRequestUser(user: UserDocument): RequestUser {
  return {
    _id: user._id,
    clerkId: user.clerkId,
    name: user.name,
    email: user.email,
    profileImage: user.profileImage,
  };
}

export const protectRoute = [
  requireAuth({ signInUrl: "/sign-in" }),
  attachAuthenticatedUser,
];

export async function attachAuthenticatedUser(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) {
    return next(new AppError(401, "Unauthorized - invalid token"));
  }

  const user = await UserModel.findOne({ clerkId });
  if (!user) {
    const newUser = await UserModel.create({
      clerkId,
      name: clerkId,
      email: `clerk-${clerkId}@clerk.local`,
      profileImage: "",
    });
    req.user = toRequestUser(newUser);
    next();
    return;
  }

  req.user = toRequestUser(user); // attach user to req object

  next();
}
