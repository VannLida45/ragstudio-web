// Unit tests for the starter question sync plan. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { orderToSave, planStarterSync } from "../starter-sync.ts";

const saved = [
  { id: "a", text: "Opening hours?", position: 0 },
  { id: "b", text: "Fees?", position: 1 },
  { id: "c", text: "Location?", position: 2 },
];

describe("planStarterSync", () => {
  test("nothing changed: no calls and no reorder", () => {
    const plan = planStarterSync(saved, ["Opening hours?", "Fees?", "Location?"]);
    assert.deepEqual(plan.deletes, []);
    assert.deepEqual(plan.edits, []);
    assert.deepEqual(plan.adds, []);
    assert.equal(orderToSave(plan, []), null);
  });

  test("moved rows keep their ids and only reorder", () => {
    const plan = planStarterSync(saved, ["Location?", "Opening hours?", "Fees?"]);
    assert.deepEqual(plan.edits, []);
    assert.deepEqual(plan.adds, []);
    assert.deepEqual(orderToSave(plan, []), ["c", "a", "b"]);
  });

  test("an edited row reuses a saved question in place", () => {
    const plan = planStarterSync(saved, ["Opening hours?", "Tuition fees?", "Location?"]);
    assert.deepEqual(plan.edits, [{ id: "b", text: "Tuition fees?" }]);
    assert.deepEqual(plan.adds, []);
    assert.equal(orderToSave(plan, []), null);
  });

  test("removed rows are deleted, new rows added, then reordered", () => {
    const plan = planStarterSync(saved, ["New first?", "Location?"]);
    // "New first?" reuses the first free saved question (a) as an edit.
    assert.deepEqual(plan.edits, [{ id: "a", text: "New first?" }]);
    assert.deepEqual(plan.deletes, ["b"]);
    assert.deepEqual(plan.adds, []);
    assert.equal(orderToSave(plan, []), null);
  });

  test("an added row placed first needs a reorder", () => {
    const plan = planStarterSync(saved.slice(0, 1), ["Brand new?", "Opening hours?"]);
    assert.deepEqual(plan.adds, ["Brand new?"]);
    assert.deepEqual(orderToSave(plan, ["n1"]), ["n1", "a"]);
  });

  test("an added row at the end needs no reorder", () => {
    const plan = planStarterSync(saved.slice(0, 1), ["Opening hours?", "Brand new?"]);
    assert.deepEqual(orderToSave(plan, ["n1"]), null);
  });

  test("duplicate texts match one saved question each", () => {
    const plan = planStarterSync(
      [{ id: "a", text: "Hi", position: 0 }],
      ["Hi", "Hi"],
    );
    assert.deepEqual(plan.rows, ["a", null]);
    assert.deepEqual(plan.adds, ["Hi"]);
  });
});
