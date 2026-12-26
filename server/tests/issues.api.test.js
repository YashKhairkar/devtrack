import assert from "node:assert/strict";
import { after, afterEach, before, beforeEach, describe, it } from "node:test";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import mongoose from "mongoose";
import request from "supertest";
import { createApp } from "../src/app.js";

const api = request(createApp());
const path = "/api/issues";
const bug = {
  title: "Alpha",
  description: "Fix [Bug]*",
  category: "bug",
  priority: "critical",
  status: "todo",
};

async function create(data) {
  const { body } = await api.post(path).send(data).expect(201);
  return body.data;
}

async function list(query = {}) {
  const { body } = await api.get(path).query(query).expect(200);
  assert.equal(body.meta.total, body.data.length);
  return body.data;
}

async function stats() {
  const { body } = await api.get(path + "/stats").expect(200);
  return body.data;
}

async function expectError(req, status, code, field) {
  const { body } = await req.expect(status).expect("Content-Type", /json/);
  assert.equal(body.error.code, code);
  assert.ok(body.error.message);
  assert.ok(Array.isArray(body.error.details));
  if (field) assert.ok(body.error.details.some((item) => item.field === field));
}

describe("Issue API with isolated MongoDB", () => {
  let mongo;

  before(async () => {
    mongo = await MongoMemoryServer.create({ binary: { version: "8.0.12" } });
  });

  // Only use the disposable server's URI. Each case gets a fresh database.
  beforeEach(async () => {
    const name = "test_" + new mongoose.Types.ObjectId();
    await mongoose.connect(mongo.getUri(name));
  });
  afterEach(async () => { await mongoose.disconnect(); });
  after(async () => { await mongo?.stop(); });

  it("reports healthy storage and an empty list", async () => {
    const { body } = await api.get("/api/health").expect(200);
    assert.equal(body.status, "ok");
    assert.equal(body.database, "connected");
    assert.ok(Date.parse(body.timestamp));
    assert.deepEqual(await list(), []);
  });

  it("creates a minimal issue with defaults and reads it by ID", async () => {
    const issue = await create({ title: "  Test issue  " });
    assert.match(issue.id, /^[a-f0-9]{24}$/);
    assert.ok(Date.parse(issue.createdAt) && Date.parse(issue.updatedAt));
    assert.deepEqual(issue, {
      id: issue.id, createdAt: issue.createdAt, updatedAt: issue.updatedAt,
      title: "Test issue", description: "", category: "task",
      priority: "medium", status: "todo",
    });
    await api.get(path + "/" + issue.id).expect(200, { data: issue });
  });

  it("persists full creation and multi-field edits", async () => {
    const issue = await create(bug);
    assert.deepEqual(issue, { ...issue, ...bug });
    const url = path + "/" + issue.id;
    const edit = {
      title: "Edited", description: "Persisted", category: "task",
      priority: "medium", status: "in_review",
    };
    const { body } = await api.patch(url).send(edit).expect(200);
    assert.deepEqual(body.data, { ...issue, ...edit, updatedAt: body.data.updatedAt });
    assert.ok(body.data.updatedAt >= issue.updatedAt);
    await api.get(url).expect(200, body);
  });

  it("moves through all statuses without changing other fields", async () => {
    const issue = await create(bug);
    const url = path + "/" + issue.id;
    for (const status of ["in_progress", "in_review", "done", "todo"]) {
      const { body } = await api.patch(url).send({ status }).expect(200);
      assert.deepEqual(body.data, { ...issue, status, updatedAt: body.data.updatedAt });
      await api.get(url).expect(200, body);
    }
  });

  it("deletes only the selected issue and returns 404 on repeat", async () => {
    const keep = await create({ title: "Keep me" });
    const { id } = await create(bug);
    const url = path + "/" + id;
    const { body } = await api.delete(url).expect(200);
    assert.equal(body.data.id, id);
    assert.ok(body.message);
    await expectError(api.get(url), 404, "NOT_FOUND");
    await expectError(api.delete(url), 404, "NOT_FOUND");
    assert.deepEqual(await list(), [keep]);
  });

  it("rejects missing, blank and out-of-range titles without writing", async () => {
    for (const data of [{}, { title: " " }, { title: "ab" }, { title: "x".repeat(121) }]) {
      await expectError(api.post(path).send(data), 400, "VALIDATION_ERROR", "title");
    }
    assert.deepEqual(await list(), []);
  });

  for (const [field, value] of Object.entries({
    category: "epic", priority: "urgent", status: "closed",
    description: "x".repeat(2001), extra: true,
  })) {
    it(`rejects invalid ${field} on create and edit without partial writes`, async () => {
      const issue = await create(bug);
      const invalid = { title: "Invalid edit", [field]: value };
      await expectError(api.post(path).send(invalid), 400, "VALIDATION_ERROR", field);
      await expectError(api.patch(path + "/" + issue.id).send(invalid), 400, "VALIDATION_ERROR", field);
      assert.deepEqual(await list(), [issue]);
    });
  }

  for (const method of ["get", "patch", "delete"]) {
    it(`${method.toUpperCase()} distinguishes malformed IDs from absent records`, async () => {
      for (const [id, status, code] of [
        ["g".repeat(24), 400, "INVALID_ID"],
        ["123456789012", 400, "INVALID_ID"],
        [new mongoose.Types.ObjectId().toString(), 404, "NOT_FOUND"],
      ]) {
        const req = api[method](path + "/" + id);
        if (method === "patch") req.send({ status: "done" });
        await expectError(req, status, code);
      }
    });
  }

  it("rejects invalid filter and sort parameters", async () => {
    for (const field of ["status", "priority", "category", "sortBy", "order"]) {
      await expectError(api.get(path).query({ [field]: "invalid" }), 400, "VALIDATION_ERROR", field);
    }
  });

  it("searches titles and descriptions literally, ignoring case", async () => {
    const issue = await create(bug);
    await create({ title: "Different", description: "Fix Bug" });
    assert.deepEqual(await list({ search: "ALPHA" }), [issue]);
    assert.deepEqual(await list({ search: "[bug]*" }), [issue]);
  });

  it("combines search and filters using intersection", async () => {
    const issue = await create(bug);
    const filters = { status: "todo", priority: "critical", category: "bug" };
    for (const [key, value] of Object.entries({ status: "done", priority: "low", category: "task" })) {
      const other = await create({ ...bug, [key]: value });
      assert.deepEqual(await list({ [key]: value }), [other]);
    }
    await create({ ...bug, title: "Different" });
    assert.deepEqual(await list({ ...filters, search: "alpha" }), [issue]);
    assert.deepEqual(await list({ ...filters, search: "missing" }), []);
  });

  it("orders by newest first, title and priority severity in both directions", async () => {
    for (const [title, priority] of [
      ["Delta", "medium"], ["Bravo", "low"], ["Charlie", "high"], ["Alpha", "critical"],
    ]) {
      await create({ title, priority });
    }
    const dates = (await list()).map((issue) => issue.createdAt);
    assert.deepEqual(dates, [...dates].sort().reverse());
    const titles = await list({ sortBy: "title", order: "asc" });
    assert.deepEqual(titles.map((i) => i.title), ["Alpha", "Bravo", "Charlie", "Delta"]);
    const levels = ["low", "medium", "high", "critical"];
    for (const order of ["asc", "desc"]) {
      const sorted = await list({ sortBy: "priority", order });
      assert.deepEqual(sorted.map((i) => i.priority), order === "asc" ? levels : [...levels].reverse());
    }
  });

  it("returns zeroed dashboard totals and every breakdown for an empty database", async () => {
    assert.deepEqual(await stats(), {
      total: 0, completionRate: 0, openCritical: 0,
      byStatus: { todo: 0, in_progress: 0, in_review: 0, done: 0 },
      byCategory: { bug: 0, task: 0, feature: 0 },
      byPriority: { low: 0, medium: 0, high: 0, critical: 0 },
    });
  });

  it("recalculates critical counts, breakdowns and rounded completion after mutations", async () => {
    const { id } = await create(bug);
    await create({ title: "Bravo", priority: "low", status: "in_progress" });
    await create({ title: "Charlie", priority: "high", status: "in_review", category: "feature" });
    assert.equal((await stats()).openCritical, 1);
    await api.patch(path + "/" + id).send({ status: "done" }).expect(200);
    assert.deepEqual(await stats(), {
      total: 3, completionRate: 33, openCritical: 0,
      byStatus: { todo: 0, in_progress: 1, in_review: 1, done: 1 },
      byCategory: { bug: 1, task: 1, feature: 1 },
      byPriority: { low: 1, medium: 0, high: 1, critical: 1 },
    });
    await api.delete(path + "/" + id).expect(200);
    const remaining = await stats();
    assert.equal(remaining.total, 2);
    assert.equal(remaining.completionRate, 0);
    assert.equal(remaining.byCategory.bug, 0);
  });
});
