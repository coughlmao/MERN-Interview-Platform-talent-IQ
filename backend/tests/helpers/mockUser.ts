import { Types } from "mongoose";

import type { RequestUser } from "../../src/types/auth.js";

export function createMockUser(
  overrides: Partial<RequestUser> = {},
): RequestUser {
  return {
    _id: new Types.ObjectId(),
    clerkId: "user-123",
    name: "User",
    email: "user@email.com",
    profileImage: "image.png",
    ...overrides,
  };
}
