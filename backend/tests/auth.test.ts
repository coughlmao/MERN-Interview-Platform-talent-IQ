import { afterAll, beforeAll, describe, expect, it } from "vitest";

process.env.NODE_ENV = "development";
process.env.DB_URL = "mongodb://127.0.0.1:27017/talent-iq-test";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.INNGEST_EVENT_KEY = "test";
process.env.INNGEST_SIGNING_KEY = "test";
process.env.STREAM_API_KEY = "test";
process.env.STREAM_API_SECRET = "test";
process.env.CLERK_SECRET_KEY = "sk_test_test";

const { default: app } = await import("../src/app.js");

let server: ReturnType<typeof app.listen>;
let baseUrl: string;

beforeAll(async () => {
  server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", resolve));

  const address = server.address();
  if (typeof address !== "object" || address === null) {
    throw new Error("Expected the test server to listen on a TCP port");
  }

  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(() => {
  server.close();
});

describe("protected routes", () => {
  it("returns 401 JSON for a malformed bearer token", async () => {
    const res = await fetch(`${baseUrl}/api/sessions/active`, {
      headers: { Authorization: "Bearer abc.def.ghi" },
    });

    expect(res.status).toBe(401);
    await expect(res.json()).resolves.toEqual({ message: "Unauthorized" });
  });

  it("returns 401 JSON when no credentials are provided", async () => {
    const res = await fetch(`${baseUrl}/api/sessions/active`);

    expect(res.status).toBe(401);
    expect(res.headers.get("content-type")).toContain("application/json");
    await expect(res.json()).resolves.toEqual({ message: "Unauthorized" });
  });

  it("returns 401 JSON on the assistant endpoint for a malformed token", async () => {
    const res = await fetch(`${baseUrl}/api/assist/ask`, {
      method: "POST",
      headers: {
        Authorization: "Bearer abc.def.ghi",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prompt: "hello" }),
    });

    expect(res.status).toBe(401);
    expect(res.headers.get("content-type")).toContain("application/json");
    await expect(res.json()).resolves.toEqual({ message: "Unauthorized" });
  });
});
