import { createHash } from "node:crypto";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import mongoose from "mongoose";
import { normalizeRequirement, validateRequirement } from "@gopratle/shared";
import { requirementModels, Requirement } from "./models.js";

export function createApp({
  origins = ["http://localhost:3000"],
  trustProxy = false,
} = {}) {
  const app = express();
  app.disable("x-powered-by");
  if (trustProxy) app.set("trust proxy", 1); // Render terminates HTTPS at one proxy.
  app.use(helmet());
  app.use(cors({ origin: origins }));
  app.use(express.json({ limit: "20kb" }));

  app.get("/api/health", (_req, res) => {
    const ready = mongoose.connection.readyState === 1;
    res
      .status(ready ? 200 : 503)
      .json({
        status: ready ? "ok" : "unavailable",
        database: ready ? "connected" : "disconnected",
      });
  });

  app.use(
    "/api/requirements",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 30,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: {
        message: "Too many submissions. Please try again in 15 minutes.",
      },
    }),
  );

  app.post("/api/requirements", async (req, res) => {
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body))
      return res
        .status(400)
        .json({ message: "Send a JSON requirement object." });
    const errors = validateRequirement(body);
    if (
      typeof body.submissionId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        body.submissionId,
      )
    )
      errors.submissionId = "A valid submission ID is required.";
    if (Object.keys(errors).length)
      return res
        .status(400)
        .json({ message: "Please check the highlighted fields.", errors });
    if (mongoose.connection.readyState !== 1)
      return res
        .status(503)
        .json({
          message:
            "The database is unavailable. Your brief has not been submitted. Please retry shortly.",
        });

    const payload = normalizeRequirement(body);
    const payloadHash = createHash("sha256")
      .update(JSON.stringify(payload))
      .digest("hex");
    let document;
    let created = true;
    try {
      document = await requirementModels[payload.category].create({
        ...payload,
        submissionId: body.submissionId,
        payloadHash,
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
      // Safe retries return the same receipt instead of inserting a duplicate.
      document = await Requirement.findOne({
        submissionId: body.submissionId,
      }).select("+payloadHash");
      if (!document || document.payloadHash !== payloadHash)
        return res
          .status(409)
          .json({
            message:
              "This submission ID was already used for a different brief. Start a new requirement.",
          });
      created = false;
    }
    res
      .status(created ? 201 : 200)
      .json({
        message: "Requirement saved successfully.",
        requirement: {
          id: document.id,
          category: document.category,
          eventName: document.eventName,
          createdAt: document.createdAt,
        },
      });
  });

  app.use((_req, res) => res.status(404).json({ message: "Route not found." }));
  app.use((error, _req, res, _next) => {
    if (error.type === "entity.too.large")
      return res
        .status(413)
        .json({
          message: "The brief is too large. Please shorten your notes.",
        });
    if (error.type === "entity.parse.failed")
      return res.status(400).json({ message: "Invalid JSON body." });
    if (error.name === "ValidationError")
      return res
        .status(400)
        .json({ message: "The requirement contains invalid values." });
    console.error("Requirement request failed:", error.name); // Avoid logging contact details or credentials.
    res
      .status(500)
      .json({ message: "We could not save your brief. Please try again." });
  });
  return app;
}
