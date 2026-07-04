import { StreamClient } from "@stream-io/node-sdk";
import { StreamChat } from "stream-chat";

import ENV from "./env.js";
import logger from "./logger.js";

const apiKey = ENV.STREAM_API_KEY;
const apiSecret = ENV.STREAM_API_SECRET;

if (!apiKey || !apiSecret) {
  throw new Error("Stream API key and secret must be provided");
}

export const chatClient = StreamChat.getInstance(apiKey, apiSecret);

export const streamClient = new StreamClient(apiKey, apiSecret);

export interface StreamUserData {
  id: string;
  name: string;
  image?: string;
}

export async function upsertStreamUser(
  userData: StreamUserData,
): Promise<void> {
  await chatClient.upsertUser(userData);

  logger.info(
    {
      userId: userData.id,
    },
    "Stream user upserted",
  );
}

export async function deleteStreamUser(userId: string): Promise<void> {
  await chatClient.deleteUser(userId);

  logger.info(
    {
      userId,
    },
    "Stream user deleted",
  );
}
