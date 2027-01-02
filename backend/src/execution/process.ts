import { spawn } from "child_process";

import { EXECUTION_LIMITS } from "./constants.js";

export interface ProcessResult {
  stdout: string;
  stderr: string;
  error: boolean;
}

interface SpawnError extends Error {
  code?: NodeJS.ErrnoException["code"];
}

export function runProcess(
  command: string,
  args: string[],
  input = "",
  timeout: number = 3000,
  cwd?: string,
): Promise<ProcessResult> {
  const detached = process.platform !== "win32";

  return new Promise((resolve) => {
    const childEnv: NodeJS.ProcessEnv = {
      PATH: process.env.PATH ?? "/usr/local/bin:/usr/bin:/bin",
      HOME: process.env.HOME ?? "/tmp",
      TMPDIR: process.env.TMPDIR ?? cwd ?? "/tmp",
      TMP: process.env.TMP ?? cwd ?? "/tmp",
      TEMP: process.env.TEMP ?? cwd ?? "/tmp",
      LANG: process.env.LANG ?? "C.UTF-8",
    };

    if (process.platform === "win32") {
      childEnv.SYSTEMROOT = process.env.SYSTEMROOT ?? "";
    }

    const proc = spawn(command, args, {
      cwd: cwd ?? process.cwd(),
      stdio: "pipe",
      detached,
      env: childEnv,
    });

    let stdout = "";
    let stderr = "";

    let finished = false;
    let timedOut = false;
    let outputLimitExceeded = false;

    function killProcess(): void {
      try {
        if (process.platform === "win32" && proc.pid) {
          const killer = spawn("taskkill", ["/pid", String(proc.pid), "/T", "/F"], {
            stdio: "ignore",
          });
          killer.on("error", () => {});
          return;
        }

        if (detached && proc.pid) {
          process.kill(-proc.pid, "SIGKILL");
        } else {
          proc.kill("SIGKILL");
        }
      } catch {
        // Process already exited; ignore.
      }
    }

    function finish(result: ProcessResult) {
      if (finished) return;

      finished = true;
      clearTimeout(timer);
      resolve(result);
    }

    const timer = setTimeout(() => {
      timedOut = true;
      killProcess();
    }, timeout);

    proc.stdout.on("data", (chunk) => {
      stdout += chunk.toString();

      if (stdout.length > EXECUTION_LIMITS.MAX_OUTPUT_SIZE) {
        outputLimitExceeded = true;
        killProcess();
      }
    });

    proc.stderr.on("data", (chunk) => {
      stderr += chunk.toString();

      if (stderr.length > EXECUTION_LIMITS.MAX_OUTPUT_SIZE) {
        outputLimitExceeded = true;
        killProcess();
      }
    });

    proc.stdin.write(input);
    proc.stdin.end();

    proc.on("error", (err: SpawnError) => {
      finish({
        stdout,
        stderr:
          err.code === "ENOENT"
            ? `Command "${command}" is not installed or is not available in PATH.`
            : err.message,
        error: true,
      });
    });

    proc.on("close", (code) => {
      if (timedOut) {
        return finish({
          stdout,
          stderr: `Process timed out after ${timeout} ms.`,
          error: true,
        });
      }

      if (outputLimitExceeded) {
        return finish({
          stdout,
          stderr: `Output exceeded ${EXECUTION_LIMITS.MAX_OUTPUT_SIZE} bytes.`,
          error: true,
        });
      }

      finish({
        stdout,
        stderr,
        error: code !== 0,
      });
    });
  });
}
