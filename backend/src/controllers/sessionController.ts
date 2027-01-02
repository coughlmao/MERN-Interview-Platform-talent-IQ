import type { Request, Response } from "express";

import * as sessionService from "../services/sessionService.js";
import { createSessionSchema, parseBody, parseParams, sessionIdSchema } from "../lib/validation.js";
import { getAuthenticatedUser } from "../utils/getAuthenticatedUser.js";

export async function createSession(req: Request, res: Response): Promise<void> {
  const user = getAuthenticatedUser(req);
  const { problemTitle, difficulty } = parseBody(createSessionSchema, req.body);

  const session = await sessionService.createSession(user, {
    problemTitle,
    difficulty,
  });

  res.status(201).json({ session });
}

export async function getActiveSessions(req: Request, res: Response): Promise<void> {
  const sessions = await sessionService.getActiveSessions();
  res.status(200).json({ sessions });
}

export async function getMyRecentSessions(req: Request, res: Response): Promise<void> {
  const user = getAuthenticatedUser(req);
  const sessions = await sessionService.getMyRecentSessions(user);
  res.status(200).json({ sessions });
}

export async function getSessionById(req: Request, res: Response): Promise<void> {
  const user = getAuthenticatedUser(req);
  const { id } = parseParams(sessionIdSchema, req.params);
  const session = await sessionService.getSessionById(user, id);
  res.status(200).json({ session });
}

export async function joinSession(req: Request, res: Response): Promise<void> {
  const user = getAuthenticatedUser(req);
  const { id } = parseParams(sessionIdSchema, req.params);
  const session = await sessionService.joinSession(user, id);
  res.status(200).json({ session });
}

export async function heartbeatSession(req: Request, res: Response): Promise<void> {
  const user = getAuthenticatedUser(req);
  const { id } = parseParams(sessionIdSchema, req.params);
  await sessionService.heartbeatSession(user, id);
  res.status(204).send();
}

export async function leaveSession(req: Request, res: Response): Promise<void> {
  const user = getAuthenticatedUser(req);
  const { id } = parseParams(sessionIdSchema, req.params);
  const session = await sessionService.leaveSession(user, id);
  res.status(200).json({ session, message: "Left session successfully" });
}

export async function endSession(req: Request, res: Response): Promise<void> {
  const user = getAuthenticatedUser(req);
  const { id } = parseParams(sessionIdSchema, req.params);
  const session = await sessionService.endSession(user, id);
  res.status(200).json({ session, message: "Session ended successfully" });
}
