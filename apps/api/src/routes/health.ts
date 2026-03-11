import { Router } from "express";

export const healthRouter = Router();

healthRouter.get("/", (_request, response) => {
  response.json({
    service: "fit-nova-api",
    status: "ok",
    timestamp: new Date().toISOString()
  });
});
