import { Request, Response } from "express";

import { executeCode } from "../execution/index.js";
import { executeSchema, parseBody } from "../lib/validation.js";
import type { Language } from "../types/execution.js";

export async function executeController(req: Request, res: Response) {
  const { language, code, input } = parseBody(executeSchema, req.body);

  const result = await executeCode(language as Language, code, input);

  return res.json({
    success: result.success,
    output: result.stdout,
    error: result.stderr,
  });
}
