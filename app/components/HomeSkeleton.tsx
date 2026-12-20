"use client";
import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";

// هيكل تحميل الرئيسية. لو المحتوى مجاش بعد 8 ثواني (شبكة بطيئة أو الطلب اتقطع)
// بنعرض زرار «إعادة تحميل» بدل ما الصفحة تفضل مربعات رمادية للأبد.
const WAIT_MS = 8000;

export default function HomeSkeleton() {
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setStuck(true), WAIT_MS);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className="animate-pulse" aria-busy="true" aria-label="جاري التحميل">
      <div className="rounded-3xl bg-gray-200 h-80 mb-4" />
      <div className="rounded-2xl bg-gray-200 h-14 mb-8" />
      <div className="rounded-2xl bg-gray-200 h-48 mb-8" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl bg-white border border-[color:var(--line)] overflow-hidden">
            <div className="aspect-square bg-gray-200" />
            <div className="p-4 space-y-2"><div className="h-3 bg-gray-200 rounded w-1/3" /><div className="h-4 bg-gray-200 rounded" /><div className="h-4 bg-gray-200 rounded w-2/3" /></div>
          </div>
        ))}
      </div>

      {stuck && (
        <div className="fixed inset-x-4 bottom-24 z-50 mx-auto max-w-md rounded-2xl border border-[color:var(--line)] bg-white p-4 text-center shadow-lg">
          <p className="mb-3 text-[13.5px] font-semibold text-gray-700">الصفحة واخدة وقت أطول من المعتاد</p>
          <button type="button" onClick={() => window.location.reload()}
            className="btn-primary btn-md inline-flex w-full items-center justify-center gap-2">
            <RefreshCw size={18} /> إعادة تحميل
          </button>
        </div>
      )}
    </div>
  );
}
