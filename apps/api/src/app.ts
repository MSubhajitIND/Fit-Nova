import cors from "cors";
import express from "express";
import morgan from "morgan";
import path from "node:path";
import type { NextFunction, Request, Response } from "express";

import { config } from "./config.js";
import { requireAuth } from "./middleware/auth.js";
import { adminRouter } from "./routes/admin.js";
import { authRouter } from "./routes/auth.js";
import { contentRouter } from "./routes/content.js";
import { foodRouter } from "./routes/food.js";
import { healthRouter } from "./routes/health.js";
import { logsRouter } from "./routes/logs.js";
import { motivationRouter } from "./routes/motivation.js";
import { paymentsRouter } from "./routes/payments.js";
import { progressRouter } from "./routes/progress.js";
import { remindersRouter } from "./routes/reminders.js";
import { userRouter } from "./routes/user.js";

export const app = express();

app.use(
  cors({
    origin: config.NODE_ENV === "development" ? true : [config.ADMIN_BASE_URL, config.WEB_BASE_URL],
    credentials: true
  })
);
app.use(express.json());
app.use(morgan("dev"));
app.use("/uploads", express.static(path.resolve(process.cwd(), "uploads")));

app.use("/health", healthRouter);
app.use("/auth", authRouter);
app.use("/user", requireAuth, userRouter);
app.use("/", contentRouter);
app.use("/food", requireAuth, foodRouter);
app.use("/log", requireAuth, logsRouter);
app.use("/progress", requireAuth, progressRouter);
app.use("/reminders", requireAuth, remindersRouter);
app.use("/motivation", motivationRouter);
app.use("/payments", requireAuth, paymentsRouter);
app.use("/admin", adminRouter);

app.use((error: Error, _request: Request, response: Response, _next: NextFunction) => {
  console.error(error);
  response.status(500).json({
    message: error.message || "Internal server error."
  });
});
