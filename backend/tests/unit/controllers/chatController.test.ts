import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Request, Response } from "express";

import AppError from "../../../src/errors/AppError.js";
import { getStreamToken } from "../../../src/controllers/chatController.js";
import { chatClient } from "../../../src/lib/stream.js";
import { createMockUser } from "../../helpers/mockUser.js";

vi.mock("../../../src/lib/stream.js", () => ({
  chatClient: {
    createToken: vi.fn(),
  },
}));

describe("getStreamToken", () => {
  let req: Partial<Request>;
  let res: Partial<Response>;

  beforeEach(() => {
    vi.clearAllMocks();

    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };
  });

  it("returns a Stream token for an authenticated user", async () => {
    req = {
      user: createMockUser(),
    };

    vi.mocked(chatClient.createToken).mockReturnValue("mock-token");

    await getStreamToken(req as Request, res as Response);

    expect(chatClient.createToken).toHaveBeenCalledWith("user-123");

    expect(res.status).toHaveBeenCalledWith(200);

    expect(res.json).toHaveBeenCalledWith({
      token: "mock-token",
      userId: "user-123",
      userName: "User",
      image: "image.png",
    });
  });

  it("throws AppError when user is missing", async () => {
    req = {};

    const promise = getStreamToken(req as Request, res as Response);

    await expect(promise).rejects.toBeInstanceOf(AppError);
    await expect(promise).rejects.toMatchObject({
      statusCode: 401,
      message: "Unauthorized",
    });

    expect(chatClient.createToken).not.toHaveBeenCalled();

    expect(res.status).not.toHaveBeenCalled();

    expect(res.json).not.toHaveBeenCalled();
  });
});
