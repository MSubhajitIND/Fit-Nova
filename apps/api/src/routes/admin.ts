import { GoalType, MealType, MotivationStatus, SettingCategory } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";

import { config } from "../config.js";
import { requireAdminAccess } from "../middleware/auth.js";
import { prisma } from "../lib/prisma.js";
import { upload } from "../lib/uploads.js";
import type { UploadedFileRequest } from "../types.js";
import { asyncHandler } from "../utils/async-handler.js";

const loginSchema = z.object({
  identifier: z.string().min(1),
  password: z.string().min(1)
});

const mealSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2),
  description: z.string().optional(),
  calories: z.number().int().positive(),
  protein: z.number().nonnegative(),
  carbs: z.number().nonnegative(),
  fat: z.number().nonnegative(),
  cuisine: z.string().optional(),
  goalCategory: z.nativeEnum(GoalType),
  mealType: z.nativeEnum(MealType),
  prepTimeMin: z.number().int().positive().optional(),
  difficulty: z.string().optional(),
  photoUrl: z.string().optional(),
  videoUrl: z.string().optional(),
  ingredients: z.array(z.string().min(1)),
  recipeSteps: z.array(z.string().min(1))
});

const exerciseSchema = z.object({
  name: z.string().min(2),
  muscleGroup: z.string().min(2),
  difficulty: z.string().min(2),
  equipment: z.string().optional(),
  videoUrl: z.string().optional(),
  caloriesBurn: z.number().int().optional(),
  instructions: z.array(z.string().min(1))
});

const settingSchema = z.object({
  items: z.array(
    z.object({
      category: z.nativeEnum(SettingCategory),
      key: z.string().min(2),
      value: z.string()
    })
  )
});

const programSchema = z.object({
  name: z.string().min(2),
  goal: z.nativeEnum(GoalType),
  workoutType: z.string().min(2),
  duration: z.number().int().positive(),
  description: z.string().min(5),
  items: z.array(
    z.object({
      exerciseId: z.string().min(1),
      dayLabel: z.string().min(2),
      sets: z.number().int().positive(),
      reps: z.string().min(1),
      orderIndex: z.number().int().nonnegative().optional()
    })
  )
});

const motivationSchema = z.object({
  quote: z.string().min(3),
  author: z.string().optional(),
  status: z.nativeEnum(MotivationStatus).default(MotivationStatus.PUBLISHED),
  publishDate: z.string().datetime().optional()
});

export const adminRouter = Router();

const isDatabaseOfflineError = (error: unknown) =>
  error instanceof Error && error.message.includes("Can't reach database server");

adminRouter.post("/login", asyncHandler(async (request, response) => {
  const parsed = loginSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ message: "Invalid login payload." });
  }

  const identifier = parsed.data.identifier.trim().toLowerCase();

  if (
    identifier !== config.ADMIN_PANEL_USER.toLowerCase() ||
    parsed.data.password !== config.ADMIN_PANEL_PASSWORD
  ) {
    return response.status(401).json({ message: "Invalid credentials." });
  }

  response.json({
    token: config.ADMIN_PANEL_TOKEN,
    admin: {
      id: config.ADMIN_PANEL_USER,
      name: "Admin"
    }
  });
}));

adminRouter.use(requireAdminAccess);

adminRouter.get("/dashboard", asyncHandler(async (_request, response) => {
  try {
    const [
      users,
      meals,
      exercises,
      programs,
      subscriptions,
      paymentAggregate,
      recentUsers,
      recentPayments,
      bmiAggregate
    ] = await Promise.all([
      prisma.user.count(),
      prisma.meal.count(),
      prisma.exercise.count(),
      prisma.workoutProgram.count(),
      prisma.payment.count({
        where: {
          status: "ACTIVE"
        }
      }),
      prisma.payment.aggregate({
        _sum: {
          amountPaise: true
        },
        where: {
          status: "ACTIVE"
        }
      }),
      prisma.user.findMany({
        orderBy: {
          createdAt: "desc"
        },
        take: 5
      }),
      prisma.payment.findMany({
        include: {
          user: true
        },
        orderBy: {
          createdAt: "desc"
        },
        take: 5
      }),
      prisma.user.aggregate({
        _avg: {
          bmi: true
        }
      })
    ]);

    return response.json({
      metrics: {
        users,
        meals,
        exercises,
        programs,
        subscriptions,
        revenueInr: Math.round((paymentAggregate._sum.amountPaise ?? 0) / 100),
        freeUsers: Math.max(users - subscriptions, 0),
        averageBmi: Number((bmiAggregate._avg.bmi ?? 0).toFixed(1))
      },
      recentUsers,
      recentPayments: recentPayments.map((payment) => ({
        id: payment.id,
        amountPaise: payment.amountPaise,
        status: payment.status,
        planCode: payment.planCode,
        createdAt: payment.createdAt,
        userName: payment.user.name
      })),
      offline: false
    });
  } catch (error) {
    if (isDatabaseOfflineError(error)) {
      return response.json({
        metrics: {
          users: 0,
          meals: 0,
          exercises: 0,
          programs: 0,
          subscriptions: 0,
          revenueInr: 0,
          freeUsers: 0,
          averageBmi: 0
        },
        recentUsers: [],
        recentPayments: [],
        offline: true
      });
    }

    throw error;
  }
}));

