import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import os from "os"

export function createWorkspace(): string {
  const baseDir = os.tmpdir(); // ✔ cross-platform safe
  const dir = path.join(baseDir, "piston", randomUUID());
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export async function cleanupWorkspace(dir: string) {
  await fs.promises.rm(dir, { recursive: true, force: true });
}

export function runProcess(
  command: string,
  args: string[],
  input: string = "",
  timeout = 3000,
  cwd?: string,
): Promise<{ stdout: string; stderr: string; error: boolean }> {
  return new Promise((resolve) => {
    const proc = spawn(command, args, {
      stdio: "pipe",
      cwd: cwd || process.cwd(),
    });

    let stdout = "";
    let stderr = "";

    const timer = setTimeout(() => {
      proc.kill("SIGKILL");
    }, timeout);

    if (input) {
      proc.stdin.write(input);
      proc.stdin.end();
    }

    proc.stdout.on("data", (data) => {
      stdout += data.toString();
    });

    proc.stderr.on("data", (data) => {
      stderr += data.toString();
    });

    proc.on("close", (code) => {
      clearTimeout(timer);

      resolve({
        stdout,
        stderr,
        error: code !== 0,
      });
    });
  });
}
