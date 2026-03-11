import { Router } from "express";

import { calculateBmi, calculateDailyCalories, calculateWaterTargetMl } from "../utils/health.js";
import { calculateMacroTargets } from "../utils/nutrition.js";
import { prisma } from "../lib/prisma.js";
import type { AuthenticatedRequest } from "../types.js";
import { asyncHandler } from "../utils/async-handler.js";

export const progressRouter = Router();

const isSameUtcDay = (date: Date, reference: Date) =>
  date.getUTCFullYear() === reference.getUTCFullYear()
  && date.getUTCMonth() === reference.getUTCMonth()
  && date.getUTCDate() === reference.getUTCDate();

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

progressRouter.get("/", asyncHandler(async (request: AuthenticatedRequest, response) => {
  const userId = request.authUser?.userId;

  if (!userId) {
    return response.status(401).json({ message: "Unauthorized." });
  }

  const user = await ensureComputedTargets(userId);

  if (!user) {
    return response.status(404).json({ message: "User not found." });
  }

  const [foodLogs, waterLogs, stepLogs, weightLogs] = await Promise.all([
    prisma.foodLog.findMany({
      where: { userId: user.id },
      orderBy: { loggedAt: "desc" },
      take: 14
    }),
    prisma.waterLog.findMany({
      where: { userId: user.id },
      orderBy: { loggedAt: "desc" },
      take: 14
    }),
    prisma.stepLog.findMany({
      where: { userId: user.id },
      orderBy: { loggedAt: "desc" },
      take: 14
    }),
    prisma.weightLog.findMany({
      where: { userId: user.id },
      orderBy: { loggedAt: "desc" },
      take: 14
    })
  ]);

  const now = new Date();
  const todaysFoodLogs = foodLogs.filter((item) => isSameUtcDay(item.loggedAt, now));
  const todaysWaterLogs = waterLogs.filter((item) => isSameUtcDay(item.loggedAt, now));
  const todaysStepLogs = stepLogs.filter((item) => isSameUtcDay(item.loggedAt, now));
  const todaysWeightLogs = weightLogs.filter((item) => isSameUtcDay(item.loggedAt, now));

  const todayCalories = todaysFoodLogs.reduce((sum, item) => sum + item.calories, 0);
  const todayProtein = Math.round(todaysFoodLogs.reduce((sum, item) => sum + item.protein, 0));
  const todayCarbs = Math.round(todaysFoodLogs.reduce((sum, item) => sum + item.carbs, 0));
  const todayFat = Math.round(todaysFoodLogs.reduce((sum, item) => sum + item.fat, 0));
  const todayWater = todaysWaterLogs.reduce((sum, item) => sum + item.amountMl, 0);
  const todaySteps = todaysStepLogs.reduce((sum, item) => sum + item.steps, 0);

  const achievement = {
    calories: user.dailyCalories ? Math.min(todayCalories / user.dailyCalories, 1) : null,
    protein: user.proteinTargetG ? Math.min(todayProtein / user.proteinTargetG, 1) : null,
    carbs: user.carbsTargetG ? Math.min(todayCarbs / user.carbsTargetG, 1) : null,
    fat: user.fatTargetG ? Math.min(todayFat / user.fatTargetG, 1) : null,
    water: user.waterTargetMl ? Math.min(todayWater / user.waterTargetMl, 1) : null,
    steps: user.stepsTarget ? Math.min(todaySteps / user.stepsTarget, 1) : null
  };

  response.json({
    summary: {
      bmi: user.bmi,
      dailyCalories: user.dailyCalories,
      waterTargetMl: user.waterTargetMl,
      proteinTargetG: user.proteinTargetG,
      carbsTargetG: user.carbsTargetG,
      fatTargetG: user.fatTargetG,
      stepsTarget: user.stepsTarget
    },
    today: {
      calories: todayCalories,
      protein: todayProtein,
      carbs: todayCarbs,
      fat: todayFat,
      waterMl: todayWater,
      steps: todaySteps,
      latestWeightKg: todaysWeightLogs[0]?.weightKg ?? user.weightKg ?? null,
      meals: todaysFoodLogs.map((item) => ({
        id: item.id,
        foodName: item.foodName,
        calories: item.calories,
        protein: item.protein,
        carbs: item.carbs,
        fat: item.fat,
        source: item.source,
        loggedAt: item.loggedAt
      })),
      achievement
    },
    charts: {
      foodLogs,
      waterLogs,
      stepLogs,
      weightLogs
    }
  });
}));
