import { runJS } from "./javascript.js";
import { runJava } from "./java.js";
import { runPython } from "./python.js";

import { EXECUTION_LIMITS } from "./constants.js";
import type { ExecuteResult, Language } from "../types/execution.js";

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

  switch (language) {
    case "python":
      return runPython(code, input);
    case "javascript":
      return runJS(code, input);
    case "java":
      return runJava(code, input);
    default: {
      const unsupported: never = language;
      throw new Error(`Unsupported language: ${unsupported}`);
    }
  }
}
