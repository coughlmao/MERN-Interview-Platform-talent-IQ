import fs from "fs";
import path from "path";

import { EXECUTION_LIMITS } from "./constants.js";
import type { ExecuteResult } from "../types/execution.js";
import { runProcess } from "./process.js";
import { cleanupWorkspace, createWorkspace } from "./workspace.js";

export async function runJava(
  code: string,
  input = "",
): Promise<ExecuteResult> {
  const dir = createWorkspace();

  try {
    const file = path.join(dir, "Main.java");

    fs.writeFileSync(file, code);

    const compile = await runProcess(
      "javac",
      ["Main.java"],
      "",
      EXECUTION_LIMITS.TIMEOUTS.COMPILE,
      dir,
    );

    if (compile.error) {
      return {
        stdout: "",
        stderr: compile.stderr || "Compilation failed.",
        success: false,
      };
    }

    const run = await runProcess(
      "java",
      ["Main"],
      input,
      EXECUTION_LIMITS.TIMEOUTS.RUN,
      dir,
    );

    return {
      stdout: run.stdout,
      stderr: run.stderr,
      success: !run.error,
    };
  } finally {
    await cleanupWorkspace(dir);
  }
}

export async function runJavaInDev(): Promise<ExecuteResult> {
  return {
    stdout: "",
    stderr:
      "Java execution is temporarily disabled in the hosted version because the deployment environment does not include a Java runtime.",
    success: false,
  };
}