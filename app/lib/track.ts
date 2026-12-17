"use client";
// عدّاد المتجر: بيجمّع الأحداث في الذاكرة ويبعتها في طلب واحد صغير (sendBeacon) — مش بيوقف الصفحة ولا بيبطّأها.
export type TrackKind = "view" | "cart" | "wa";
type Ev = { product_id: number; kind: TrackKind; path?: string; source?: string };

const SID_KEY = "safa_sid";
const SEEN_KEY = "safa_seen_views";
let queue: Ev[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

export function sessionId(): string {
  try {
    let s = localStorage.getItem(SID_KEY);
    if (!s) {
      s = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      localStorage.setItem(SID_KEY, s);
    }
    return s;
  } catch {
    return "anon";
  }
}

function firstView(productId: number): boolean {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    const seen: number[] = raw ? JSON.parse(raw) : [];
    if (seen.includes(productId)) return false;
    seen.push(productId);
    localStorage.setItem(SEEN_KEY, JSON.stringify(seen.slice(-200)));
    return true;
  } catch {
    return true;
  }
}

function send(payload: string, beacon: boolean) {
  try {
    if (beacon && typeof navigator !== "undefined" && navigator.sendBeacon) {
      navigator.sendBeacon("/api/track", new Blob([payload], { type: "application/json" }));
      return;
    }
    void fetch("/api/track", { method: "POST", headers: { "content-type": "application/json" }, body: payload, keepalive: true });
  } catch {
    // لو فشل الإرسال مش مشكلة: العدّاد مش جزء من تجربة الشراء
  }
}

export function flush(beacon = false) {
  if (!queue.length) return;
  const events = queue.slice(0, 25);
  queue = queue.slice(events.length);
  send(JSON.stringify({ sid: sessionId(), events }), beacon);
}

function schedule() {
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    flush(false);
  }, 2500);
}

export function track(ev: Ev) {
  if (!Number.isInteger(ev.product_id) || ev.product_id < 0) return;
  queue.push(ev);
  // الإضافة للسلة وضغط واتساب مهمين — بنبعتهم على طول
  if (ev.kind === "cart" || ev.kind === "wa") {
    if (timer) { clearTimeout(timer); timer = null; }
    flush(false);
    return;
  }
  schedule();
}

export function trackView(productId: number, path?: string, source?: string) {
  if (!firstView(productId)) return;
  track({ product_id: productId, kind: "view", path, source });
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => flush(true));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush(true);
  });
}
