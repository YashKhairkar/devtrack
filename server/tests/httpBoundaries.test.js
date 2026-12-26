import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";

describe("HTTP boundary validation (no database required)", () => {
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

  it("rejects malformed JSON body with 400 INVALID_JSON", async () => {
    const res = await fetch(`${baseUrl}/api/issues`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json",
    });
    const body = await res.json();

    assert.equal(res.status, 400);
    assert.equal(body.error.code, "INVALID_JSON");
  });

  it("rejects invalid create payload with 400 VALIDATION_ERROR", async () => {
    const res = await fetch(`${baseUrl}/api/issues`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "a", category: "wrong", unknown: 1 }),
    });
    const body = await res.json();

    assert.equal(res.status, 400);
    assert.equal(body.error.code, "VALIDATION_ERROR");
    assert.ok(body.error.details.length >= 3);
  });

  it("rejects malformed ObjectIds on GET, PATCH, and DELETE", async () => {
    for (const [method, id] of [
      ["GET", "abc123"],
      ["PATCH", "123456789012"],
      ["DELETE", "not-an-id"],
    ]) {
      const res = await fetch(`${baseUrl}/api/issues/${id}`, {
        method,
        headers:
          method === "PATCH"
            ? { "Content-Type": "application/json" }
            : undefined,
        body: method === "PATCH" ? JSON.stringify({ status: "done" }) : undefined,
      });
      const body = await res.json();

      assert.equal(res.status, 400);
      assert.equal(body.error.code, "INVALID_ID");
    }
  });

  it("rejects empty PATCH body with 400 VALIDATION_ERROR", async () => {
    const res = await fetch(
      `${baseUrl}/api/issues/507f1f77bcf86cd799439011`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      }
    );
    const body = await res.json();

    assert.equal(res.status, 400);
    assert.equal(body.error.code, "VALIDATION_ERROR");
  });

  it("rejects invalid query enum on GET /api/issues", async () => {
    const res = await fetch(`${baseUrl}/api/issues?sortBy=dropTable&order=up`);
    const body = await res.json();

    assert.equal(res.status, 400);
    assert.equal(body.error.code, "VALIDATION_ERROR");
    assert.equal(body.error.details.length, 2);
  });

  it("sets CORS header for configured client origin", async () => {
    const res = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: env.clientOrigin },
    });
    assert.equal(
      res.headers.get("access-control-allow-origin"),
      env.clientOrigin
    );
  });

  it("returns 404 NOT_FOUND for unmatched route", async () => {
    const res = await fetch(`${baseUrl}/api/does-not-exist`);
    const body = await res.json();

    assert.equal(res.status, 404);
    assert.equal(body.error.code, "NOT_FOUND");
  });
});
