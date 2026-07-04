import { Request, Response } from "express";

import { executeCode } from "../execution/index.js";
import AppError from "../errors/AppError.js";

export async function executeController(req: Request, res: Response) {
  const { language, code, input } = req.body;

  if (!language || !code) {
    throw new AppError(400, "Language and code are required");
  }

  const result = await executeCode(language, code, input);

  return res.json({
    success: result.success,
    output: result.stdout,  
    error: result.stderr,
  });
}
