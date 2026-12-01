import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { createApp } from "../src/app.js";
import { fixture } from "../../shared/test/fixtures.js";

const app = createApp();

test("malformed category and date types return field errors, not server errors", async () => {
  for (const category of [["planner"], { toString: null }]) {
    const result = await request(app)
      .post("/api/requirements")
      .send({
        ...fixture(),
        category,
        startDate: { toString: null },
        endDate: "2099-12-12",
        submissionId: randomUUID(),
      });
    assert.equal(result.status, 400);
    assert.ok(result.body.errors.category);
    assert.ok(result.body.errors.startDate);
  }
});

test("health reports an unavailable database honestly", async () => {
  const result = await request(app).get("/api/health");
  assert.equal(result.status, 503);
  assert.equal(result.body.database, "disconnected");
});

test("API returns field errors before attempting a database write", async () => {
  const result = await request(app)
    .post("/api/requirements")
    .send({ category: "crew" });
  assert.equal(result.status, 400);
  assert.ok(result.body.errors.eventName);
  assert.ok(result.body.errors["details.roles"]);
});

test("valid submissions cannot report success while MongoDB is down", async () => {
  const result = await request(app)
    .post("/api/requirements")
    .send({ ...fixture(), submissionId: randomUUID() });
  assert.equal(result.status, 503);
});

test("malformed JSON and oversized payloads have readable errors", async () => {
  const badJson = await request(app)
    .post("/api/requirements")
    .set("Content-Type", "application/json")
    .send('{"bad":');
  assert.equal(badJson.status, 400);
  const large = await request(app)
    .post("/api/requirements")
    .send({ notes: "a".repeat(25000) });
  assert.equal(large.status, 413);
});

test("CORS allows the configured frontend and does not allow an unknown origin", async () => {
  const allowed = await request(app)
    .get("/api/health")
    .set("Origin", "http://localhost:3000");
  assert.equal(
    allowed.headers["access-control-allow-origin"],
    "http://localhost:3000",
  );
  const unknown = await request(app)
    .get("/api/health")
    .set("Origin", "https://unknown.example");
  assert.equal(unknown.headers["access-control-allow-origin"], undefined);
});
