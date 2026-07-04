import dotenv from "dotenv";

dotenv.config();
interface Env {
  readonly PORT: string | undefined;
  readonly DB_URL: string | undefined;
  readonly NODE_ENV: "development" | "production" | undefined;
  readonly INNGEST_EVENT_KEY: string | undefined;
  readonly INNGEST_SIGNING_KEY: string | undefined;
  readonly STREAM_API_KEY: string | undefined;
  readonly STREAM_API_SECRET: string | undefined;
  readonly CLIENT_URL: string | undefined;
}

const ENV: Env = {
  get PORT() {
    return process.env.PORT;
  },

  get DB_URL() {
    return process.env.DB_URL;
  },

  get NODE_ENV() {
    return process.env.NODE_ENV as Env["NODE_ENV"];
  },

  get INNGEST_EVENT_KEY() {
    return process.env.INNGEST_EVENT_KEY;
  },

  get INNGEST_SIGNING_KEY() {
    return process.env.INNGEST_SIGNING_KEY;
  },

  get STREAM_API_KEY() {
    return process.env.STREAM_API_KEY;
  },

  get STREAM_API_SECRET() {
    return process.env.STREAM_API_SECRET;
  },

  get CLIENT_URL() {
    return process.env.CLIENT_URL;
  },
};

export default ENV;
