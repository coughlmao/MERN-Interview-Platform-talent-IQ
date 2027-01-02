import { describe, expect, it } from "vitest";

import AppError from "../src/errors/AppError.js";
import { generateCallId } from "../src/lib/generateCallId.js";

describe("AppError", () => {
  it("carries a status code and name", () => {
    const err = new AppError(403, "nope");
    expect(err).toBeInstanceOf(Error);
    expect(err.statusCode).toBe(403);
    expect(err.message).toBe("nope");
    expect(err.name).toBe("AppError");
  });
});

describe("generateCallId", () => {
  it("produces unique prefixed ids", () => {
    const a = generateCallId();
    const b = generateCallId();
    expect(a).toMatch(/^session-.+/);
    expect(a).not.toBe(b);
  });
});
