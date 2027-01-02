import dotenv from "dotenv";

dotenv.config();

interface Env {
  readonly PORT: string | undefined;
  readonly DB_URL: string;
  readonly NODE_ENV: "development" | "production";
  readonly INNGEST_EVENT_KEY: string;
  readonly INNGEST_SIGNING_KEY: string;
  readonly STREAM_API_KEY: string;
  readonly STREAM_API_SECRET: string;
  readonly CLIENT_URL: string;
  readonly PYTHON_SERVICE_URL: string | undefined;
  readonly AI_SECRET_KEY: string | undefined;
}

const required = [
  "DB_URL",
  "NODE_ENV",
  "INNGEST_EVENT_KEY",
  "INNGEST_SIGNING_KEY",
  "STREAM_API_KEY",
  "STREAM_API_SECRET",
  "CLIENT_URL",
];

for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

if (process.env.NODE_ENV !== "development" && process.env.NODE_ENV !== "production") {
  throw new Error(
    `Invalid NODE_ENV: ${process.env.NODE_ENV}. Must be "development" or "production".`,
  );
}

const pythonServiceUrl = process.env.PYTHON_SERVICE_URL;
if (pythonServiceUrl) {
  let parsed: URL;
  try {
    parsed = new URL(pythonServiceUrl);
  } catch {
    throw new Error("PYTHON_SERVICE_URL must be a valid http(s) URL.");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("PYTHON_SERVICE_URL must be a valid http(s) URL.");
  }
}

const ENV: Env = {
  get PORT() {
    return process.env.PORT;
  },

  get DB_URL() {
    return process.env.DB_URL!;
  },

  get NODE_ENV() {
    return process.env.NODE_ENV as Env["NODE_ENV"];
  },

  get INNGEST_EVENT_KEY() {
    return process.env.INNGEST_EVENT_KEY!;
  },

  get INNGEST_SIGNING_KEY() {
    return process.env.INNGEST_SIGNING_KEY!;
  },

  get STREAM_API_KEY() {
    return process.env.STREAM_API_KEY!;
  },

  get STREAM_API_SECRET() {
    return process.env.STREAM_API_SECRET!;
  },

  get CLIENT_URL() {
    return process.env.CLIENT_URL!;
  },

  get PYTHON_SERVICE_URL() {
    return process.env.PYTHON_SERVICE_URL;
  },

  get AI_SECRET_KEY() {
    return process.env.AI_SECRET_KEY;
  },
};

export default ENV;
