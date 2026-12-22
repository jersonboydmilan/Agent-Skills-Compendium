"use client";

/**
 * Analytics event surface. Events are emitted to a queue on `window` so any
 * downstream collector can drain them without this codebase depending on a
 * specific vendor. Named events are the contract; the transport is not.
 *
 * With nothing wired up, events stay in that queue (capped at 500) and never
 * leave the tab. A deployment opts in by registering a collector:
 *
 *   registerCollector((event) => myAnalytics.send(event));  // any transport
 *   registerBeacon("/collect");                             // or a plain POST endpoint
 *
 * A collector receives the queued backlog first, then each event as it is
 * tracked. Collectors are not registered when the browser sends Do Not Track,
 * so events stay local. Payloads carry slugs, facet names and counts only.
 */
export type AnalyticsEvent =
  | { name: "skill_view"; slug: string; category: string; layer: string }
  | { name: "skill_search"; query: string; results: number }
  | { name: "skill_filter"; facet: string; value: string }
  | { name: "skill_copy"; slug: string; format: "yaml" | "json" }
  | { name: "skill_download"; slug: string; format: "yaml" | "json" }
  | { name: "category_view"; slug: string }
  | { name: "layer_view"; layer: string }
  | { name: "composer_add"; slug: string }
  | { name: "composer_export"; count: number };

export type TrackedEvent = AnalyticsEvent & { at: string };
export type Collector = (event: TrackedEvent) => void;

declare global {
  interface Window {
    __skillCompendiumEvents?: TrackedEvent[];
  }
}

/** The most events kept in the queue, or buffered by a beacon, at once. */
export const QUEUE_CAP = 500;
/** A beacon sends as soon as this many events are buffered, without waiting for the tab to hide. */
export const BEACON_BATCH = 50;

const collectors = new Set<Collector>();
const noop = () => {};

function deliver(collector: Collector, event: TrackedEvent): void {
  try {
    collector(event);
  } catch {
    // A broken collector must not break the page that tracked the event.
  }
}

/** True when the browser asks not to be tracked. */
export function doNotTrack(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { msDoNotTrack?: string };
  const win = (typeof window === "undefined" ? {} : window) as { doNotTrack?: string };
  return [nav.doNotTrack, nav.msDoNotTrack, win.doNotTrack].some((v) => v === "1" || v === "yes");
}

export function track(event: AnalyticsEvent): void {
  if (typeof window === "undefined") return;
  const tracked: TrackedEvent = { ...event, at: new Date().toISOString() };
  if (collectors.size > 0) {
    for (const collector of collectors) deliver(collector, tracked);
    return;
  }
  const queue = (window.__skillCompendiumEvents ??= []);
  queue.push(tracked);
  if (queue.length > QUEUE_CAP) queue.splice(0, queue.length - QUEUE_CAP);
}

/**
 * Sends every tracked event to `collector`: first the queued backlog (which is
 * drained), then each new event. Returns a function that unregisters it; once
 * no collector is left, events queue again. Does nothing on the server or when
 * the browser sends Do Not Track.
 */
export function registerCollector(collector: Collector): () => void {
  if (typeof window === "undefined" || doNotTrack()) return noop;
  collectors.add(collector);
  const backlog = window.__skillCompendiumEvents ?? [];
  window.__skillCompendiumEvents = [];
  for (const event of backlog) deliver(collector, event);
  return () => {
    collectors.delete(collector);
  };
}

/**
 * A collector that POSTs batches of events as JSON to `url`. It flushes when
 * the tab is hidden (`visibilitychange`, which fires on close and on mobile
 * app switches, unlike `unload`) and whenever {@link BEACON_BATCH} events are
 * buffered. Uses `navigator.sendBeacon` where available so the request
 * survives the tab closing, and `fetch` with `keepalive` otherwise.
 */
export function registerBeacon(url: string): () => void {
  if (typeof window === "undefined" || typeof document === "undefined") return noop;
  const pending: TrackedEvent[] = [];

  const flush = () => {
    if (pending.length === 0) return;
    const body = JSON.stringify(pending.splice(0));
    const sent =
      typeof navigator !== "undefined" &&
      typeof navigator.sendBeacon === "function" &&
      navigator.sendBeacon(url, new Blob([body], { type: "application/json" }));
    if (!sent && typeof fetch === "function") {
      fetch(url, {
        method: "POST",
        body,
        keepalive: true,
        headers: { "content-type": "application/json" },
      }).catch(noop);
    }
  };
  const onVisibilityChange = () => {
    if (document.visibilityState === "hidden") flush();
  };

  const unregister = registerCollector((event) => {
    pending.push(event);
    if (pending.length > QUEUE_CAP) pending.splice(0, pending.length - QUEUE_CAP);
    if (pending.length >= BEACON_BATCH) flush();
  });
  if (unregister === noop) return noop;
  document.addEventListener("visibilitychange", onVisibilityChange);
  return () => {
    unregister();
    document.removeEventListener("visibilitychange", onVisibilityChange);
    flush();
  };
}
