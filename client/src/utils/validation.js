import {
  ISSUE_CATEGORIES,
  ISSUE_LIMITS,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
} from "../constants/issueConstants.js";

const VALID_CATEGORIES = new Set(ISSUE_CATEGORIES.map((item) => item.value));
const VALID_PRIORITIES = new Set(ISSUE_PRIORITIES.map((item) => item.value));
const VALID_STATUSES = new Set(ISSUE_STATUSES.map((item) => item.value));

export function validateIssueForm(values) {
  const errors = {};
  const title = (values.title ?? "").trim();
  const description = (values.description ?? "").trim();

  if (!title) {
    errors.title = "Title is required.";
  } else if (
    title.length < ISSUE_LIMITS.titleMin ||
    title.length > ISSUE_LIMITS.titleMax
  ) {
    errors.title = `Title must be between ${ISSUE_LIMITS.titleMin} and ${ISSUE_LIMITS.titleMax} characters.`;
  }

  if (description.length > ISSUE_LIMITS.descriptionMax) {
    errors.description = `Description must be at most ${ISSUE_LIMITS.descriptionMax} characters.`;
  }

  if (!VALID_CATEGORIES.has(values.category)) {
    errors.category = "Select a valid category.";
  }

  if (!VALID_PRIORITIES.has(values.priority)) {
    errors.priority = "Select a valid priority.";
  }

  if (!VALID_STATUSES.has(values.status)) {
    errors.status = "Select a valid status.";
  }

  return errors;
}

export function mapServerValidationErrors(details = []) {
  const fieldErrors = {};
  for (const item of details) {
    if (item?.field && item?.message && !fieldErrors[item.field]) {
      fieldErrors[item.field] = item.message;
    }
  }
  return fieldErrors;
}
