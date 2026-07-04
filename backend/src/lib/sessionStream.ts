import type { CreateSessionResourcesOptions } from "../types/session.js";
import { chatClient, streamClient } from "./stream.js";

export async function createSessionResources({
  callId,
  clerkId,
  sessionId,
  problemTitle,
  difficulty,
}: CreateSessionResourcesOptions): Promise<void> {
  await streamClient.video.call("default", callId).getOrCreate({
    data: {
      created_by_id: clerkId,
      custom: {
        sessionId,
        problemTitle,
        difficulty,
      },
    },
  });

  const channel = chatClient.channel("messaging", callId, {
    created_by_id: clerkId,
  });

  await channel.watch();
  await channel.addMembers([clerkId]);
}

export async function joinSessionResources(
  callId: string,
  clerkId: string,
): Promise<void> {
  const channel = chatClient.channel("messaging", callId);

  await channel.addMembers([clerkId]);
}

export async function deleteSessionResources(callId: string): Promise<void> {
  await streamClient.video.call("default", callId).delete({
    hard: true,
  });

  const channel = chatClient.channel("messaging", callId);

  await channel.delete();
}
