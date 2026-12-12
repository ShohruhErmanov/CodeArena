import type { UserRole } from "../../generated/prisma/client.js";

/** The authenticated caller, loaded from the database on every request. */
export interface RequestUser {
  id: string;
  role: UserRole;
  profileId: string | null;
}

declare module "express-serve-static-core" {
  interface Request {
    user?: RequestUser;
  }
}
