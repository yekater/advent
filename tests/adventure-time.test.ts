import { test } from "node:test";
import { strict as assert } from "node:assert";
import { isDayOpen } from "../lib/adventure-time.ts";

test("las ventanas se abren a medianoche de Madrid y siguen abiertas en enero", () => {
  assert.equal(isDayOpen(2, new Date("2026-12-01T22:59:59Z"), 2026), false);
  assert.equal(isDayOpen(2, new Date("2026-12-01T23:00:00Z"), 2026), true);
  assert.equal(isDayOpen(31, new Date("2026-12-30T23:00:00Z"), 2026), true);
  assert.equal(isDayOpen(2, new Date("2027-01-01T00:00:00Z"), 2026), true);
  assert.equal(isDayOpen(32, new Date("2027-01-01T00:00:00Z"), 2026), false);
});
