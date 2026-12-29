import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { saveTurn } from "./save.ts";

let calls: { method?: string; path: string; properties?: Record<string, string> }[] = [];
let failing: (path: string) => boolean = () => false;

beforeEach(() => {
  process.env.HUBSPOT_ACCESS_TOKEN = "test";
  calls = [];
  failing = () => false;
  mock.method(console, "error", () => {});
  mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname;
    calls.push({ method: init.method, path, properties: init.body ? JSON.parse(String(init.body)).properties : undefined });
    if (failing(path)) return Response.json({ category: "DOWN" }, { status: 503 });
    return init.method === "DELETE" ? new Response(null, { status: 204 }) : Response.json({});
  });
});
afterEach(() => mock.restoreAll());

const moved = { id: "9", changes: { dealstage: "next" } };

test("saves the verdict before moving the deal", async () => {
  assert.equal(await saveTurn("1", { qualification_status: "qualified" }, moved), true);
  assert.deepEqual(calls.map((call) => call.path.split("/").slice(-2).join("/")), ["contacts/1", "deals/9"]);
});

test("does not move the deal if the verdict was not saved, and sends both later", async () => {
  failing = (path) => path.includes("contacts");
  assert.equal(await saveTurn("2", { qualification_status: "qualified" }, moved), false);
  assert.equal(calls.length, 2, "one retry");
  assert.ok(calls.every((call) => call.path.includes("contacts")));

  calls = [];
  failing = () => false;
  assert.equal(await saveTurn("2", {}), true);
  assert.deepEqual(calls.map((call) => call.properties), [{ qualification_status: "qualified" }, { dealstage: "next" }]);
});

test("deletes a duplicate deal after the contact is saved, and tries again if it fails", async () => {
  failing = (path) => path.includes("deals");
  assert.equal(await saveTurn("4", { qualification_status: "in_progress" }, { id: "8", changes: null }), false);
  calls = [];
  failing = () => false;
  assert.equal(await saveTurn("4", {}), true);
  assert.deepEqual(calls.map(({ method, path }) => [method, path.split("/").slice(-2).join("/")]), [["DELETE", "deals/8"]]);
});

test("newer answers replace the ones that could not be saved", async () => {
  failing = () => true;
  await saveTurn("3", { class_availability: "morning", education_level: "bachiller" });
  failing = () => false;
  calls = [];
  await saveTurn("3", { class_availability: "evening" });
  assert.deepEqual(calls[0].properties, { class_availability: "evening", education_level: "bachiller" });
});
