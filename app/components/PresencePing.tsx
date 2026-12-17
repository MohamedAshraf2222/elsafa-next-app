"use client";
import { useEffect } from "react";

// بيبعت نبضة صغيرة كل ٤٥ ثانية عشان السيرفر يعرف إن الزائر لسه على الموقع.
// معرّف الجلسة في sessionStorage: تابات مختلفة = جلسات مختلفة، وقفل التاب بيقفل الجلسة.
// مفيش أي حاجة بتظهر للزائر، ومفيش كوكيز.

const KEY = "safa_presence_id";
const EVERY_MS = 45_000;

function makeId() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function send(id: string, bye = false) {
  const payload = JSON.stringify({ id, path: location.pathname, bye });
  if (bye) {
    // وقت قفل الصفحة مفيش وقت لـfetch، فبنستخدم sendBeacon
    if (navigator.sendBeacon) navigator.sendBeacon("/api/presence", new Blob([payload], { type: "application/json" }));
    return;
  }
  fetch("/api/presence", { method: "POST", headers: { "content-type": "application/json" }, body: payload, keepalive: true }).catch(() => {});
}

export default function PresencePing() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (location.pathname.startsWith("/admin")) return; // لوحة التحكم مش بتتحسب
    if (navigator.webdriver) return; // متصفح بيتشغّل آلياً

    let id = sessionStorage.getItem(KEY);
    if (!id) {
      id = makeId();
      sessionStorage.setItem(KEY, id);
    }

    let timer: ReturnType<typeof setInterval> | null = null;

    const ping = () => {
      if (document.visibilityState === "visible") send(id!);
    };

    ping();
    timer = setInterval(ping, EVERY_MS);

    // رجوع للتاب بعد ما كان في الخلفية: نبضة على طول عشان الرقم يظبط
    const onVisible = () => {
      if (document.visibilityState === "visible") send(id!);
    };
    document.addEventListener("visibilitychange", onVisible);

    const onLeave = () => send(id!, true);
    window.addEventListener("pagehide", onLeave);

    return () => {
      if (timer) clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pagehide", onLeave);
    };
  }, []);

  return null;
}
