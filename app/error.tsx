"use client";
import { useEffect } from "react";
import Link from "next/link";
import { waLink } from "./lib/utils";

// بتحل محل الصفحة لو حصل خطأ في تحميلها (قاعدة بيانات مش بترد، استعلام وقع...)
// بدل الشاشة البيضا: رسالة واضحة + إعادة محاولة + طريق للتواصل.
// الخطأ بيتبعت للتنبيه مرة واحدة عشان أودي يعرف.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    try {
      fetch("/api/error", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: error?.message ?? "unknown", path: window.location.pathname, digest: error?.digest }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      /* التنبيه مش هيمنع الصفحة من الظهور */
    }
  }, [error]);

  return (
    <div className="max-w-md mx-auto text-center py-16">
      <div className="bg-white border border-[color:var(--line)] rounded-2xl p-8">
        <div className="text-5xl mb-3" aria-hidden>⚠️</div>
        <h1 className="text-xl font-extrabold text-gray-900 mb-2">الصفحة مش راضية تفتح دلوقتي</h1>
        <p className="text-gray-600 mb-6 leading-relaxed">دي مشكلة مؤقتة عندنا، وإحنا عارفينها. جرّب تاني بعد لحظة، ولو كمّلت كلّمنا على واتساب ونكمّل معاك الطلب.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <button onClick={reset} className="btn-primary btn-md">إعادة المحاولة</button>
          <Link href="/" className="btn-accent btn-md">الرئيسية</Link>
        </div>
        <a href={waLink("عندي مشكلة في فتح صفحة على الموقع")} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-[13px] font-bold text-[color:var(--forest)] underline">
          كلّمنا على واتساب
        </a>
      </div>
    </div>
  );
}
