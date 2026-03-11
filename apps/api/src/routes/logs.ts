import { Router } from "express";
import { z } from "zod";

import { prisma } from "../lib/prisma.js";
import type { AuthenticatedRequest } from "../types.js";
import { asyncHandler } from "../utils/async-handler.js";

const foodLogSchema = z.object({
  foodName: z.string().min(2),
  calories: z.number().int().nonnegative(),
  protein: z.number().nonnegative(),
  carbs: z.number().nonnegative(),
  fat: z.number().nonnegative(),
  source: z.string().optional()
});

const waterLogSchema = z.object({
  amountMl: z.number().int().positive()
});

const stepLogSchema = z.object({
  steps: z.number().int().nonnegative(),
  distanceKm: z.number().nonnegative().optional(),
  caloriesBurned: z.number().int().nonnegative().optional()
});

const weightLogSchema = z.object({
  weightKg: z.number().positive()
});

export const logsRouter = Router();

const getUser = async (userId?: string) => {
  if (!userId) {
    return null;
  }

  return prisma.user.findUnique({
    where: { id: userId }
  });
};

logsRouter.post("/food", asyncHandler(async (request: AuthenticatedRequest, response) => {
  const parsed = foodLogSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ message: "Invalid food log payload." });
  }

  const user = await getUser(request.authUser?.userId);

  if (!user) {
    return response.status(404).json({ message: "User not found." });
  }

  const log = await prisma.foodLog.create({
    data: {
      userId: user.id,
      ...parsed.data
    }
  });

  response.status(201).json({ log });
}));

logsRouter.post("/water", asyncHandler(async (request: AuthenticatedRequest, response) => {
  const parsed = waterLogSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ message: "Invalid water log payload." });
  }

  const user = await getUser(request.authUser?.userId);

  if (!user) {
    return response.status(404).json({ message: "User not found." });
  }

  const log = await prisma.waterLog.create({
    data: {
      userId: user.id,
      ...parsed.data
    }
  });

  response.status(201).json({ log });
}));

logsRouter.post("/steps", asyncHandler(async (request: AuthenticatedRequest, response) => {
  const parsed = stepLogSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ message: "Invalid step log payload." });
  }

  const user = await getUser(request.authUser?.userId);

  if (!user) {
    return response.status(404).json({ message: "User not found." });
  }

  const log = await prisma.stepLog.create({
    data: {
      userId: user.id,
      ...parsed.data
    }
  });

  response.status(201).json({ log });
}));

logsRouter.post("/weight", asyncHandler(async (request: AuthenticatedRequest, response) => {
  const parsed = weightLogSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ message: "Invalid weight log payload." });
  }

  const user = await getUser(request.authUser?.userId);

  if (!user) {
    return response.status(404).json({ message: "User not found." });
  }

  const log = await prisma.weightLog.create({
    data: {
      userId: user.id,
      ...parsed.data
    }
  });

  await prisma.user.update({
    where: {
      id: user.id
    },
    data: {
      weightKg: parsed.data.weightKg
    }
  });

  response.status(201).json({ log });
}));
