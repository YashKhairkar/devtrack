import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { env } from "../config/env.js";
import { Issue } from "../models/Issue.js";

const SAMPLE_ISSUES = [
  {
    title: "Fix login button overflow on narrow viewports",
    description:
      "On screens narrower than 400px, the submit button extends past the card padding.",
    category: "bug",
    priority: "high",
    status: "in_progress",
  },
  {
    title: "Prevent crash when search query contains regex brackets",
    description:
      "Searching for literals like '[bug]' or '(v2.0)*' must escape regex metacharacters before querying MongoDB.",
    category: "bug",
    priority: "critical",
    status: "in_review",
  },
  {
    title: "Handle empty PATCH payload with clear 400 error",
    description:
      "Ensure submitting an empty JSON object returns VALIDATION_ERROR instead of a silent no-op.",
    category: "bug",
    priority: "medium",
    status: "done",
  },
  {
    title: "Fix stale KPI totals after deleting an issue",
    description:
      "Dashboard completion percentage stayed cached until manual page refresh.",
    category: "bug",
    priority: "critical",
    status: "todo",
  },
  {
    title: "Resolve inconsistent date formatting in Safari",
    description:
      "Normalize ISO timestamps with Intl.DateTimeFormat across list and detail views.",
    category: "bug",
    priority: "low",
    status: "done",
  },
  {
    title: "Add keyboard-accessible status selector on Kanban cards",
    description:
      "Provide a native select dropdown on every card so touch and keyboard users can move issues without dragging.",
    category: "feature",
    priority: "high",
    status: "todo",
  },
  {
    title: "Display open critical count on dashboard overview",
    description:
      "Highlight unresolved issues marked critical (excluding done) as a dedicated KPI card.",
    category: "feature",
    priority: "medium",
    status: "in_progress",
  },
  {
    title: "Add Clear Filters button to issue filter bar",
    description:
      "Reset search, category, priority, and status filters back to defaults in one click.",
    category: "feature",
    priority: "low",
    status: "in_review",
  },
  {
    title: "Support Escape key dismissal for modals",
    description:
      "Closing Create, Edit, Detail, and Confirm modals via Escape improves keyboard usability.",
    category: "feature",
    priority: "medium",
    status: "todo",
  },
  {
    title: "Add MongoDB indexes for status, priority, and createdAt",
    description:
      "Ensure default sort and common filter combinations use indexes instead of full collection scans.",
    category: "task",
    priority: "medium",
    status: "done",
  },
  {
    title: "Document REST API endpoints and error envelope in README",
    description:
      "Provide sample requests, responses, and environment setup instructions for reviewers.",
    category: "task",
    priority: "low",
    status: "todo",
  },
  {
    title: "Write automated integration tests for priority sorting",
    description:
      "Confirm priority sorts by severity (critical > high > medium > low) rather than alphabetically.",
    category: "task",
    priority: "high",
    status: "in_progress",
  },
];

async function seed() {
  if (env.nodeEnv === "production") {
    console.error("Refusing to run seed script when NODE_ENV=production.");
    process.exit(1);
  }

  const shouldReset = process.argv.includes("--reset");

  try {
    await connectDatabase(env.mongodbUri);

    const existingCount = await Issue.countDocuments();
    if (existingCount > 0 && !shouldReset) {
      console.log(
        `Seed skipped: database already contains ${existingCount} issue(s). Re-run with --reset to replace sample data.`
      );
      return;
    }

    if (shouldReset && existingCount > 0) {
      await Issue.deleteMany({});
      console.log(`Cleared ${existingCount} existing issue(s).`);
    }

    const inserted = await Issue.insertMany(SAMPLE_ISSUES);
    console.log(`Inserted ${inserted.length} sample issues into DevTrack.`);
  } catch (error) {
    console.error("Seed script failed:", error.message);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

seed();
