import { beforeEach, describe, expect, it, vi } from "vitest";

process.env.NODE_ENV = "development";
process.env.DB_URL = "mongodb://127.0.0.1:27017/talent-iq-test";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.INNGEST_EVENT_KEY = "test";
process.env.INNGEST_SIGNING_KEY = "test";
process.env.STREAM_API_KEY = "test";
process.env.STREAM_API_SECRET = "test";

const mocks = vi.hoisted(() => {
  const addMembers = vi.fn(async (_members: string[]) => {});
  const removeMembers = vi.fn(async (_members: string[]) => {});
  const queryMembers = vi.fn(async () => ({
    members: [] as { user_id: string }[],
  }));
  const updateCallMembers = vi.fn(
    async (_request: { update_members?: { user_id: string }[]; remove_members?: string[] }) => ({
      members: [] as { user_id: string }[],
    }),
  );
  const callQueryMembers = vi.fn(async () => ({
    members: [] as { user_id: string }[],
  }));

  return { addMembers, removeMembers, queryMembers, updateCallMembers, callQueryMembers };
});

vi.mock("../src/lib/stream.js", () => ({
  chatClient: {
    channel: vi.fn(() => ({
      watch: vi.fn(),
      addMembers: mocks.addMembers,
      removeMembers: mocks.removeMembers,
      queryMembers: mocks.queryMembers,
      delete: vi.fn(),
    })),
  },
  streamClient: {
    video: {
      call: vi.fn(() => ({
        getOrCreate: vi.fn(),
        delete: vi.fn(),
        updateCallMembers: mocks.updateCallMembers,
        queryMembers: mocks.callQueryMembers,
      })),
    },
  },
}));

const { joinSessionResources, leaveSessionResources, syncSessionMembership } =
  await import("../src/lib/sessionStream.js");

type ChatState = string[];
type CallState = string[];

describe("sessionStream membership sync", () => {
  let chatMembers: ChatState;
  let callMembers: CallState;

  beforeEach(() => {
    chatMembers = ["host"];
    callMembers = ["host"];

    vi.clearAllMocks();

    mocks.queryMembers.mockImplementation(async () => ({
      members: chatMembers.map((user_id) => ({ user_id })),
    }));
    mocks.callQueryMembers.mockImplementation(async () => ({
      members: callMembers.map((user_id) => ({ user_id })),
    }));
    mocks.addMembers.mockImplementation(async (members: string[]) => {
      chatMembers = [...new Set([...chatMembers, ...members])];
    });
    mocks.removeMembers.mockImplementation(async (members: string[]) => {
      chatMembers = chatMembers.filter((member) => !members.includes(member));
    });
    mocks.updateCallMembers.mockImplementation(async (request) => {
      if (request.remove_members?.length) {
        callMembers = callMembers.filter((member) => !request.remove_members?.includes(member));
      }

      if (request.update_members?.length) {
        callMembers = [
          ...new Set([...callMembers, ...request.update_members.map((member) => member.user_id)]),
        ];
      }

      return { members: callMembers.map((user_id) => ({ user_id })) };
    });
  });

  it("adds both chat and video membership when joining", async () => {
    await joinSessionResources("call-1", "participant");

    expect(mocks.addMembers).toHaveBeenCalledWith(["participant"]);
    expect(mocks.updateCallMembers).toHaveBeenCalledWith({
      update_members: [{ user_id: "participant" }],
    });
    expect(chatMembers).toContain("participant");
    expect(callMembers).toContain("participant");
  });

  it("rolls back both memberships when adding the call member fails", async () => {
    mocks.updateCallMembers.mockRejectedValueOnce(new Error("video unavailable"));

    await expect(joinSessionResources("call-1", "participant")).rejects.toThrow(
      "video unavailable",
    );

    expect(mocks.removeMembers).toHaveBeenCalledWith(["participant"]);
    expect(mocks.updateCallMembers).toHaveBeenCalledWith({
      remove_members: ["participant"],
    });
  });

  it("removes both chat and video membership when leaving", async () => {
    chatMembers = ["host", "participant"];
    callMembers = ["host", "participant"];

    await leaveSessionResources("call-1", "participant");

    expect(mocks.removeMembers).toHaveBeenCalledWith(["participant"]);
    expect(mocks.updateCallMembers).toHaveBeenCalledWith({
      remove_members: ["participant"],
    });
    expect(chatMembers).not.toContain("participant");
    expect(callMembers).not.toContain("participant");
  });

  it("treats removal of an already-absent member as success", async () => {
    chatMembers = ["host"];
    callMembers = ["host"];

    mocks.removeMembers.mockRejectedValueOnce(new Error("not a member"));
    mocks.updateCallMembers.mockRejectedValueOnce(new Error("not a member"));

    await expect(leaveSessionResources("call-1", "participant")).resolves.toBeUndefined();
  });

  it("syncs expected membership by removing extras and adding missing", async () => {
    chatMembers = ["host", "stranger"];
    callMembers = ["host", "stranger"];

    await syncSessionMembership("call-1", ["host", "participant"]);

    expect(mocks.removeMembers).toHaveBeenCalledWith(["stranger"]);
    expect(mocks.addMembers).toHaveBeenCalledWith(["participant"]);
    expect(mocks.updateCallMembers).toHaveBeenCalledWith({
      remove_members: ["stranger"],
    });
    expect(mocks.updateCallMembers).toHaveBeenCalledWith({
      update_members: [{ user_id: "participant" }],
    });
  });

  it("is idempotent when membership already matches", async () => {
    chatMembers = ["host", "participant"];
    callMembers = ["host", "participant"];

    await syncSessionMembership("call-1", ["host", "participant"]);

    expect(mocks.removeMembers).not.toHaveBeenCalled();
    expect(mocks.addMembers).not.toHaveBeenCalled();
    expect(mocks.updateCallMembers).not.toHaveBeenCalled();
  });
});
