import { Router } from "express";
import multer from "multer";
import { z } from "zod";

import { prisma } from "../lib/prisma.js";
import { analyzeFoodImageWithGemini, analyzeFoodWithGemini } from "../lib/gemini.js";
import type { AuthenticatedRequest, UploadedFileRequest } from "../types.js";
import { asyncHandler } from "../utils/async-handler.js";

const analyzeFoodSchema = z.object({
  foodName: z.string().min(2)
});

export const foodRouter = Router();
const imageUpload = multer({ storage: multer.memoryStorage() });

const getUserContext = async (uid?: string) => {
  if (!uid) {
    return undefined;
  }

  const user = await prisma.user.findUnique({
    where: { id: uid }
  });

  return user
    ? {
        bmi: user.bmi,
        goal: user.goal,
        dailyCalories: user.dailyCalories
      }
    : undefined;
};

foodRouter.post("/analyze", asyncHandler(async (request: AuthenticatedRequest, response) => {
  const uid = request.authUser?.uid;

  if (!uid) {
    return response.status(401).json({ message: "Unauthorized." });
  }

  const parsed = analyzeFoodSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ message: "Invalid food query." });
  }

  const analysis = await analyzeFoodWithGemini({
    foodName: parsed.data.foodName,
    userContext: await getUserContext(request.authUser?.userId)
  });

  response.json({ analysis });
}));

foodRouter.post(
  "/analyze-image",
  imageUpload.single("image"),
  asyncHandler(async (request: UploadedFileRequest, response) => {
    const uid = request.authUser?.uid;

    if (!uid) {
      return response.status(401).json({ message: "Unauthorized." });
    }

    if (!request.file) {
      return response.status(400).json({ message: "Food image is required." });
    }

    const analysis = await analyzeFoodImageWithGemini({
      imageBase64: request.file.buffer.toString("base64"),
      mimeType: request.file.mimetype,
      userContext: await getUserContext(request.authUser?.userId)
    });

    response.json({ analysis });
  })
);
