import test from "node:test";
import assert from "node:assert/strict";
import { validateRequirement, normalizeRequirement } from "../requirements.js";

export function fixture(category = "planner") {
  const details = {
    planner: { services: ["Full event planning"], guestCount: 200, planningStage: "Starting from scratch", support: "End-to-end planning & execution" },
    performer: { actType: "Live band", style: "Jazz", performerCount: 4, duration: 90, equipment: "Provided at the venue" },
    crew: { roles: ["Stage & production"], headcount: 8, experience: "Some event experience", shiftHours: 8, callTime: "09:00", meals: "Provided" },
  };
  return { eventName: "Winter gathering", eventType: "Corporate event", startDate: "2099-12-12", endDate: "", location: "Hyderabad", venue: "", category, details: details[category], budget: "50000", contactName: "Test User", email: "test@example.com", notes: "" };
}

test("all categories accept a complete brief and normalize only their own fields", () => {
  for (const category of ["planner", "performer", "crew"]) {
    const data = fixture(category);
    assert.deepEqual(validateRequirement(data), {});
    data.details.unknown = "discard me";
    const result = normalizeRequirement(data);
    assert.equal(result.details.unknown, undefined);
    assert.equal(result.endDate, result.startDate);
    assert.equal(result.budget, 50000);
  }
});

test("invalid dates, date order and dates in the past are rejected", () => {
  const data = fixture();
  data.startDate = "2099-02-30";
  assert.ok(validateRequirement(data).startDate);
  data.startDate = "2000-01-01";
  assert.ok(validateRequirement(data).startDate);
  data.startDate = "2099-12-12";
  data.endDate = "2099-12-11";
  assert.ok(validateRequirement(data).endDate);
});

test("step validation permits a partially completed form", () => {
  const data = fixture();
  data.email = "";
  data.details = {};
  assert.deepEqual(validateRequirement(data, 1), {});
  assert.ok(validateRequirement(data, 2)["details.services"]);
  assert.ok(validateRequirement(data, 3).email);
});

test("invalid category, selections, counts and contact data are rejected", () => {
  const data = fixture("crew");
  data.details.headcount = 1.5;
  data.details.roles = ["Unknown"];
  data.details.callTime = "25:90";
  data.budget = true;
  data.email = "invalid";
  const errors = validateRequirement(data);
  for (const key of ["details.headcount", "details.roles", "details.callTime", "budget", "email"]) assert.ok(errors[key]);
  data.category = "__proto__";
  assert.ok(validateRequirement(data).category);
});

test("numeric coercion, duplicate selections and missing category details fail safely", () => {
  const data = fixture();
  data.details.guestCount = true;
  data.details.services = ["Full event planning", "Full event planning"];
  assert.ok(validateRequirement(data)["details.guestCount"]);
  assert.ok(validateRequirement(data)["details.services"]);
  data.details = null;
  assert.ok(validateRequirement(data)["details.services"]);
});
