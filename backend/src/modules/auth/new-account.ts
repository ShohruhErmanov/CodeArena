import type { Prisma } from "../../generated/prisma/client.js";
import { DEFAULT_AVATAR } from "../developer-profile/domain/avatar.js";

/** Everything a new account starts with: its developer profile at the entry rank and the first career event. */
export function newAccount(input: { email: string; passwordHash: string; displayName: string; internRankId: number }) {
  return {
    email: input.email,
    passwordHash: input.passwordHash,
    profile: {
      create: {
        displayName: input.displayName,
        displayNameKey: input.displayName.toLowerCase(),
        avatar: DEFAULT_AVATAR as unknown as Prisma.InputJsonValue,
        rankId: input.internRankId,
        careerHistory: { create: { eventType: "JOINED", toRankId: input.internRankId, note: "Joined CodeArena" } },
      },
    },
  } satisfies Prisma.UserCreateInput | Prisma.UserUncheckedCreateInput;
}
