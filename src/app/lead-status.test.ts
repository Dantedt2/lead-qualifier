import assert from "node:assert/strict";
import { test } from "node:test";
import type { Deal } from "../hubspot/leads.ts";
import { openProgramsElsewhere } from "./lead-status.ts";

const deal = (id: string, program: string | null, advanced = false): Deal => ({
  id,
  program,
  stage: "",
  step: advanced ? 2 : 1,
  steps: 5,
  nextStageId: advanced ? null : "next",
});

test("finds programs open in other deals, not in the current one", () => {
  const current = deal("1", "data_analytics");
  assert.deepEqual(openProgramsElsewhere([current], current), []);
  assert.deepEqual(openProgramsElsewhere([current, deal("2", "data_analytics", true)], current), ["data_analytics"]);
  assert.deepEqual(openProgramsElsewhere([current, deal("2", "digital_marketing"), deal("3", null)], current), ["digital_marketing"]);
});

test("two untouched deals for the same program do not block each other", () => {
  const current = deal("1", "data_analytics");
  assert.deepEqual(openProgramsElsewhere([current, deal("2", "data_analytics")], current), []);
});
