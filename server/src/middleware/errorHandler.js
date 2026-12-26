export function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: `Route not found: ${req.method} ${req.originalUrl}`,
      details: [],
    },
  });
}

function formatMongooseValidationError(err) {
  const details = Object.values(err.errors || {}).map((error) => ({
    field: error.path,
    message: error.message,
  }));

  return {
    statusCode: 400,
    code: "VALIDATION_ERROR",
    message: "Database validation failed",
    details,
  };
}

function normalizeError(err) {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return {
      statusCode: 400,
      code: "INVALID_JSON",
      message: "Malformed JSON request body",
      details: [],
    };
  }

  if (err?.name === "ValidationError" && err.errors) {
    return formatMongooseValidationError(err);
  }

  if (err?.name === "CastError") {
    const isObjectId = err.kind === "ObjectId";
    return {
      statusCode: 400,
      code: isObjectId ? "INVALID_ID" : "VALIDATION_ERROR",
      message: isObjectId
        ? "Invalid issue ID format"
        : `Invalid value for field '${err.path}'`,
      details: [
        {
          field: err.path || "id",
          message: err.message,
        },
      ],
    };
  }

  if (err?.code === 11000) {
    const fields = Object.keys(err.keyPattern || {});
    return {
      statusCode: 409,
      code: "CONFLICT",
      message: "Resource conflict: duplicate key value",
      details: fields.map((field) => ({
        field,
        message: `${field} must be unique`,
      })),
    };
  }

  const statusCode = err?.statusCode || 500;
  const code = err?.code || (statusCode === 500 ? "INTERNAL_ERROR" : "ERROR");
  const isProduction = process.env.NODE_ENV === "production";
  const message =
    statusCode === 500 && isProduction
      ? "Internal server error"
      : err?.message || "Internal server error";
  const details =
    statusCode === 500 && isProduction
      ? []
      : Array.isArray(err?.details)
        ? err.details
        : [];

  return { statusCode, code, message, details };
}

export function errorHandler(err, _req, res, _next) {
  const normalized = normalizeError(err);

  if (normalized.statusCode >= 500 && process.env.NODE_ENV !== "test") {
    console.error("[API Error]", err);
  }

  res.status(normalized.statusCode).json({
    error: {
      code: normalized.code,
      message: normalized.message,
      details: normalized.details,
    },
  });
}
