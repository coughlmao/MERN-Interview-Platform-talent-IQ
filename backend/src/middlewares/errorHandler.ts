import type { ErrorRequestHandler } from "express";

import logger from "../lib/logger.js";
import AppError from "../errors/AppError.js";

const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof AppError) {
    logger.warn(
      {
        method: req.method,
        path: req.originalUrl,
        statusCode: err.statusCode,
        message: err.message,
      },
      "Request failed",
    );

    return res.status(err.statusCode).json({
      message: err.message,
    });
  }

  logger.error(
    {
      err,
      method: req.method,
      path: req.originalUrl,
    },
    "Unhandled application error",
  );

  return res.status(500).json({
    message: "Internal Server Error",
  });
};

export default errorHandler;
