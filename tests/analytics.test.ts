import { strict as assert } from "node:assert";
import { afterEach, beforeEach, test } from "node:test";
import {
  BEACON_BATCH,
  QUEUE_CAP,
  registerBeacon,
  registerCollector,
  track,
  type TrackedEvent,
} from "../src/lib/analytics";

// A minimal browser: track() and the collectors only touch window, document and navigator.
type Listener = () => void;
const g = globalThis as Record<string, unknown>;
let listeners: Map<string, Set<Listener>>;
let beacons: { url: string; body: string }[];
let navigatorStub: { doNotTrack?: string; sendBeacon?: (url: string, data: Blob) => boolean };
const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");

beforeEach(() => {
  listeners = new Map();
  beacons = [];
  g.window = {};
  g.document = {
    visibilityState: "visible",
    addEventListener: (type: string, fn: Listener) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    removeEventListener: (type: string, fn: Listener) => listeners.get(type)?.delete(fn),
  };
  navigatorStub = {
    sendBeacon: (url, data) => {
      void data.text().then((body) => beacons.push({ url, body }));
      return true;
    },
  };
  Object.defineProperty(globalThis, "navigator", { value: navigatorStub, configurable: true });
});

afterEach(() => {
  delete g.window;
  delete g.document;
  if (originalNavigator) Object.defineProperty(globalThis, "navigator", originalNavigator);
});

const queue = () => (g.window as { __skillCompendiumEvents?: TrackedEvent[] }).__skillCompendiumEvents;
const hide = () => {
  (g.document as { visibilityState: string }).visibilityState = "hidden";
  for (const fn of listeners.get("visibilitychange") ?? []) fn();
};
const settle = () => new Promise((resolve) => setImmediate(resolve));

test("track is a no-op during server rendering", () => {
  delete g.window;
  assert.doesNotThrow(() => track({ name: "category_view", slug: "x" }));
});

test("with no collector, events queue on window and the cap holds", () => {
  for (let i = 0; i < QUEUE_CAP + 20; i++) track({ name: "composer_export", count: i });
  const q = queue()!;
  assert.equal(q.length, QUEUE_CAP);
  assert.deepEqual(q[0], { name: "composer_export", count: 20, at: q[0].at });
  assert.equal(typeof q[0].at, "string");
});

test("a collector registered later receives the backlog, then new events", () => {
  track({ name: "category_view", slug: "a" });
  track({ name: "layer_view", layer: "L1" });
  const seen: TrackedEvent[] = [];
  const unregister = registerCollector((e) => seen.push(e));
  assert.deepEqual(
    seen.map((e) => e.name),
    ["category_view", "layer_view"],
  );
  assert.equal(queue()!.length, 0);
  track({ name: "composer_add", slug: "b" });
  assert.equal(seen.length, 3);
  assert.equal(queue()!.length, 0);
  unregister();
  track({ name: "composer_add", slug: "c" });
  assert.equal(seen.length, 3);
  assert.equal(queue()!.length, 1);
});

test("a throwing collector does not break track", () => {
  const unregister = registerCollector(() => {
    throw new Error("boom");
  });
  assert.doesNotThrow(() => track({ name: "category_view", slug: "a" }));
  unregister();
});

test("Do Not Track keeps events in the local queue", () => {
  navigatorStub.doNotTrack = "1";
  const seen: TrackedEvent[] = [];
  const unregister = registerCollector((e) => seen.push(e));
  track({ name: "category_view", slug: "a" });
  assert.equal(seen.length, 0);
  assert.equal(queue()!.length, 1);
  unregister();
});

test("a beacon flushes the buffered events when the tab is hidden", async () => {
  track({ name: "category_view", slug: "a" });
  const unregister = registerBeacon("/collect");
  track({ name: "skill_copy", slug: "b", format: "yaml" });
  assert.equal(beacons.length, 0);
  hide();
  await settle();
  assert.equal(beacons.length, 1);
  assert.equal(beacons[0].url, "/collect");
  assert.deepEqual(
    JSON.parse(beacons[0].body).map((e: TrackedEvent) => e.name),
    ["category_view", "skill_copy"],
  );
  hide();
  await settle();
  assert.equal(beacons.length, 1, "nothing buffered, nothing sent");
  unregister();
  assert.equal(listeners.get("visibilitychange")!.size, 0);
});

test("a beacon sends a full batch without waiting for the tab to hide", async () => {
  const unregister = registerBeacon("/collect");
  for (let i = 0; i < BEACON_BATCH; i++) track({ name: "composer_export", count: i });
  await settle();
  assert.equal(beacons.length, 1);
  assert.equal(JSON.parse(beacons[0].body).length, BEACON_BATCH);
  unregister();
});
