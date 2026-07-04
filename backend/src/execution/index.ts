import { runJS } from "./javascript.js";
import { runJavaInDev } from "./java.js";
import { runPython } from "./python.js";

import { EXECUTION_LIMITS } from "./constants.js";
import type { ExecuteResult, Language } from "../types/execution.js";

const runners = {
  python: runPython,
  javascript: runJS,
  java: runJavaInDev,
} satisfies Record<
  Language,
  (code: string, input?: string) => Promise<ExecuteResult>
>;

export async function executeCode(
  language: Language,
  code: string,
  input = "",
): Promise<ExecuteResult> {
  if (code.length > EXECUTION_LIMITS.MAX_CODE_SIZE) {
    return {
      stdout: "",
      stderr: "Code too large.",
      success: false,
    };
  }

  return runners[language](code, input);
}
