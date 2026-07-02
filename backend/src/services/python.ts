import fs from "fs";
import path from "path";

import { createWorkspace, cleanupWorkspace, runProcess } from "./utils.js";
import { ExecuteResult } from "./types.js";

export async function runPython(
  code: string,
  input = "",
): Promise<ExecuteResult> {
  const dir = createWorkspace();
  const filePath = path.join(dir, "main.py");

  fs.writeFileSync(filePath, code);

  const result = await runProcess("python3", [filePath], input, 3000);

  await cleanupWorkspace(dir);

  return {
    stdout: result.stdout || "",
    stderr: result.stderr || "",
    success: !result.error && !result.stderr,
  };
}
