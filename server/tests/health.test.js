import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { createApp } from "../src/app.js";

describe("Scaffolding smoke checks", () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, resolve);
    });
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it("GET /api/health returns structured status payload", async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    const body = await res.json();

    // Without a MongoDB connection in scaffolding tests, 503 degraded is expected.
    assert.equal(res.status, 503);
    assert.equal(body.status, "degraded");
    assert.equal(body.database, "disconnected");
    assert.ok(typeof body.timestamp === "string");
  });

  it("GET /api/unknown returns centralized 404 JSON error", async () => {
    const res = await fetch(`${baseUrl}/api/unknown`);
    const body = await res.json();

    assert.equal(res.status, 404);
    assert.equal(body.error.code, "NOT_FOUND");
    assert.ok(Array.isArray(body.error.details));
  });
});
