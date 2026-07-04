import { randomUUID } from "crypto";
import fs from "fs";
import os from "os";
import path from "path";

export function createWorkspace(): string {
  const dir = path.join(os.tmpdir(), "talent-iq-execution", randomUUID());

  fs.mkdirSync(dir, { recursive: true });

  return dir;
}

export async function cleanupWorkspace(dir: string): Promise<void> {
  await fs.promises.rm(dir, {
    recursive: true,
    force: true,
  });
}
