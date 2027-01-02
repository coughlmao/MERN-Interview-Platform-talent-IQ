import type { ErrorRequestHandler, RequestHandler } from "express";
import mongoose from "mongoose";

import logger from "../lib/logger.js";
import AppError from "../errors/AppError.js";

const notFound: RequestHandler = (req, res) => {
  res.status(404).json({ message: "Route not found" });
};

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

  if (err instanceof mongoose.Error.CastError) {
    logger.warn(
      {
        method: req.method,
        path: req.originalUrl,
        value: err.value,
      },
      "Invalid cast",
    );

    return res.status(400).json({
      message: "Invalid identifier format",
    });
  }

  if (err instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({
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
export { notFound };
