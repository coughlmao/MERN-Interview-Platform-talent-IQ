import { Language, ExecuteResult } from "./types.js";
import { runPython } from "./python.js";
import { runJS } from "./javascript.js";
import { runJava } from "./java.js";

export async function executeCode(
  language: Language,
  code: string,
  input = "",
): Promise<ExecuteResult> {
  if (code.length > 50_000) {
    return {
      stdout: "",
      stderr: "Code too large",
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

    default:
      return {
        stdout: "",
        stderr: "Language not supported yet",
        success: false,
      };
  }
}
