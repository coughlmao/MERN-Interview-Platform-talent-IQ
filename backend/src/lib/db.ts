import mongoose from "mongoose";

import ENV from "./env.js";
import logger from "./logger.js";

export async function connectDB(): Promise<void> {
  if (!ENV.DB_URL) {
    throw new Error("DB_URL is not defined in environment variables");
  }

  // Already connected
  if (mongoose.connection.readyState === 1) {
    return;
  }
  
  try {
    const conn = await mongoose.connect(ENV.DB_URL);

    logger.info(
      {
        host: conn.connection.host,
      },
      "MongoDB connected successfully",
    );
  } catch (error) {
    logger.error(
      {
        err: error,
      },
      "Failed to connect to MongoDB",
    );

    throw error;
  }
}

export default connectDB;
