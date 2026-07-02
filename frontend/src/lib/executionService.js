import { executionApi } from "../api/execution.js";

export async function executeCode(language, code, input = "") {
  try {
    const res = await executionApi.runCode({
      language,
      code,
      input,
    });

    return res; // { success, output, error }
  } catch (err) {
    return {
      success: false,
      output: "",
      error: err.response?.data?.error || err.message,
    };
  }
}