adminRouter.get("/users", asyncHandler(async (_request, response) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: {
        createdAt: "desc"
      },
      take: 100
    });

    return response.json({ users, offline: false });
  } catch (error) {
    if (isDatabaseOfflineError(error)) {
      return response.json({ users: [], offline: true });
    }

    throw error;
  }
}));

adminRouter.get("/meals", asyncHandler(async (_request, response) => {
  try {
    const meals = await prisma.meal.findMany({
      orderBy: {
        createdAt: "desc"
      }
    });

    return response.json({ meals, offline: false });
  } catch (error) {
    if (isDatabaseOfflineError(error)) {
      return response.json({ meals: [], offline: true });
    }

    throw error;
  }
}));

adminRouter.post("/meal", asyncHandler(async (request, response) => {
  const parsed = mealSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ message: "Invalid meal payload." });
  }

  const meal = await prisma.meal.create({
    data: {
      ...parsed.data,
      photoUrl: parsed.data.photoUrl?.trim() ? parsed.data.photoUrl : null,
      videoUrl: parsed.data.videoUrl?.trim() ? parsed.data.videoUrl : null
    }
  });

  response.status(201).json({ meal });
}));

adminRouter.get("/exercises", asyncHandler(async (_request, response) => {
  try {
    const exercises = await prisma.exercise.findMany({
      orderBy: {
        createdAt: "desc"
      }
    });

    return response.json({ exercises, offline: false });
  } catch (error) {
    if (isDatabaseOfflineError(error)) {
      return response.json({ exercises: [], offline: true });
    }

    throw error;
  }
}));

adminRouter.post("/exercise", asyncHandler(async (request, response) => {
  const parsed = exerciseSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ message: "Invalid exercise payload." });
  }

  const exercise = await prisma.exercise.create({
    data: {
      ...parsed.data,
      videoUrl: parsed.data.videoUrl?.trim() ? parsed.data.videoUrl : null
    }
  });

  response.status(201).json({ exercise });
}));

adminRouter.get("/programs", asyncHandler(async (_request, response) => {
  const programs = await prisma.workoutProgram.findMany({
    include: {
      items: {
        include: {
          exercise: true
        },
        orderBy: [{ dayLabel: "asc" }, { orderIndex: "asc" }]
      }
    },
    orderBy: {
      createdAt: "desc"
    }
  });

  response.json({ programs });
}));

adminRouter.post("/programs", asyncHandler(async (request, response) => {
  const parsed = programSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ message: "Invalid program payload." });
  }

  const program = await prisma.workoutProgram.create({
    data: {
      name: parsed.data.name,
      goal: parsed.data.goal,
      workoutType: parsed.data.workoutType,
      duration: parsed.data.duration,
      description: parsed.data.description,
      items: {
        create: parsed.data.items.map((item, index) => ({
          exerciseId: item.exerciseId,
          dayLabel: item.dayLabel,
          sets: item.sets,
          reps: item.reps,
          orderIndex: item.orderIndex ?? index
        }))
      }
    },
    include: {
      items: true
    }
  });

  response.status(201).json({ program });
}));

adminRouter.get("/motivation", asyncHandler(async (_request, response) => {
  const quotes = await prisma.motivationQuote.findMany({
    orderBy: {
      createdAt: "desc"
    }
  });

  response.json({ quotes });
}));

adminRouter.post("/motivation", asyncHandler(async (request, response) => {
  const parsed = motivationSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ message: "Invalid motivation payload." });
  }

  const quote = await prisma.motivationQuote.create({
    data: {
      quote: parsed.data.quote,
      author: parsed.data.author,
      status: parsed.data.status,
      publishDate: typeof parsed.data.publishDate === "string" ? new Date(parsed.data.publishDate) : null
    }
  });

  response.status(201).json({ quote });
}));

adminRouter.get("/settings", asyncHandler(async (_request, response) => {
  try {
    const settings = await prisma.appSetting.findMany({
      orderBy: [{ category: "asc" }, { key: "asc" }]
    });

    return response.json({ settings, offline: false });
  } catch (error) {
    if (isDatabaseOfflineError(error)) {
      return response.json({ settings: [], offline: true });
    }

    throw error;
  }
}));

adminRouter.put("/settings", asyncHandler(async (request, response) => {
  const parsed = settingSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ message: "Invalid settings payload." });
  }

  await prisma.$transaction(
    parsed.data.items.map((item) =>
      prisma.appSetting.upsert({
        where: { key: item.key },
        create: item,
        update: {
          category: item.category,
          value: item.value
        }
      })
    )
  );

  const settings = await prisma.appSetting.findMany({
    orderBy: [{ category: "asc" }, { key: "asc" }]
  });

  response.json({ settings });
}));

adminRouter.post(
  "/upload",
  upload.single("file"),
  asyncHandler(async (request: UploadedFileRequest, response) => {
    if (!request.file) {
      return response.status(400).json({ message: "No file uploaded." });
    }

    response.status(201).json({
      file: {
        name: request.file.filename,
        originalName: request.file.originalname,
        mimeType: request.file.mimetype,
        size: request.file.size,
        url: `${request.protocol}://${request.get("host")}/uploads/${request.file.filename}`
      }
    });
  })
);
