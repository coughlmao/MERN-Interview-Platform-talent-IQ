import fs from "fs";
import path from "path";

import { EXECUTION_LIMITS } from "./constants.js";
import type { ExecuteResult } from "../types/execution.js";
import { runProcess } from "./process.js";
import { cleanupWorkspace, createWorkspace } from "./workspace.js";

const PYTHON = process.platform === "win32" ? "python" : "python3";

export async function runPython(
  code: string,
  input = "",
): Promise<ExecuteResult> {
  const dir = createWorkspace();

  try {
    const file = path.join(dir, "main.py");

    fs.writeFileSync(file, code);

    const result = await runProcess(
      PYTHON,
      [file],
      input,
      EXECUTION_LIMITS.TIMEOUTS.RUN,
    );

    return {
      stdout: result.stdout,
      stderr: result.stderr,
      success: !result.error,
    };
  } finally {
    await cleanupWorkspace(dir);
  }
}
