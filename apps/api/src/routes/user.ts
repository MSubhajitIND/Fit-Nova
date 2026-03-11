import { GoalType } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";

import { prisma } from "../lib/prisma.js";
import type { AuthenticatedRequest } from "../types.js";
import { asyncHandler } from "../utils/async-handler.js";
import { calculateBmi, calculateDailyCalories, calculateWaterTargetMl } from "../utils/health.js";
import { calculateMacroTargets } from "../utils/nutrition.js";

const updateProfileSchema = z.object({
  name: z.string().min(2).optional(),
  age: z.number().int().min(13).max(100).optional(),
  gender: z.string().min(1).optional(),
  heightCm: z.number().positive().optional(),
  weightKg: z.number().positive().optional(),
  dailyCalories: z.number().int().positive().optional(),
  goal: z.nativeEnum(GoalType).optional(),
  activityLevel: z.string().min(1).optional(),
  cuisinePreference: z.string().min(1).optional()
});

export const userRouter = Router();

const ensureComputedTargets = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId }
  });

  if (!user) {
    return null;
  }

  const dailyCalories = user.dailyCalories ?? calculateDailyCalories({
    activityLevel: user.activityLevel,
    age: user.age,
    gender: user.gender,
    goal: user.goal,
    heightCm: user.heightCm,
    weightKg: user.weightKg
  });

  const computed = {
    bmi: calculateBmi(user.weightKg, user.heightCm),
    dailyCalories,
    waterTargetMl: calculateWaterTargetMl(user.weightKg),
    ...calculateMacroTargets({
      dailyCalories,
      goal: user.goal
    })
  };

  const needsUpdate =
    user.bmi !== computed.bmi
    || user.dailyCalories !== computed.dailyCalories
    || user.waterTargetMl !== computed.waterTargetMl
    || user.proteinTargetG !== computed.proteinTargetG
    || user.carbsTargetG !== computed.carbsTargetG
    || user.fatTargetG !== computed.fatTargetG
    || user.stepsTarget !== computed.stepsTarget;

  if (!needsUpdate) {
    return user;
  }

  return prisma.user.update({
    where: { id: user.id },
    data: computed
  });
};

userRouter.get("/profile", asyncHandler(async (request: AuthenticatedRequest, response) => {
  const userId = request.authUser?.userId;

  if (!userId) {
    return response.status(401).json({ message: "Unauthorized." });
  }

  const user = await ensureComputedTargets(userId);

  if (!user) {
    return response.status(404).json({ message: "Profile not found." });
  }

  response.json({ user });
}));

userRouter.put("/profile", asyncHandler(async (request: AuthenticatedRequest, response) => {
  const userId = request.authUser?.userId;

  if (!userId) {
    return response.status(401).json({ message: "Unauthorized." });
  }

  const parsed = updateProfileSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ message: "Invalid profile payload." });
  }

  const existing = await prisma.user.findUnique({
    where: { id: userId }
  });

  if (!existing) {
    return response.status(404).json({ message: "Profile not found." });
  }

  const merged = { ...existing, ...parsed.data };
  const calculatedDailyCalories = calculateDailyCalories({
    activityLevel: merged.activityLevel,
    age: merged.age,
    gender: merged.gender,
    goal: merged.goal,
    heightCm: merged.heightCm,
    weightKg: merged.weightKg
  });
  const effectiveDailyCalories = parsed.data.dailyCalories ?? calculatedDailyCalories;

  const updated = await prisma.user.update({
    where: {
      id: existing.id
    },
    data: {
      ...parsed.data,
      bmi: calculateBmi(merged.weightKg, merged.heightCm),
      dailyCalories: effectiveDailyCalories,
      waterTargetMl: calculateWaterTargetMl(merged.weightKg),
      ...calculateMacroTargets({
        dailyCalories: effectiveDailyCalories,
        goal: merged.goal
      })
    }
  });

  response.json({ user: updated });
}));
