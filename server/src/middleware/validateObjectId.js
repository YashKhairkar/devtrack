import mongoose from "mongoose";
import { AppError } from "../utils/AppError.js";

const OBJECT_ID_HEX_PATTERN = /^[0-9a-fA-F]{24}$/;

export function validateObjectId(req, _res, next) {
  const { id } = req.params;

  if (
    typeof id !== "string" ||
    !OBJECT_ID_HEX_PATTERN.test(id) ||
    !mongoose.isValidObjectId(id)
  ) {
    return next(
      new AppError(400, "INVALID_ID", "Invalid issue ID format", [
        {
          field: "id",
          message: "ID must be a valid 24-character hexadecimal ObjectId",
        },
      ])
    );
  }

  return next();
}
