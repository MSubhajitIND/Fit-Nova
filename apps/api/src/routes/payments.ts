import crypto from "node:crypto";

import { Router } from "express";
import { z } from "zod";

import { config } from "../config.js";
import { prisma } from "../lib/prisma.js";
import { razorpay } from "../lib/razorpay.js";
import type { AuthenticatedRequest } from "../types.js";
import { asyncHandler } from "../utils/async-handler.js";

const createOrderSchema = z.object({
  planCode: z.enum(["premium-monthly", "premium-quarterly"]),
  amountPaise: z.number().int().positive()
});

const verifySchema = z.object({
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1)
});

export const paymentsRouter = Router();

paymentsRouter.post("/order", asyncHandler(async (request: AuthenticatedRequest, response) => {
  const userId = request.authUser?.userId;

  if (!userId) {
    return response.status(401).json({ message: "Unauthorized." });
  }

  const parsed = createOrderSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ message: "Invalid order payload." });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId }
  });

  if (!user) {
    return response.status(404).json({ message: "User not found." });
  }

  const order = await razorpay.orders.create({
    amount: parsed.data.amountPaise,
    currency: "INR",
    notes: {
      planCode: parsed.data.planCode,
      userId: user.id
    }
  });

  await prisma.payment.create({
    data: {
      userId: user.id,
      razorpayOrderId: order.id,
      amountPaise: parsed.data.amountPaise,
      planCode: parsed.data.planCode,
      status: "FREE"
    }
  });

  response.status(201).json({
    order: {
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: config.RAZORPAY_KEY_ID
    }
  });
}));

paymentsRouter.post("/verify", asyncHandler(async (request, response) => {
  const parsed = verifySchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ message: "Invalid verification payload." });
  }

  const expectedSignature = crypto
    .createHmac("sha256", config.RAZORPAY_KEY_SECRET)
    .update(`${parsed.data.razorpayOrderId}|${parsed.data.razorpayPaymentId}`)
    .digest("hex");

  if (expectedSignature !== parsed.data.razorpaySignature) {
    return response.status(400).json({ message: "Payment signature verification failed." });
  }

  const payment = await prisma.payment.update({
    where: {
      razorpayOrderId: parsed.data.razorpayOrderId
    },
    data: {
      razorpayPaymentId: parsed.data.razorpayPaymentId,
      status: "ACTIVE"
    }
  });

  await prisma.user.update({
    where: {
      id: payment.userId
    },
    data: {
      subscriptionStatus: "ACTIVE"
    }
  });

  response.json({ success: true });
}));
