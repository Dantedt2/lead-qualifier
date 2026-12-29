import assert from "node:assert/strict";
import { test } from "node:test";
import { dropOpenPrograms, evaluate, parseAnswers, type Answers } from "./qualification.ts";

const good: Answers = {
  program: "data_analytics",
  education_level: "bachiller",
  availability: "evening",
  payment: "can_pay",
};

test("qualifies a lead who meets every rule", () => {
  assert.equal(evaluate(good).verdict, "qualified");
});

test("accepts studies above Bachiller", () => {
  for (const education_level of ["higher_vocational", "university_degree", "postgraduate"] as const)
    assert.equal(evaluate({ ...good, education_level }).verdict, "qualified");
});

test("each broken rule disqualifies, with its reason", () => {
  const cases: [Answers, RegExp][] = [
    [{ program: "not_offered" }, /program/],
    [{ education_level: "below_bachiller" }, /Bachiller/],
    [{ availability: "neither" }, /slot/],
    [{ payment: "needs_support" }, /economic support/],
  ];
  for (const [change, reason] of cases) {
    const result = evaluate({ ...good, city: "Madrid", ...change });
    assert.ok(result.verdict === "not_qualified");
    assert.equal(result.reasons.length, 1);
    assert.match(result.reasons[0], reason);
  }
});

test("stops at the first broken rule even if answers are missing, and lists all known ones", () => {
  const result = evaluate({ payment: "needs_support", availability: "neither" });
  assert.ok(result.verdict === "not_qualified");
  assert.equal(result.reasons.length, 2);
});

test("instalments the program does not allow only disqualify after the lead refuses to switch", () => {
  const blocked: Answers = { ...good, program: "education_management", city: "Madrid", payment: "installments_only" };
  assert.deepEqual(evaluate(blocked), { verdict: null, missing: ["switch_program"] });
  const refused = evaluate(blocked, true);
  assert.ok(refused.verdict === "not_qualified");
  assert.match(refused.reasons[0], /instalments/);
  assert.equal(evaluate({ ...blocked, program: "digital_marketing" }, true).verdict, "qualified");
});

test("instalments are fine when the program allows them", () => {
  assert.equal(evaluate({ ...good, payment: "installments_only" }).verdict, "qualified");
});

test("instalments alone do not disqualify before the program is known", () => {
  assert.equal(evaluate({ payment: "installments_only" }).verdict, null);
});

test("a missing answer is not a no: there is no verdict yet", () => {
  assert.deepEqual(evaluate({}), { verdict: null, missing: ["program", "education_level", "availability", "payment"] });
});

test("asks for the city only for in-person programs", () => {
  assert.deepEqual(evaluate({ ...good, program: "education_management" }), { verdict: null, missing: ["city"] });
  assert.equal(evaluate({ ...good, program: "education_management", city: "Not shared" }).verdict, "qualified");
});

test("a program already open in another deal cannot qualify again", () => {
  const result = evaluate(dropOpenPrograms(good, ["data_analytics"]));
  assert.deepEqual(result, { verdict: null, missing: ["program"] });
  assert.equal(evaluate(dropOpenPrograms(good, ["digital_marketing"])).verdict, "qualified");
});

test("not wanting another program does not disqualify a lead with an open process", () => {
  assert.equal(evaluate(dropOpenPrograms({ program: "not_offered" }, ["data_analytics"])).verdict, null);
  assert.equal(evaluate(dropOpenPrograms({ program: "not_offered" }, [])).verdict, "not_qualified");
});

test("drops nulls, unknown values and unknown fields sent by the model", () => {
  const input = { program: "law", education_level: null, availability: "morning", city: "  Madrid ", verdict: "qualified" };
  assert.deepEqual(parseAnswers(input), { availability: "morning", city: "Madrid" });
  assert.deepEqual(parseAnswers("qualified"), {});
});
