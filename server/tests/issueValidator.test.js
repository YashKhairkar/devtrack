import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { errorHandler } from "../src/middleware/errorHandler.js";
import { AppError } from "../src/utils/AppError.js";
import { escapeRegex } from "../src/utils/regex.js";
import {
  validateCreateIssue,
  validateListQuery,
  validateUpdateIssue,
} from "../src/validators/issueValidator.js";

function createMockRes() {
  return {
    statusCode: 200,
    payload: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.payload = body;
      return this;
    },
  };
}

describe("issueValidator", () => {
  it("applies defaults for minimal create payload", () => {
    const result = validateCreateIssue({ title: "  Add README  " });
    assert.deepEqual(result, {
      title: "Add README",
      description: "",
      category: "task",
      priority: "medium",
      status: "todo",
    });
  });

  it("accepts a full valid create payload", () => {
    const result = validateCreateIssue({
      title: "Fix mobile overflow",
      description: "Buttons clip below 400px.",
      category: "bug",
      priority: "critical",
      status: "in_progress",
    });

    assert.equal(result.category, "bug");
    assert.equal(result.priority, "critical");
    assert.equal(result.status, "in_progress");
  });

  it("rejects missing, short, and overly long titles", () => {
    assert.throws(() => validateCreateIssue({}), (err) => {
      return err instanceof AppError && err.code === "VALIDATION_ERROR";
    });
    assert.throws(() => validateCreateIssue({ title: "ab" }), (err) => {
      return err instanceof AppError && err.details[0].field === "title";
    });
    assert.throws(
      () => validateCreateIssue({ title: "x".repeat(121) }),
      (err) => err instanceof AppError && err.details[0].field === "title"
    );
  });

  it("rejects invalid enums and overly long descriptions", () => {
    assert.throws(
      () =>
        validateCreateIssue({
          title: "Valid title",
          description: "d".repeat(2001),
          category: "epic",
          priority: "urgent",
          status: "archived",
        }),
      (err) => {
        const fields = err.details.map((d) => d.field).sort();
        assert.deepEqual(fields, [
          "category",
          "description",
          "priority",
          "status",
        ]);
        return err instanceof AppError && err.statusCode === 400;
      }
    );
  });

  it("rejects unknown fields on create and update", () => {
    assert.throws(
      () => validateCreateIssue({ title: "Valid title", extra: "nope" }),
      (err) =>
        err instanceof AppError &&
        err.details.some((d) => d.field === "extra")
    );
    assert.throws(
      () => validateUpdateIssue({ status: "done", assignee: "alice" }),
      (err) =>
        err instanceof AppError &&
        err.details.some((d) => d.field === "assignee")
    );
  });

  it("rejects empty update body and allows partial updates", () => {
    assert.throws(
      () => validateUpdateIssue({}),
      (err) => err instanceof AppError && err.code === "VALIDATION_ERROR"
    );
    assert.deepEqual(validateUpdateIssue({ status: "in_review" }), {
      status: "in_review",
    });
  });

  it("validates list query parameters and defaults sort order", () => {
    assert.deepEqual(validateListQuery({}), {
      sortBy: "createdAt",
      order: "desc",
    });
    assert.deepEqual(
      validateListQuery({
        search: "  [bug]  ",
        status: "todo",
        category: "bug",
        priority: "high",
        sortBy: "priority",
        order: "asc",
      }),
      {
        search: "[bug]",
        status: "todo",
        category: "bug",
        priority: "high",
        sortBy: "priority",
        order: "asc",
      }
    );
    assert.deepEqual(validateListQuery({ status: "", search: "   " }), {
      sortBy: "createdAt",
      order: "desc",
    });
    assert.throws(
      () => validateListQuery({ priority: "blocker", sortBy: "invalid" }),
      (err) => err instanceof AppError && err.details.length === 2
    );
    assert.throws(
      () => validateListQuery({ status: ["todo", "done"] }),
      (err) => err instanceof AppError && err.details[0].field === "status"
    );
  });
});

describe("escapeRegex", () => {
  it("escapes regex metacharacters cleanly", () => {
    const escaped = escapeRegex("[bug] (v2.0)* + foo?^${}|\\");
    const regex = new RegExp(escaped, "i");
    assert.equal(regex.test("Fix [bug] (v2.0)* + foo?^${}|\\"), true);
    assert.equal(regex.test("Fix bug v20 foo"), false);
  });
});

describe("errorHandler", () => {
  it("normalizes Mongoose ValidationError", () => {
    const res = createMockRes();
    const err = {
      name: "ValidationError",
      errors: {
        title: { path: "title", message: "Title is required" },
      },
    };
    errorHandler(err, {}, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.equal(res.payload.error.code, "VALIDATION_ERROR");
    assert.deepEqual(res.payload.error.details, [
      { field: "title", message: "Title is required" },
    ]);
  });

  it("normalizes Mongoose ObjectId CastError", () => {
    const res = createMockRes();
    const err = {
      name: "CastError",
      kind: "ObjectId",
      path: "_id",
      message: "Cast to ObjectId failed",
    };
    errorHandler(err, {}, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.equal(res.payload.error.code, "INVALID_ID");
  });

  it("hides internal error message when NODE_ENV=production", (t) => {
    const log = t.mock.method(console, "error", () => {});
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    try {
      const res = createMockRes();
      errorHandler(new Error("sensitive db password"), {}, res, () => {});
      assert.equal(log.mock.callCount(), 1);
      assert.equal(res.statusCode, 500);
      assert.equal(res.payload.error.code, "INTERNAL_ERROR");
      assert.equal(res.payload.error.message, "Internal server error");
      assert.deepEqual(res.payload.error.details, []);
    } finally {
      if (previous === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = previous;
    }
  });
});
