import app from "./app.js";
import ENV from "./lib/env.js";
import connectDB from "./lib/db.js";
import logger from "./lib/logger.js";

const PORT = Number(ENV.PORT ?? 3000);

async function bootstrap() {
  try {
    await connectDB();

    app.listen(PORT, () => {
      logger.info({ port: PORT }, "Server started");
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
