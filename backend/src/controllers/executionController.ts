import { Request, Response } from "express";
import { executeCode } from "../services/index.js";

export async function executeController(req: Request, res: Response) {
  try {
    const { language, code, input } = req.body;

    if (!language || !code) {
      return res.status(400).json({
        success: false,
        output: "",
        error: "language and code are required",
      });
    }

    const result = await executeCode(language, code, input);

    return res.json({
      success: result.success,
      output: result.stdout || "",
      error: result.stderr || "",
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      output: "",
      error: err.message,
    });
  }
}
