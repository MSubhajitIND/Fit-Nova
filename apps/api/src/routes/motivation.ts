import { MotivationStatus } from "@prisma/client";
import { Router } from "express";

import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../utils/async-handler.js";

export const motivationRouter = Router();

motivationRouter.get("/today", asyncHandler(async (_request, response) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const quote =
    (await prisma.motivationQuote.findFirst({
      where: {
        status: MotivationStatus.PUBLISHED,
        publishDate: {
          gte: today
        }
      },
      orderBy: {
        publishDate: "asc"
      }
    })) ??
    (await prisma.motivationQuote.findFirst({
      where: {
        status: MotivationStatus.PUBLISHED
      },
      orderBy: {
        createdAt: "desc"
      }
    }));

  response.json({
    quote: quote ?? {
      quote: "Consistency beats motivation.",
      author: "Fit Nova"
    }
  });
}));
