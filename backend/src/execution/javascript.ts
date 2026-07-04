import fs from "fs";
import path from "path";

import { EXECUTION_LIMITS } from "./constants.js";
import type { ExecuteResult } from "../types/execution.js";
import { runProcess } from "./process.js";
import { cleanupWorkspace, createWorkspace } from "./workspace.js";

export async function runJS(code: string, input = ""): Promise<ExecuteResult> {
  const dir = createWorkspace();

  try {
    const file = path.join(dir, "main.js");

    fs.writeFileSync(file, code);

    const result = await runProcess(
      "node",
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
