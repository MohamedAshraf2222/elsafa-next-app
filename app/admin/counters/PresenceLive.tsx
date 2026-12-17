"use client";
import { useEffect, useState } from "react";
import { Users } from "lucide-react";

// الرقم الحيّ أعلى صفحة العدّادات: كام واحد على الموقع دلوقتي.
// بياخد أول رقم من السيرفر (عشان مفيش وميض صفر)، وبعد كده بيسأل كل ٣٠ ثانية.

const EVERY_MS = 30_000;

export default function PresenceLive({ initial, ready: initialReady }: { initial: number; ready: boolean }) {
  const [count, setCount] = useState(initial);
  const [ready, setReady] = useState(initialReady);

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        const res = await fetch("/api/presence", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { count?: number; ready?: boolean };
        if (!alive) return;
        if (typeof data.count === "number") setCount(data.count);
        if (typeof data.ready === "boolean") setReady(data.ready);
      } catch {
        /* الشبكة وقعت لحظة: نسيب الرقم اللي معانا */
      }
    };
    const timer = setInterval(tick, EVERY_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return (
    <div className="mb-4 adm-card p-4">
      <div className="flex items-center gap-1.5 text-[12px] text-gray-500">
        <Users size={14} /> دلوقتي على الموقع
        {ready && count > 0 && (
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
        )}
      </div>
      <div className="mt-1 text-3xl font-extrabold tabular-nums leading-none">
        {ready ? count.toLocaleString("en-US") : "—"}
      </div>
      <div className="mt-1 text-[11px] text-gray-500">
        {ready ? "الزوار في آخر ٣ دقايق. بيتحدّث كل ٣٠ ثانية." : "شغّل ملف supabase-presence.sql في Supabase الأول."}
      </div>
    </div>
  );
}
