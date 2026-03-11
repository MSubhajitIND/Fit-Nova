import { GoalType, MealType } from "@prisma/client";
import { Router } from "express";

import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../utils/async-handler.js";

export const contentRouter = Router();

contentRouter.get("/meals", asyncHandler(async (request, response) => {
  const cuisine = typeof request.query.cuisine === "string" ? request.query.cuisine : undefined;
  const goalCategory =
    typeof request.query.goalCategory === "string" && request.query.goalCategory in GoalType
      ? (request.query.goalCategory as GoalType)
      : undefined;
  const mealType =
    typeof request.query.mealType === "string" && request.query.mealType in MealType
      ? (request.query.mealType as MealType)
      : undefined;
  const minProtein =
    typeof request.query.minProtein === "string" ? Number(request.query.minProtein) : undefined;
  const maxCarbs =
    typeof request.query.maxCarbs === "string" ? Number(request.query.maxCarbs) : undefined;
  const maxFat =
    typeof request.query.maxFat === "string" ? Number(request.query.maxFat) : undefined;

  const meals = await prisma.meal.findMany({
    where: {
      cuisine,
      goalCategory,
      mealType,
      protein: typeof minProtein === "number" && !Number.isNaN(minProtein) ? { gte: minProtein } : undefined,
      carbs: typeof maxCarbs === "number" && !Number.isNaN(maxCarbs) ? { lte: maxCarbs } : undefined,
      fat: typeof maxFat === "number" && !Number.isNaN(maxFat) ? { lte: maxFat } : undefined
    },
    orderBy: {
      createdAt: "desc"
    }
  });

  response.json({ meals });
}));

contentRouter.get("/meals/:id", asyncHandler(async (request, response) => {
  const mealId = String(request.params.id);

  const meal = await prisma.meal.findUnique({
    where: {
      id: mealId
    }
  });

  if (!meal) {
    return response.status(404).json({ message: "Meal not found." });
  }

  response.json({ meal });
}));

contentRouter.get("/exercises", asyncHandler(async (_request, response) => {
  const exercises = await prisma.exercise.findMany({
    orderBy: {
      createdAt: "desc"
    }
  });

  response.json({ exercises });
}));

contentRouter.get("/programs", asyncHandler(async (_request, response) => {
  const programs = await prisma.workoutProgram.findMany({
    include: {
      items: {
        include: {
          exercise: true
        },
        orderBy: [{ dayLabel: "asc" }]
      }
    },
    orderBy: {
      createdAt: "desc"
    }
  });

  response.json({ programs });
}));

contentRouter.get("/programs/:id", asyncHandler(async (request, response) => {
  const programId = String(request.params.id);

  const program = await prisma.workoutProgram.findUnique({
    where: {
      id: programId
    },
    include: {
      items: {
        include: {
          exercise: true
        },
        orderBy: [{ dayLabel: "asc" }]
      }
    }
  });

  if (!program) {
    return response.status(404).json({ message: "Program not found." });
  }

  response.json({ program });
}));
