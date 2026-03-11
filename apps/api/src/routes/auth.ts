import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";

import { config } from "../config.js";
import { prisma } from "../lib/prisma.js";
import { verifyFirebaseToken } from "../lib/firebase.js";
import { asyncHandler } from "../utils/async-handler.js";
import { calculateBmi, calculateDailyCalories, calculateWaterTargetMl } from "../utils/health.js";
import { calculateMacroTargets } from "../utils/nutrition.js";

const payloadSchema = z.object({
  idToken: z.string().min(1)
});

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6)
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

export const authRouter = Router();

const createLocalToken = (user: { id: string; email: string; name: string; role: "USER" | "ADMIN" }) =>
  jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      provider: "local"
    },
    config.JWT_SECRET,
    { expiresIn: "7d" }
  );

authRouter.post("/google", asyncHandler(async (request, response) => {
  const parsed = payloadSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ message: "Invalid auth payload." });
  }

  const decoded = await verifyFirebaseToken(parsed.data.idToken);

  const user = await prisma.user.upsert({
    where: {
      firebaseUid: decoded.uid
    },
    create: {
      firebaseUid: decoded.uid,
      email: decoded.email ?? "",
      name: decoded.name ?? "Fit Nova User",
      bmi: null,
      dailyCalories: null,
      waterTargetMl: null
    },
    update: {
      email: decoded.email ?? "",
      name: decoded.name ?? "Fit Nova User"
    }
  });

  const bmi = calculateBmi(user.weightKg, user.heightCm);
  const dailyCalories = calculateDailyCalories({
    activityLevel: user.activityLevel,
    age: user.age,
    gender: user.gender,
    goal: user.goal,
    heightCm: user.heightCm,
    weightKg: user.weightKg
  });
  const waterTargetMl = calculateWaterTargetMl(user.weightKg);
  const macroTargets = calculateMacroTargets({
    dailyCalories,
    goal: user.goal
  });

  if (bmi || dailyCalories || waterTargetMl) {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        bmi,
        dailyCalories,
        waterTargetMl,
        ...macroTargets
      }
    });
  }

  response.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      subscriptionStatus: user.subscriptionStatus
    }
  });
}));

authRouter.post("/register", asyncHandler(async (request, response) => {
  const parsed = registerSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ message: "Invalid registration payload." });
  }

  const email = parsed.data.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing?.passwordHash) {
    return response.status(409).json({ message: "Email already registered." });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const user =
    existing
      ? await prisma.user.update({
          where: { id: existing.id },
          data: {
            name: parsed.data.name,
            passwordHash
          }
        })
      : await prisma.user.create({
          data: {
            email,
            name: parsed.data.name,
            passwordHash,
            bmi: null,
            dailyCalories: null,
            waterTargetMl: null
          }
        });

  response.status(201).json({
    token: createLocalToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    }),
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      subscriptionStatus: user.subscriptionStatus
    }
  });
}));

authRouter.post("/login", asyncHandler(async (request, response) => {
  const parsed = loginSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ message: "Invalid login payload." });
  }

  const email = parsed.data.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user?.passwordHash) {
    return response.status(401).json({ message: "Invalid email or password." });
  }

  const isValid = await bcrypt.compare(parsed.data.password, user.passwordHash);

  if (!isValid) {
    return response.status(401).json({ message: "Invalid email or password." });
  }

  response.json({
    token: createLocalToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    }),
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      subscriptionStatus: user.subscriptionStatus
    }
  });
}));
