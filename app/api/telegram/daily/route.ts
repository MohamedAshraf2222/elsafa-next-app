import { NextRequest, NextResponse } from "next/server";
import { adminClient, serviceConfigured } from "../../../lib/supabase-server";
import { fetchAllRows } from "../../../lib/products";
import { buildDashboard, type OrderRow } from "../../../admin/dashboard/metrics";
import { tgCall, allowedChats } from "../../../lib/telegram";
import { summaryText } from "../../../lib/daily-summary";

// ملخص يومي على تليجرام: بيتبعت من cron في Vercel مرة كل يوم.
// القاعدة: لو حاجة مش متظبطة أو تليجرام واقع، بنرجّع 200 بهدوء ومفيش أي تأثير على الموقع.

const reply = (body: Record<string, unknown>) => NextResponse.json(body, { status: 200 });

function authorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (req.headers.get("x-vercel-cron")) return true; // Vercel نفسه بيعمل النداء
  if (!secret) return false; // من غير سر، مفيش نداء من بره
  return req.headers.get("authorization") === `Bearer ${secret}`;
}

export async function GET(req: NextRequest) {
  try {
    if (!authorized(req)) return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });

    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = (process.env.TELEGRAM_NOTIFY_CHAT_ID ?? "").trim();
    if (!token) return reply({ ok: false, skipped: "no bot token" });
    if (!chatId) return reply({ ok: false, skipped: "TELEGRAM_NOTIFY_CHAT_ID مش متظبط" });
    // أرقام المبيعات متتبعتش أبداً على قناة المتجر العامة
    if (allowedChats().includes(chatId)) return reply({ ok: false, skipped: "chat id is the public channel" });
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
    const text = summaryText(d, todayLabel);

    if (req.nextUrl.searchParams.get("dry") === "1") return reply({ ok: true, dry: true, chatId, text });

    const res = await tgCall("sendMessage", { chat_id: chatId, text, disable_web_page_preview: true });
    return reply({ ok: res.ok, sent: res.ok, description: res.description });
  } catch (e) {
    // وقت البيلد Next بيحاول يعمل prerender وبيلغي العملية عمداً — مش خطأ حقيقي، فمبنطبعوش
    if (process.env.NEXT_PHASE === "phase-production-build") return reply({ ok: false, skipped: "build" });
    console.error("daily summary failed:", (e as Error).message);
    return reply({ ok: false, error: "failed quietly" });
  }
}
