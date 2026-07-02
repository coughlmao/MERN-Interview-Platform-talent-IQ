import fs from "fs";
import path from "path";

import { createWorkspace, cleanupWorkspace, runProcess } from "./utils.js";
import { ExecuteResult } from "./types.js";

export async function runJava(
  code: string,
  input = "",
): Promise<ExecuteResult> {
  const dir = createWorkspace();

  const filePath = path.join(dir, "Main.java");
  fs.writeFileSync(filePath, code);

  try {
    // 1. Compile
    const compile = await runProcess("javac", ["Main.java"], "", 5000, dir);

    const files = fs.readdirSync(dir);

    if (compile.error) {
      await cleanupWorkspace(dir);
      return {
        stdout: "",
        stderr: compile.stderr || "Compilation error",
        success: false,
      };
    }
    // 2. Run
    const run = await runProcess("java", ["Solution"], input, 3000, dir);

    await cleanupWorkspace(dir);

    return {
      stdout: run.stdout || "",
      stderr: run.stderr || "",
      success: !run.error && !run.stderr,
    };
  } catch (err: any) {
    await cleanupWorkspace(dir);

    return {
      stdout: "",
      stderr: err.message,
      success: false,
    };
  } finally {
    await cleanupWorkspace(dir);
  }
}
