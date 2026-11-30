import express from "express";
import * as helmetModule from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.routes.js";
import formRoutes from "./routes/form.routes.js";
import publicFormRoutes from "./routes/public-form.routes.js";
import { csrfMiddleware } from "./middleware/csrf.middleware.js";
import {
  errorHandler,
  notFoundHandler,
} from "./middleware/error.middleware.js";
import connectDB from "./config/db.js";
import validateEnv from "./config/env.js";
import type { RequestHandler } from "express";

validateEnv();

const app = express();

app.set("trust proxy", 1);

const helmetMiddleware =
  helmetModule.default as unknown as () => RequestHandler;

app.use(helmetMiddleware());

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  }),
);

app.use(express.json());
app.use(cookieParser());

app.use("/api", async (_req, _res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    next(error);
  }
});

app.use("/api", (req, res, next) => {
  const mutatingMethods = ["POST", "PATCH", "PUT", "DELETE"];

  if (mutatingMethods.includes(req.method)) {
    csrfMiddleware(req, res, next);
    return;
  }

  next();
});

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "FormPulse AI API is running",
  });
});

app.use("/api/auth", authRoutes);

app.use("/api/forms", formRoutes);

app.use("/api/public/forms", publicFormRoutes);

app.use(notFoundHandler);

app.use(errorHandler);

export default app;
