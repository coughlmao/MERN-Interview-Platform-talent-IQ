import pino, { type LoggerOptions } from "pino";

import ENV from "./env.js";

const options: LoggerOptions = {
  level: ENV.NODE_ENV === "production" ? "info" : "debug",
};

if (ENV.NODE_ENV !== "production") {
  options.transport = {
    target: "pino-pretty",
    options: {
      colorize: true,
      translateTime: "SYS:standard",
      ignore: "pid,hostname",
    },
  };
}

const logger = pino(options);

export default logger;
