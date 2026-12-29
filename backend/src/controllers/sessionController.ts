import type { Request, Response } from "express";

import AppError from "../errors/AppError.js";
import { generateCallId } from "../lib/generateCallId.js";
import {
  createSessionResources,
  deleteSessionResources,
  joinSessionResources,
} from "../lib/sessionStream.js";
import SessionModel from "../models/Session.js";
import { getAuthenticatedUser } from "../utils/getAuthenticatedUser.js";

export async function createSession(
  req: Request,
  res: Response,
): Promise<void> {
  const user = getAuthenticatedUser(req);

  const { problemTitle, difficulty } = req.body;

  if (!problemTitle || !difficulty) {
    throw new AppError(400, "Problem title and difficulty are required");
  }

  const callId = generateCallId();

  const session = await SessionModel.create({
    problemTitle,
    difficulty,
    host: user._id,
    callId,
  });

  try {
    await createSessionResources({
      callId,
      clerkId: user.clerkId,
      sessionId: session._id.toString(),
      problemTitle,
      difficulty,
    });
  } catch (error) {
    await SessionModel.findByIdAndDelete(session._id);
    throw error;
  }

  res.status(201).json({
    session,
  });
}

export async function getActiveSessions(
  _req: Request,
  res: Response,
): Promise<void> {
  const sessions = await SessionModel.find({
    status: "active",
  })
    .populate("host", "name profileImage email clerkId")
    .sort({
      createdAt: -1,
    })
    .limit(20);

  res.status(200).json({
    sessions,
  });
}

export async function getMyRecentSessions(
  req: Request,
  res: Response,
): Promise<void> {
  const user = getAuthenticatedUser(req);

  const sessions = await SessionModel.find({
    status: "completed",
    $or: [
      {
        host: user._id,
      },
      {
        participant: user._id,
      },
    ],
  })
    .sort({
      createdAt: -1,
    })
    .limit(20);

  res.status(200).json({
    sessions,
  });
}

export async function getSessionById(
  req: Request,
  res: Response,
): Promise<void> {
  const user = getAuthenticatedUser(req);

  const session = await SessionModel.findById(req.params.id)
    .populate("host", "name email profileImage clerkId")
    .populate("participant", "name email profileImage clerkId");

  if (!session) {
    throw new AppError(404, "Session not found");
  }

  if (
    session.host.toString() !== user._id.toString() &&
    (!session.participant ||
      session.participant.toString() !== user._id.toString())
  ) {
    throw new AppError(403, "Not authorized to view this session");
  }

  res.status(200).json({
    session,
  });
}

export async function joinSession(req: Request, res: Response): Promise<void> {
  const user = getAuthenticatedUser(req);

  const session = await SessionModel.findById(req.params.id);

  if (!session) {
    throw new AppError(404, "Session not found");
  }

  if (session.status !== "active") {
    throw new AppError(400, "Cannot join a completed session");
  }

  if (session.host.toString() === user._id.toString()) {
    throw new AppError(
      400,
      "Host cannot join their own session as participant",
    );
  }

  if (session.participant) {
    throw new AppError(409, "Session is full");
  }

  session.participant = user._id;

  await session.save();

  await joinSessionResources(session.callId, user.clerkId);

  res.status(200).json({
    session,
  });
}

export async function endSession(req: Request, res: Response): Promise<void> {
  const user = getAuthenticatedUser(req);

  const session = await SessionModel.findById(req.params.id);

  if (!session) {
    throw new AppError(404, "Session not found");
  }

  if (session.host.toString() !== user._id.toString()) {
    throw new AppError(403, "Only host can end session");
  }

  if (session.status === "completed") {
    throw new AppError(400, "Session is already completed");
  }

  await deleteSessionResources(session.callId);

  session.status = "completed";

  await session.save();

  res.status(200).json({
    session,
    message: "Session ended successfully",
  });
}
