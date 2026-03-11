import { ReminderType } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";

import { prisma } from "../lib/prisma.js";
import type { AuthenticatedRequest } from "../types.js";
import { asyncHandler } from "../utils/async-handler.js";

const reminderSchema = z.object({
  type: z.nativeEnum(ReminderType),
  title: z.string().min(2),
  time: z.string().min(3),
  frequency: z.string().min(3),
  enabled: z.boolean().optional()
});

export const remindersRouter = Router();

const getUserId = async (userId?: string) => {
  const user = userId
    ? await prisma.user.findUnique({
        where: { id: userId }
      })
    : null;

  return user?.id ?? null;
};

remindersRouter.get("/", asyncHandler(async (request: AuthenticatedRequest, response) => {
  const userId = await getUserId(request.authUser?.userId);

  if (!userId) {
    return response.status(404).json({ message: "User not found." });
  }

  const reminders = await prisma.reminder.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" }
  });

  response.json({ reminders });
}));

remindersRouter.post("/", asyncHandler(async (request: AuthenticatedRequest, response) => {
  const parsed = reminderSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ message: "Invalid reminder payload." });
  }

  const userId = await getUserId(request.authUser?.userId);

  if (!userId) {
    return response.status(404).json({ message: "User not found." });
  }

  const reminder = await prisma.reminder.create({
    data: {
      userId,
      ...parsed.data
    }
  });

  response.status(201).json({ reminder });
}));
