import { Inngest } from "inngest";

import type { ClerkUserCreatedEvent, ClerkUserDeletedEvent } from "../types/clerkEvents.js";
import connectDB from "./db.js";
import logger from "./logger.js";
import SessionModel from "../models/Session.js";
import UserModel from "../models/User.js";
import { deleteStreamUser, upsertStreamUser } from "./stream.js";
import { reconcileActiveSessionMemberships } from "../services/sessionService.js";

const STALE_SESSION_MINUTES = 10;

export const inngest = new Inngest({
  id: "talent-iq",
});

/**
 * Business logic for syncing a newly created Clerk user.
 * Exported separately so it can be unit tested without Inngest.
 */
export async function handleUserCreated(event: ClerkUserCreatedEvent): Promise<void> {
  await connectDB();

  const { id, email_addresses, first_name, last_name, image_url } = event.data;

  const email = email_addresses.at(0)?.email_address;
  if (!email) {
    throw new Error("User created event does not contain an email address.");
  }

  const newUser = {
    clerkId: id,
    email,
    name: [first_name, last_name].filter(Boolean).join(" "),
    profileImage: image_url ?? "",
  };
  await UserModel.create(newUser);

  await upsertStreamUser({
    id: newUser.clerkId,
    name: newUser.name,
    image: newUser.profileImage,
  });
}

/**
 * Business logic for deleting a Clerk user.
 */
export async function handleUserDeleted(event: ClerkUserDeletedEvent): Promise<void> {
  await connectDB();

  const { id } = event.data;

  await UserModel.deleteOne({
    clerkId: id,
  });

  await deleteStreamUser(id);
}

const syncUser = inngest.createFunction(
  { id: "sync-user", triggers: [{ event: "clerk/user.created" }] },
  async ({ event }) => {
    await handleUserCreated(event as unknown as ClerkUserCreatedEvent);
  },
);

const deleteUserFromDB = inngest.createFunction(
  { id: "delete-user-from-db", triggers: [{ event: "clerk/user.deleted" }] },
  async ({ event }) => {
    await handleUserDeleted(event as unknown as ClerkUserDeletedEvent);
  },
);

async function cleanupAbandonedParticipants(): Promise<number> {
  await connectDB();

  const cutoff = new Date(Date.now() - STALE_SESSION_MINUTES * 60 * 1000);

  const result = await SessionModel.updateMany(
    {
      status: "active",
      participant: { $exists: true },
      participantLastActiveAt: { $lt: cutoff },
    },
    { $set: { participant: null, participantLastActiveAt: null } },
  );

  if (result.modifiedCount > 0) {
    logger.info({ count: result.modifiedCount }, "Cleaned up abandoned participants");
  }

  return result.modifiedCount;
}

const cleanupAbandonedSessions = inngest.createFunction(
  {
    id: "cleanup-abandoned-participants",
    triggers: [{ cron: `*/5 * * * *` }],
  },
  async () => {
    return await cleanupAbandonedParticipants();
  },
);

const reconcileSessionMembers = inngest.createFunction(
  {
    id: "reconcile-session-members",
    triggers: [{ cron: `*/5 * * * *` }],
  },
  async () => {
    const reconciled = await reconcileActiveSessionMemberships();
    logger.info({ reconciled }, "Reconciled session stream memberships");
    return reconciled;
  },
);

export const functions = [
  syncUser,
  deleteUserFromDB,
  cleanupAbandonedSessions,
  reconcileSessionMembers,
];
