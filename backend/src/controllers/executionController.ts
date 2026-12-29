import { Request, Response } from "express";

import { executeCode } from "../execution/index.js";
import AppError from "../errors/AppError.js";
import type { Language } from "../types/execution.js";

const SUPPORTED_LANGUAGES: Language[] = ["python", "javascript", "java"];

export async function executeController(req: Request, res: Response) {
  const { language, code, input } = req.body;

  if (!language || !code) {
    throw new AppError(400, "Language and code are required");
  }

  if (!SUPPORTED_LANGUAGES.includes(language)) {
    throw new AppError(400, `Unsupported language: ${language}`);
  }

  const result = await executeCode(language, code, input);

  return res.json({
    success: result.success,
    output: result.stdout,
    error: result.stderr,
  });
}
