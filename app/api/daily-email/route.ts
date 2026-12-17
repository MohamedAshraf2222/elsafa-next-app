import { NextRequest, NextResponse } from "next/server";
import { adminClient, serviceConfigured } from "../../lib/supabase-server";
import { fetchAllRows } from "../../lib/products";
import { buildDashboard, type OrderRow } from "../../admin/dashboard/metrics";
import { summaryText } from "../../lib/daily-summary";

// ملخص يومي على الإيميل: بيتبعت من cron في Vercel مرة كل يوم.
// لو أي حاجة ناقصة (مفتاح Resend أو بيانات Supabase) بيرجع 200 بهدوء ومفيش أي تأثير على الموقع.

const TO = (process.env.DAILY_EMAIL_TO ?? "mohamed.ashraf222224444@gmail.com").trim();
const FROM = (process.env.DAILY_EMAIL_FROM ?? "onboarding@resend.dev").trim();

const reply = (body: Record<string, unknown>) => NextResponse.json(body, { status: 200 });

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function compose(d: ReturnType<typeof buildDashboard>, todayLabel: string) {
  const text = summaryText(d, todayLabel);
  const subject = `ملخص يوم ${todayLabel} — مصنع الصفا`;
  const html = `<div dir="rtl" style="font-family:-apple-system,'Segoe UI',Tahoma,Arial,sans-serif;background:#f2f3f0;padding:24px">
  <div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e2e5df;border-radius:16px;padding:22px 24px">
    <p style="margin:0 0 14px;font-size:13px;font-weight:700;color:#14352e">مصنع الصفا للمفروشات</p>
    <div style="white-space:pre-wrap;font-size:15px;line-height:1.9;color:#16231f">${escapeHtml(text)}</div>
    <p style="margin:20px 0 0;font-size:12px;color:#6b7571">الأرقام من لوحة تحكم الموقع. افتح <a href="https://elsafa-next-app.vercel.app/admin/dashboard" style="color:#14352e">لوحة المؤشرات</a> للتفاصيل.</p>
  </div>
</div>`;
  return { subject, text, html };
}

function authorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (req.headers.get("x-vercel-cron")) return true; // Vercel نفسه بيعمل النداء
  if (!secret) return false;
  return req.headers.get("authorization") === `Bearer ${secret}`;
}

export async function GET(req: NextRequest) {
  try {
    if (!authorized(req)) return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });

    if (!serviceConfigured) return reply({ ok: false, skipped: "supabase not configured" });

    const sb = adminClient();
    const since = new Date(Date.now() - 60 * 86_400_000).toISOString();
    const [products, ord] = await Promise.all([
      fetchAllRows(sb),
      sb.from("orders").select("number, created_at, customer_name, governorate, items, total, status, payment_method, whatsapp_sent_at").gte("created_at", since).order("created_at", { ascending: false }).limit(2000),
    ]);
    if (ord.error) return reply({ ok: false, skipped: "orders query failed" });

    const d = buildDashboard(products, (ord.data ?? []) as OrderRow[]);
    const todayLabel = new Date().toLocaleDateString("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Cairo" });
    const mail = compose(d, todayLabel);

    if (req.nextUrl.searchParams.get("dry") === "1") return reply({ ok: true, dry: true, to: TO, from: FROM, ...mail });

    const key = process.env.RESEND_API_KEY;
    if (!key) return reply({ ok: false, skipped: "RESEND_API_KEY مش متظبط", ...mail });

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [TO], subject: mail.subject, text: mail.text, html: mail.html }),
    });
    const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok) {
      console.error("daily email failed:", res.status, data?.message ?? "");
      return reply({ ok: false, status: res.status, error: data?.message ?? "send failed" });
    }
    return reply({ ok: true, sent: true, id: data?.id });
  } catch (e) {
    // وقت البيلد Next بيحاول يعمل prerender وبيلغي العملية عمداً — مش خطأ حقيقي، فمبنطبعوش
    if (process.env.NEXT_PHASE === "phase-production-build") return reply({ ok: false, skipped: "build" });
    console.error("daily email failed:", (e as Error).message);
    return reply({ ok: false, error: "failed quietly" });
  }
}
