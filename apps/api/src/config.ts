import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(8080),
  DATABASE_URL: z.string().min(1),
  DIRECT_URL: z.string().min(1),
  FIREBASE_PROJECT_ID: z.string().min(1),
  FIREBASE_CLIENT_EMAIL: z.string().min(1),
  FIREBASE_PRIVATE_KEY: z.string().min(1),
  JWT_SECRET: z.string().min(8).default("fitnova-local-jwt-secret"),
  AI_PROVIDER: z.enum(["gemini", "qwen"]).default("qwen"),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default("gemini-3-flash-preview"),
  QWEN_API_KEY: z.string().optional(),
  QWEN_BASE_URL: z.string().url().default("https://dashscope-intl.aliyuncs.com/compatible-mode/v1"),
  QWEN_MODEL: z.string().default("qwen-plus"),
  RAZORPAY_KEY_ID: z.string().min(1),
  RAZORPAY_KEY_SECRET: z.string().min(1),
  ADMIN_PANEL_USER: z.string().default("admin"),
  ADMIN_PANEL_PASSWORD: z.string().default("pass"),
  ADMIN_PANEL_TOKEN: z.string().default("local-admin-session"),
  ADMIN_BASE_URL: z.string().url(),
  WEB_BASE_URL: z.string().url().default("http://localhost:5174"),
  APP_BASE_URL: z.string().url()
});

export const config = envSchema.parse(process.env);
