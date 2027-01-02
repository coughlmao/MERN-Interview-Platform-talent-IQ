import { z } from "zod";

import AppError from "../errors/AppError.js";

export const createSessionSchema = z.object({
  problemTitle: z.string().min(1),
  difficulty: z.enum(["easy", "medium", "hard"]),
});

export const executeSchema = z.object({
  language: z.enum(["python", "javascript", "java"]),
  code: z.string().min(1),
  input: z.string().optional(),
});

export const assistantAskSchema = z
  .object({
    chat_history: z.array(z.unknown()).optional(),
  })
  .passthrough();

export const sessionIdSchema = z.object({
  id: z.string().regex(/^[a-fA-F0-9]{24}$/, "Invalid session id"),
});

export function parseParams<T extends z.ZodTypeAny>(schema: T, params: unknown): z.infer<T> {
  const result = schema.safeParse(params);
  if (!result.success) {
    throw new AppError(400, result.error.issues[0]?.message ?? "Invalid request params");
  }
  return result.data;
}
export function parseBody<T extends z.ZodTypeAny>(schema: T, body: unknown): z.infer<T> {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new AppError(400, result.error.issues[0]?.message ?? "Invalid request body");
  }
  return result.data;
}
