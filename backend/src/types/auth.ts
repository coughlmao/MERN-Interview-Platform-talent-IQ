import type { Types } from "mongoose";

export interface RequestUser {
  _id: Types.ObjectId;
  clerkId: string;
  name: string;
  email: string;
  profileImage: string;
}
