export const ISSUE_CATEGORIES = Object.freeze(["bug", "feature", "task"]);

export const ISSUE_PRIORITIES = Object.freeze([
  "low",
  "medium",
  "high",
  "critical",
]);

export const ISSUE_STATUSES = Object.freeze([
  "todo",
  "in_progress",
  "in_review",
  "done",
]);

export const PRIORITY_RANK = Object.freeze({
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
});

export const SORT_FIELDS = Object.freeze([
  "createdAt",
  "updatedAt",
  "title",
  "priority",
  "status",
  "category",
]);

export const SORT_ORDERS = Object.freeze(["asc", "desc"]);

export const ALLOWED_ISSUE_FIELDS = Object.freeze([
  "title",
  "description",
  "category",
  "priority",
  "status",
]);

export const ISSUE_LIMITS = Object.freeze({
  titleMin: 3,
  titleMax: 120,
  descriptionMax: 2000,
  searchMax: 100,
});

export const ISSUE_DEFAULTS = Object.freeze({
  description: "",
  category: "task",
  priority: "medium",
  status: "todo",
  sortBy: "createdAt",
  order: "desc",
});
