import mongoose from "mongoose";

import app from "./app.js";
import ENV from "./lib/env.js";
import connectDB from "./lib/db.js";
import logger from "./lib/logger.js";

const PORT = Number(ENV.PORT ?? 3000);

async function bootstrap() {
  try {
    await connectDB();

    const server = app.listen(PORT, () => {
      logger.info({ port: PORT }, "Server started");
    });

    const shutdown = (signal: string) => {
      logger.info({ signal }, "Shutting down");

      const forceExit = setTimeout(() => {
        logger.warn({ signal }, "Shutdown drain timed out; closing remaining connections");
        server.closeAllConnections();
        void mongoose.connection.close().finally(() => process.exit(1));
      }, 10_000);

      forceExit.unref();

      server.close(async () => {
        clearTimeout(forceExit);
        await mongoose.connection.close();
        process.exit(0);
      });
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));

    process.on("unhandledRejection", (reason) => {
      logger.fatal({ reason }, "Unhandled rejection");
      process.exit(1);
    });

    process.on("uncaughtException", (error) => {
      logger.fatal({ error }, "Uncaught exception");
      process.exit(1);
    });
  } catch (err) {
    logger.fatal(
      {
        err,
      },
      "Failed to start server",
    );

    process.exit(1);
  }
}

void bootstrap();
