import type { Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

import { config } from "../config.js";
import { prisma } from "../lib/prisma.js";
import { verifyFirebaseToken } from "../lib/firebase.js";
import type { AuthenticatedRequest } from "../types.js";

export const requireAuth = async (
  request: AuthenticatedRequest,
  response: Response,
  next: NextFunction
) => {
  const authorization = request.header("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return response.status(401).json({ message: "Missing bearer token." });
  }

  const token = authorization.replace("Bearer ", "");

  try {
    const localPayload = jwt.verify(token, config.JWT_SECRET) as {
      sub: string;
      email: string;
      name?: string;
      role?: "USER" | "ADMIN";
      provider?: "local";
    };

    if (localPayload?.provider === "local") {
      request.authUser = {
        uid: localPayload.sub,
        userId: localPayload.sub,
        email: localPayload.email,
        name: localPayload.name,
        role: localPayload.role ?? "USER",
        provider: "local"
      };

      return next();
    }
  } catch {
    // Continue to Firebase verification if token is not a local JWT.
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const user = await prisma.user.findUnique({
      where: {
        firebaseUid: decoded.uid
      }
    });

    request.authUser = {
      uid: decoded.uid,
      userId: user?.id ?? decoded.uid,
      email: decoded.email ?? "",
      name: decoded.name,
      role: user?.role ?? "USER",
      provider: "firebase"
    };

    next();
  } catch (error) {
    const message =
      error instanceof Error && error.message === "Firebase Admin credentials are not configured."
        ? error.message
        : "Invalid auth token.";

    return response.status(401).json({ message });
  }
};

export const requireAdmin = (
  request: AuthenticatedRequest,
  response: Response,
  next: NextFunction
) => {
  if (!request.authUser || request.authUser.role !== "ADMIN") {
    return response.status(403).json({ message: "Admin access required." });
  }

  next();
};

export const requireAdminAccess = async (
  request: AuthenticatedRequest,
  response: Response,
  next: NextFunction
) => {
  const authorization = request.header("authorization");

  if (authorization?.startsWith("Bearer ")) {
    const token = authorization.replace("Bearer ", "");

    if (token === config.ADMIN_PANEL_TOKEN) {
      request.authUser = {
        uid: "local-admin",
        userId: "local-admin",
        email: "admin@fitnova.local",
        name: "Admin",
        role: "ADMIN",
        provider: "admin"
      };

      return next();
    }
  }

  return requireAuth(request, response, () => requireAdmin(request, response, next));
};
