import mongoose from "mongoose";
import { CATEGORIES, EVENT_TYPES } from "@gopratle/shared";

const requirementSchema = new mongoose.Schema(
  {
    submissionId: { type: String, required: true, unique: true },
    payloadHash: { type: String, required: true, select: false },
    eventName: { type: String, required: true, maxlength: 120 },
    eventType: { type: String, required: true, enum: EVENT_TYPES },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    location: { type: String, required: true, maxlength: 120 },
    venue: { type: String, maxlength: 160 },
    budget: { type: Number, required: true, min: 1, max: 100000000 },
    contactName: { type: String, required: true, maxlength: 100 },
    email: { type: String, required: true, maxlength: 254 },
    notes: { type: String, maxlength: 2000 },
  },
  { timestamps: true, discriminatorKey: "category" },
);

requirementSchema.index({ category: 1, createdAt: -1 });
export const Requirement = mongoose.model("Requirement", requirementSchema);

// Discriminators use one collection with a category key and typed category details.
export const requirementModels = Object.fromEntries(
  Object.entries(CATEGORIES).map(([category, config]) => {
    const fields = Object.fromEntries(
      [...config.step2, ...config.step3].map((field) => {
        const definition = {
          type:
            field.type === "number"
              ? Number
              : field.type === "multiselect"
                ? [String]
                : String,
          required: true,
        };
        if (field.options) definition.enum = field.options;
        if (field.type === "number")
          Object.assign(definition, { min: field.min, max: field.max });
        return [field.name, definition];
      }),
    );
    return [
      category,
      Requirement.discriminator(
        category,
        new mongoose.Schema({
          details: {
            type: new mongoose.Schema(fields, { _id: false }),
            required: true,
          },
        }),
      ),
    ];
  }),
);
