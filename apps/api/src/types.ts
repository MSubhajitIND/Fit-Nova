import type { UserRole } from "@prisma/client";
import type { Request } from "express";

export type AuthUser = {
  uid: string;
  userId: string;
  email: string;
  name?: string;
  role: UserRole;
  provider?: "firebase" | "local" | "admin";
};

export type AuthenticatedRequest = Request & {
  authUser?: AuthUser;
};

export type UploadedFileRequest = AuthenticatedRequest & {
  file?: Express.Multer.File;
};
