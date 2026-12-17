"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock } from "lucide-react";

// عدّاد تنازلي لعرض محدد بوقت. لما الوقت يخلص: العرض بيتشال لوحده
// (بنعمل refresh للصفحة عشان السيرفر يرجّع العروض السارية بس).
function parts(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return { d, h, m, s, total };
}

function fmt(p: { d: number; h: number; m: number; s: number }) {
  const two = (n: number) => String(n).padStart(2, "0");
  if (p.d > 0) return `${p.d} يوم و ${p.h} ساعة و ${two(p.m)} دقيقة`;
  if (p.h > 0) return `${p.h} ساعة و ${two(p.m)} دقيقة و ${two(p.s)} ثانية`;
  return `${p.m} دقيقة و ${two(p.s)} ثانية`;
}

export default function OfferCountdown({ endsAt, className = "" }: { endsAt: string | null; className?: string }) {
  const router = useRouter();
  const target = endsAt ? new Date(endsAt).getTime() : 0;
  const [left, setLeft] = useState(() => (target ? target - Date.now() : 0));
  const refreshed = useRef(false);

  useEffect(() => {
    if (!target) return;
    const tick = () => setLeft(target - Date.now());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [target]);

  useEffect(() => {
    if (!target || left > 0 || refreshed.current) return;
    refreshed.current = true;
    // خلص الوقت: نطلب من السيرفر يحدّث الصفحة فالعرض يختفي
    const t = window.setTimeout(() => router.refresh(), 1200);
    return () => window.clearTimeout(t);
  }, [left, target, router]);

  if (!target) return null;
  const p = parts(left);
  const ended = p.total <= 0;
  const urgent = !ended && p.d === 0 && p.h < 6;

  return (
    <div
      className={`flex flex-wrap items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold ${ended ? "bg-gray-100 text-gray-500" : urgent ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800"} ${className}`}
      style={ended ? undefined : { border: `1px solid ${urgent ? "#fecaca" : "#fde68a"}` }}
      role="timer"
      aria-live="off"
    >
      <Clock size={16} className={ended ? "" : urgent ? "animate-pulse" : ""} />
      {ended ? <span>انتهى العرض</span> : <span>العرض ينتهي بعد {fmt(p)}</span>}
    </div>
  );
}
