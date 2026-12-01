import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { createApp } from "../src/app.js";
import { Requirement } from "../src/models.js";
import { fixture } from "../../shared/test/fixtures.js";

// This starts a real temporary mongod process, not a mocked database.
let mongo;
const app = createApp();
before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Requirement.init();
});
after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

test("each category is saved in MongoDB with typed category details", async () => {
  for (const category of ["planner", "performer", "crew"]) {
    const result = await request(app)
      .post("/api/requirements")
      .send({ ...fixture(category), submissionId: randomUUID() });
    assert.equal(result.status, 201, JSON.stringify(result.body));
    assert.equal(result.body.requirement.category, category);
    const saved = await Requirement.findById(result.body.requirement.id).lean();
    assert.equal(saved.category, category);
    assert.equal(saved.budget, 50000);
    assert.deepEqual(saved.details, fixture(category).details);
    assert.equal(result.body.requirement.email, undefined);
  }
});

test("retry returns the same receipt and concurrent submissions create one document", async () => {
  const payload = { ...fixture(), submissionId: randomUUID() };
  const results = await Promise.all([
    request(app).post("/api/requirements").send(payload),
    request(app).post("/api/requirements").send(payload),
  ]);
  assert.deepEqual(results.map((result) => result.status).sort(), [200, 201]);
  assert.equal(results[0].body.requirement.id, results[1].body.requirement.id);
  assert.equal(
    await Requirement.countDocuments({ submissionId: payload.submissionId }),
    1,
  );
  const conflict = await request(app)
    .post("/api/requirements")
    .send({ ...payload, eventName: "Different event" });
  assert.equal(conflict.status, 409);
});

test("invalid category details never reach the collection", async () => {
  const count = await Requirement.countDocuments();
  const result = await request(app)
    .post("/api/requirements")
    .send({ ...fixture("crew"), details: {}, submissionId: randomUUID() });
  assert.equal(result.status, 400);
  assert.equal(await Requirement.countDocuments(), count);
});
