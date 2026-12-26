export const ISSUE_CATEGORIES = Object.freeze([
  { value: "bug", label: "Bug" },
  { value: "feature", label: "Feature Request" },
  { value: "task", label: "Task" },
]);

export const ISSUE_PRIORITIES = Object.freeze([
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
]);

export const ISSUE_STATUSES = Object.freeze([
  { value: "todo", label: "To Do" },
  { value: "in_progress", label: "In Progress" },
  { value: "in_review", label: "In Review" },
  { value: "done", label: "Done" },
]);

export const SORT_OPTIONS = Object.freeze([
  { value: "createdAt", label: "Created date" },
  { value: "updatedAt", label: "Updated date" },
  { value: "priority", label: "Priority severity" },
  { value: "title", label: "Title" },
  { value: "status", label: "Status" },
  { value: "category", label: "Category" },
]);

export const ISSUE_LIMITS = Object.freeze({
  titleMin: 3,
  titleMax: 120,
  descriptionMax: 2000,
  searchMax: 100,
});

export const DEFAULT_FILTERS = Object.freeze({
  search: "",
  status: "",
  category: "",
  priority: "",
  sortBy: "createdAt",
  order: "desc",
});

export const CATEGORY_LABELS = Object.freeze(
  Object.fromEntries(ISSUE_CATEGORIES.map((item) => [item.value, item.label]))
);

export const PRIORITY_LABELS = Object.freeze(
  Object.fromEntries(ISSUE_PRIORITIES.map((item) => [item.value, item.label]))
);

export const STATUS_LABELS = Object.freeze(
  Object.fromEntries(ISSUE_STATUSES.map((item) => [item.value, item.label]))
);

export const VIEWS = Object.freeze([
  {
    id: "dashboard",
    label: "Dashboard",
    description: "Live overview of issue workload, status, and priority risk.",
  },
  {
    id: "board",
    label: "Kanban Board",
    description: "Track and move issues across workflow stages.",
  },
  {
    id: "list",
    label: "Issue List",
    description: "Search, filter, sort, and manage all tracked issues.",
  },
]);
