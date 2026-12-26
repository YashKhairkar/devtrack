import {
  ALLOWED_ISSUE_FIELDS,
  ISSUE_CATEGORIES,
  ISSUE_DEFAULTS,
  ISSUE_LIMITS,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  SORT_FIELDS,
  SORT_ORDERS,
} from "../constants/issueConstants.js";
import { AppError } from "../utils/AppError.js";

const ALLOWED_FIELD_SET = new Set(ALLOWED_ISSUE_FIELDS);

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateEnum(value, allowedValues, fieldName, details) {
  if (typeof value !== "string" || !allowedValues.includes(value)) {
    details.push({
      field: fieldName,
      message: `${fieldName} must be one of: ${allowedValues.join(", ")}`,
    });
    return undefined;
  }
  return value;
}

function rejectUnknownFields(body, details) {
  for (const key of Object.keys(body)) {
    if (!ALLOWED_FIELD_SET.has(key)) {
      details.push({
        field: key,
        message: `Unknown field '${key}' is not allowed`,
      });
    }
  }
}

function validateTitle(value, details) {
  if (typeof value !== "string") {
    details.push({
      field: "title",
      message: "Title must be a string",
    });
    return undefined;
  }

  const trimmed = value.trim();
  if (
    trimmed.length < ISSUE_LIMITS.titleMin ||
    trimmed.length > ISSUE_LIMITS.titleMax
  ) {
    details.push({
      field: "title",
      message: `Title must be between ${ISSUE_LIMITS.titleMin} and ${ISSUE_LIMITS.titleMax} characters`,
    });
    return undefined;
  }

  return trimmed;
}

function validateDescription(value, details) {
  if (typeof value !== "string") {
    details.push({
      field: "description",
      message: "Description must be a string",
    });
    return undefined;
  }

  const trimmed = value.trim();
  if (trimmed.length > ISSUE_LIMITS.descriptionMax) {
    details.push({
      field: "description",
      message: `Description must be at most ${ISSUE_LIMITS.descriptionMax} characters`,
    });
    return undefined;
  }

  return trimmed;
}

export function validateCreateIssue(body) {
  if (!isPlainObject(body)) {
    throw new AppError(400, "VALIDATION_ERROR", "Request body must be a JSON object");
  }

  const details = [];
  rejectUnknownFields(body, details);

  const payload = {
    description: ISSUE_DEFAULTS.description,
    category: ISSUE_DEFAULTS.category,
    priority: ISSUE_DEFAULTS.priority,
    status: ISSUE_DEFAULTS.status,
  };

  if (body.title === undefined) {
    details.push({ field: "title", message: "Title is required" });
  } else {
    const title = validateTitle(body.title, details);
    if (title !== undefined) payload.title = title;
  }

  if (body.description !== undefined) {
    const description = validateDescription(body.description, details);
    if (description !== undefined) payload.description = description;
  }

  if (body.category !== undefined) {
    const category = validateEnum(
      body.category,
      ISSUE_CATEGORIES,
      "category",
      details
    );
    if (category !== undefined) payload.category = category;
  }

  if (body.priority !== undefined) {
    const priority = validateEnum(
      body.priority,
      ISSUE_PRIORITIES,
      "priority",
      details
    );
    if (priority !== undefined) payload.priority = priority;
  }

  if (body.status !== undefined) {
    const status = validateEnum(
      body.status,
      ISSUE_STATUSES,
      "status",
      details
    );
    if (status !== undefined) payload.status = status;
  }

  if (details.length > 0) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Request validation failed",
      details
    );
  }

  return payload;
}

export function validateUpdateIssue(body) {
  if (!isPlainObject(body)) {
    throw new AppError(400, "VALIDATION_ERROR", "Request body must be a JSON object");
  }

  const keys = Object.keys(body);
  if (keys.length === 0) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "At least one field must be provided for update",
      [{ field: "body", message: "Request body cannot be empty" }]
    );
  }

  const details = [];
  rejectUnknownFields(body, details);

  const updates = {};

  if (Object.hasOwn(body, "title")) {
    const title = validateTitle(body.title, details);
    if (title !== undefined) updates.title = title;
  }

  if (Object.hasOwn(body, "description")) {
    const description = validateDescription(body.description, details);
    if (description !== undefined) updates.description = description;
  }

  if (Object.hasOwn(body, "category")) {
    const category = validateEnum(
      body.category,
      ISSUE_CATEGORIES,
      "category",
      details
    );
    if (category !== undefined) updates.category = category;
  }

  if (Object.hasOwn(body, "priority")) {
    const priority = validateEnum(
      body.priority,
      ISSUE_PRIORITIES,
      "priority",
      details
    );
    if (priority !== undefined) updates.priority = priority;
  }

  if (Object.hasOwn(body, "status")) {
    const status = validateEnum(
      body.status,
      ISSUE_STATUSES,
      "status",
      details
    );
    if (status !== undefined) updates.status = status;
  }

  if (details.length > 0) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Request validation failed",
      details
    );
  }

  return updates;
}

export function validateListQuery(query = {}) {
  const details = [];
  const parsed = {
    sortBy: ISSUE_DEFAULTS.sortBy,
    order: ISSUE_DEFAULTS.order,
  };

  if (query.search !== undefined && query.search !== "") {
    if (typeof query.search !== "string") {
      details.push({
        field: "search",
        message: "search must be a single string",
      });
    } else {
      const trimmed = query.search.trim();
      if (trimmed.length > ISSUE_LIMITS.searchMax) {
        details.push({
          field: "search",
          message: `search must be at most ${ISSUE_LIMITS.searchMax} characters`,
        });
      } else if (trimmed.length > 0) {
        parsed.search = trimmed;
      }
    }
  }

  if (query.status !== undefined && query.status !== "") {
    const status = validateEnum(query.status, ISSUE_STATUSES, "status", details);
    if (status !== undefined) parsed.status = status;
  }

  if (query.category !== undefined && query.category !== "") {
    const category = validateEnum(
      query.category,
      ISSUE_CATEGORIES,
      "category",
      details
    );
    if (category !== undefined) parsed.category = category;
  }

  if (query.priority !== undefined && query.priority !== "") {
    const priority = validateEnum(
      query.priority,
      ISSUE_PRIORITIES,
      "priority",
      details
    );
    if (priority !== undefined) parsed.priority = priority;
  }

  if (query.sortBy !== undefined && query.sortBy !== "") {
    const sortBy = validateEnum(query.sortBy, SORT_FIELDS, "sortBy", details);
    if (sortBy !== undefined) parsed.sortBy = sortBy;
  }

  if (query.order !== undefined && query.order !== "") {
    const order = validateEnum(query.order, SORT_ORDERS, "order", details);
    if (order !== undefined) parsed.order = order;
  }

  if (details.length > 0) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Invalid query parameters",
      details
    );
  }

  return parsed;
}
