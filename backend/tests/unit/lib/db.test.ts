import { beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";

import { connectDB } from "../../../src/lib/db.js";
import logger from "../../../src/lib/logger.js";

vi.mock("mongoose", () => ({
  default: {
    connect: vi.fn(),
  },
}));

vi.mock("../../../src/lib/logger.js", () => ({
  default: {
    info: vi.fn(),
    error: vi.fn(),
  },
}));

describe("connectDB", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws error when DB_URL is missing", async () => {
    process.env.DB_URL = "";

    await expect(connectDB()).rejects.toThrow(
      "DB_URL is not defined in environment variables",
    );
  });

  it("connects successfully to MongoDB", async () => {
    process.env.DB_URL = "mongodb://test";

    vi.mocked(mongoose.connect).mockResolvedValue({
      connection: {
        host: "test-host",
      },
    } as never);

    await connectDB();

    expect(mongoose.connect).toHaveBeenCalledWith("mongodb://test");

    expect(logger.info).toHaveBeenCalledWith(
      {
        host: "test-host",
      },
      "MongoDB connected successfully",
    );
  });

  it("throws error when MongoDB connection fails", async () => {
    process.env.DB_URL = "mongodb://test";

    const error = new Error("Connection failed");

    vi.mocked(mongoose.connect).mockRejectedValue(error);

    await expect(connectDB()).rejects.toThrow("Connection failed");

    expect(logger.error).toHaveBeenCalled();
  });
});
