import crypto from "node:crypto";

export function generateCallId(): string {
  return `session-${crypto.randomUUID()}`;
}
