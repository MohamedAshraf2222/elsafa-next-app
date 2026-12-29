"use client";
// آخر خط دفاع: لو الخطأ وقع في الـlayout نفسه (فوق كل الحدود)، Next بيستخدم الملف ده.
// مفيش ستايلات مضمونة هنا، فكل حاجة inline عشان الشاشة ماتطلعش بيضا فاضية.
import { waLink } from "./lib/utils";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  try {
    fetch("/api/error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: error?.message ?? "layout error", path: typeof window !== "undefined" ? window.location.pathname : "", digest: error?.digest }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* ignore */
  }
  return (
    <html lang="ar" dir="rtl">
      <body style={{ margin: 0, fontFamily: "system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif", background: "#f7f6f2", color: "#1f2937" }}>
        <div style={{ maxWidth: 420, margin: "0 auto", padding: "64px 20px", textAlign: "center" }}>
          <div style={{ fontSize: 44, marginBottom: 12 }} aria-hidden>⚠️</div>
          <h1 style={{ fontSize: 20, fontWeight: 800, margin: "0 0 8px" }}>الصفحة مش راضية تفتح دلوقتي</h1>
          <p style={{ color: "#4b5563", lineHeight: 1.7, margin: "0 0 24px" }}>دي مشكلة مؤقتة عندنا. جرّب تحديث الصفحة، ولو كمّلت كلّمنا على واتساب.</p>
          <button onClick={reset} style={{ background: "#14532d", color: "#fff", border: 0, borderRadius: 12, padding: "12px 22px", fontSize: 15, fontWeight: 700, cursor: "pointer" }}>إعادة المحاولة</button>
          <div style={{ marginTop: 16 }}>
            <a href={waLink("عندي مشكلة في فتح الموقع")} style={{ color: "#14532d", fontWeight: 700, fontSize: 13 }}>كلّمنا على واتساب</a>
          </div>
        </div>
      </body>
    </html>
  );
}
