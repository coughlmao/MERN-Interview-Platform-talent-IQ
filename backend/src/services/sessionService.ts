import SessionModel from "../models/Session.js";
import type { RequestUser } from "../types/auth.js";
import AppError from "../errors/AppError.js";
import {
  createSessionResources,
  deleteSessionResources,
  joinSessionResources,
  leaveSessionResources,
} from "../lib/sessionStream.js";
import { generateCallId } from "../lib/generateCallId.js";

export type Difficulty = "easy" | "medium" | "hard";

export interface CreateSessionInput {
  problemTitle: string;
  difficulty: Difficulty;
}

export async function createSession(
  user: RequestUser,
  { problemTitle, difficulty }: CreateSessionInput,
) {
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

  return session;
}

export async function getActiveSessions() {
  return SessionModel.find({
    status: "active",
  })
    .populate("host", "name profileImage")
    .sort({ createdAt: -1 })
    .limit(20);
}

export async function getMyRecentSessions(user: RequestUser) {
  return SessionModel.find({
    status: "completed",
    $or: [{ host: user._id }, { participant: user._id }],
  })
    .sort({ createdAt: -1 })
    .limit(20);
}

export async function getSessionById(user: RequestUser, id: string) {
  const session = await SessionModel.findById(id)
    .populate("host", "name email profileImage clerkId")
    .populate("participant", "name email profileImage clerkId");

  if (!session) {
    throw new AppError(404, "Session not found");
  }

  if (
    session.host.toString() !== user._id.toString() &&
    (!session.participant || session.participant.toString() !== user._id.toString())
  ) {
    throw new AppError(403, "Not authorized to view this session");
  }

  return session;
}

export async function joinSession(user: RequestUser, id: string) {
  const session = await SessionModel.findOneAndUpdate(
    {
      _id: id,
      status: "active",
      participant: null,
      $nor: [{ host: user._id }],
    },
    {
      participant: user._id,
      participantLastActiveAt: new Date(),
    },
    { new: true },
  );

  if (!session) {
    const existing = await SessionModel.findById(id);
    if (!existing) {
      throw new AppError(404, "Session not found");
    }
    if (existing.status !== "active") {
      throw new AppError(400, "Cannot join a completed session");
    }
    if (existing.host.toString() === user._id.toString()) {
      throw new AppError(400, "Host cannot join their own session as participant");
    }
    throw new AppError(409, "Session is full");
  }

  try {
    await joinSessionResources(session.callId, user.clerkId);
  } catch (error) {
    await SessionModel.updateOne(
      { _id: session._id, participant: user._id },
      { $set: { participant: null, participantLastActiveAt: null } },
    );
    throw error;
  }

  return session;
}

export async function heartbeatSession(user: RequestUser, id: string) {
  const session = await SessionModel.findById(id);

  if (!session) {
    throw new AppError(404, "Session not found");
  }

  if (session.participant?.toString() === user._id.toString()) {
    session.participantLastActiveAt = new Date();
    await session.save();
  }

  return session;
}

export async function leaveSession(user: RequestUser, id: string) {
  const session = await SessionModel.findById(id);

  if (!session) {
    throw new AppError(404, "Session not found");
  }

  if (session.host.toString() === user._id.toString()) {
    throw new AppError(403, "Host cannot leave; use End Session instead");
  }

  if (!session.participant || session.participant.toString() !== user._id.toString()) {
    throw new AppError(403, "You are not a participant in this session");
  }

  session.participant = null;
  await session.save();

  await leaveSessionResources(session.callId, user.clerkId);

  return session;
}

export async function endSession(user: RequestUser, id: string) {
  const session = await SessionModel.findById(id);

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

  return session;
}
