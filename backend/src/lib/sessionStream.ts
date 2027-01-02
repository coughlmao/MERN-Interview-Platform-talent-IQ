import type { CreateSessionResourcesOptions } from "../types/session.js";
import logger from "./logger.js";
import { chatClient, streamClient } from "./stream.js";

const chatChannel = (callId: string) => chatClient.channel("messaging", callId);

const videoCall = (callId: string) => streamClient.video.call("default", callId);

export async function createSessionResources({
  callId,
  clerkId,
  sessionId,
  problemTitle,
  difficulty,
}: CreateSessionResourcesOptions): Promise<void> {
  try {
    await videoCall(callId).getOrCreate({
      data: {
        created_by_id: clerkId,
        members: [{ user_id: clerkId }],
        custom: {
          sessionId,
          problemTitle,
          difficulty,
        },
      },
    });

    const channel = chatChannel(callId);

    await channel.watch();
    await channel.addMembers([clerkId]);
  } catch (error) {
    await deleteSessionResources(callId);
    throw error;
  }
}

export async function joinSessionResources(callId: string, clerkId: string): Promise<void> {
  try {
    await chatChannel(callId).addMembers([clerkId]);
    await videoCall(callId).updateCallMembers({
      update_members: [{ user_id: clerkId }],
    });
  } catch (error) {
    await removeChatMember(callId, clerkId).catch(() => {});
    await removeCallMember(callId, clerkId).catch(() => {});
    throw error;
  }
}

export async function leaveSessionResources(callId: string, clerkId: string): Promise<void> {
  await removeChatMember(callId, clerkId);
  await removeCallMember(callId, clerkId);
}

export async function getChatMemberIds(callId: string): Promise<Set<string>> {
  const { members } = await chatChannel(callId).queryMembers({});
  return new Set(
    members.map((member) => member.user_id).filter((userId): userId is string => Boolean(userId)),
  );
}

export async function getCallMemberIds(callId: string): Promise<Set<string>> {
  const { members } = await videoCall(callId).queryMembers();
  return new Set(
    members.map((member) => member.user_id).filter((userId): userId is string => Boolean(userId)),
  );
}

export async function removeChatMember(callId: string, clerkId: string): Promise<void> {
  try {
    await chatChannel(callId).removeMembers([clerkId]);
  } catch (error) {
    const members = await getChatMemberIds(callId);

    if (members.has(clerkId)) throw error;
  }
}

export async function removeCallMember(callId: string, clerkId: string): Promise<void> {
  try {
    await videoCall(callId).updateCallMembers({ remove_members: [clerkId] });
  } catch (error) {
    const members = await getCallMemberIds(callId);

    if (members.has(clerkId)) throw error;
  }
}

export async function syncSessionMembership(
  callId: string,
  expectedMembers: string[],
): Promise<void> {
  const desired = [...new Set(expectedMembers)];
  const currentChat = await getChatMemberIds(callId);
  const currentCall = await getCallMemberIds(callId);

  const chatToRemove = [...currentChat].filter((member) => !desired.includes(member));
  const callToRemove = [...currentCall].filter((member) => !desired.includes(member));
  const chatToAdd = desired.filter((member) => !currentChat.has(member));
  const callToAdd = desired.filter((member) => !currentCall.has(member));

  if (chatToRemove.length > 0) {
    await chatChannel(callId).removeMembers(chatToRemove);
  }

  if (callToRemove.length > 0) {
    await videoCall(callId).updateCallMembers({ remove_members: callToRemove });
  }

  if (chatToAdd.length > 0) {
    await chatChannel(callId).addMembers(chatToAdd);
  }

  if (callToAdd.length > 0) {
    await videoCall(callId).updateCallMembers({
      update_members: callToAdd.map((user_id) => ({ user_id })),
    });
  }
}

export async function deleteSessionResources(callId: string): Promise<void> {
  const errors: string[] = [];

  try {
    await videoCall(callId).delete({ hard: true });
  } catch (error) {
    errors.push(
      `video call deletion failed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  try {
    const channel = chatChannel(callId);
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
