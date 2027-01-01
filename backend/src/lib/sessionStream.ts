import type { CreateSessionResourcesOptions } from "../types/session.js";
import logger from "./logger.js";
import { chatClient, streamClient } from "./stream.js";

export async function createSessionResources({
  callId,
  clerkId,
  sessionId,
  problemTitle,
  difficulty,
}: CreateSessionResourcesOptions): Promise<void> {
  try {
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
  } catch (error) {
    await deleteSessionResources(callId);
    throw error;
  }
}

export async function joinSessionResources(callId: string, clerkId: string): Promise<void> {
  const channel = chatClient.channel("messaging", callId);

  await channel.addMembers([clerkId]);
}

export async function leaveSessionResources(callId: string, clerkId: string): Promise<void> {
  const channel = chatClient.channel("messaging", callId);

  try {
    await channel.removeMembers([clerkId]);
  } catch (error) {
    logger.error({ err: error }, `Failed to remove chat member ${clerkId} from ${callId}`);
    throw error;
  }
}

export async function deleteSessionResources(callId: string): Promise<void> {
  const errors: string[] = [];

  try {
    await streamClient.video.call("default", callId).delete({
      hard: true,
    });
  } catch (error) {
    errors.push(
      `video call deletion failed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  try {
    const channel = chatClient.channel("messaging", callId);
    await channel.delete();
  } catch (error) {
    errors.push(
      `chat channel deletion failed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  if (errors.length > 0) {
    logger.error({ errors, callId }, "Partial cleanup during session deletion");
  }
}
