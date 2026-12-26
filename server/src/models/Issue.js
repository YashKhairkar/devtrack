import mongoose from "mongoose";
import {
  ISSUE_CATEGORIES,
  ISSUE_DEFAULTS,
  ISSUE_LIMITS,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
} from "../constants/issueConstants.js";

const issueSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [
        ISSUE_LIMITS.titleMin,
        `Title must be at least ${ISSUE_LIMITS.titleMin} characters`,
      ],
      maxlength: [
        ISSUE_LIMITS.titleMax,
        `Title must be at most ${ISSUE_LIMITS.titleMax} characters`,
      ],
    },
    description: {
      type: String,
      default: ISSUE_DEFAULTS.description,
      trim: true,
      maxlength: [
        ISSUE_LIMITS.descriptionMax,
        `Description must be at most ${ISSUE_LIMITS.descriptionMax} characters`,
      ],
    },
    category: {
      type: String,
      required: true,
      enum: {
        values: ISSUE_CATEGORIES,
        message: `Category must be one of: ${ISSUE_CATEGORIES.join(", ")}`,
      },
      default: ISSUE_DEFAULTS.category,
    },
    priority: {
      type: String,
      required: true,
      enum: {
        values: ISSUE_PRIORITIES,
        message: `Priority must be one of: ${ISSUE_PRIORITIES.join(", ")}`,
      },
      default: ISSUE_DEFAULTS.priority,
    },
    status: {
      type: String,
      required: true,
      enum: {
        values: ISSUE_STATUSES,
        message: `Status must be one of: ${ISSUE_STATUSES.join(", ")}`,
      },
      default: ISSUE_DEFAULTS.status,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: false,
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        return ret;
      },
    },
  }
);

issueSchema.index({ status: 1, priority: 1 });
issueSchema.index({ category: 1 });
issueSchema.index({ createdAt: -1 });

export const Issue =
  mongoose.models.Issue || mongoose.model("Issue", issueSchema);
