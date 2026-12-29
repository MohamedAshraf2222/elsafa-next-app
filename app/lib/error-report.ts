// تقرير الأخطاء: كل خطأ بيتكتب في لوجز Vercel بسطر واحد قابل للبحث،
// وبيتبعت على تليجرام على نفس رقم الإشعارات المستخدم في الملخص اليومي.
// الغرض: أودي يعرف إن في مشكلة أول ما تحصل بدل ما يكتشفها من عميل.
import { tgCall } from "./telegram";

type Ctx = { where: string; path?: string; digest?: string; note?: string };

// نفس الخطأ مش بيتبعت أكتر من مرة كل ١٠ دقايق (عشان عطل واحد ميزعّجش ٥٠٠ رسالة)
const seen = new Map<string, number>();
const WINDOW_MS = 10 * 60_000;

function firstTime(key: string): boolean {
  const now = Date.now();
  for (const [k, t] of seen) if (now - t > WINDOW_MS) seen.delete(k);
  if (seen.has(key)) return false;
  seen.set(key, now);
  return true;
}

const clean = (s: string, n: number) => s.replace(/\s+/g, " ").trim().slice(0, n);

export async function reportError(err: unknown, ctx: Ctx): Promise<void> {
  const message = err instanceof Error ? err.message : String(err);
  const where = ctx.where;
  // سطر واحد في اللوجز: بيدور عليه بالكلمة دي
  console.error(`[SAFA-ERROR] where=${where} path=${ctx.path ?? "-"} digest=${ctx.digest ?? "-"} :: ${clean(message, 400)}`);

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = (process.env.TELEGRAM_NOTIFY_CHAT_ID ?? "").trim();
  if (!token || !chatId) return; // مفيش إعدادات تنبيه: اللوجز بس
  if (!firstTime(`${where}|${ctx.path ?? ""}|${clean(message, 80)}`)) return;

  const stack = err instanceof Error && err.stack ? clean(err.stack.split("\n").slice(0, 3).join(" | "), 300) : "";
  const text = [
    "⚠️ خطأ على الموقع",
    `المكان: ${where}`,
    ctx.path ? `الصفحة: ${ctx.path}` : "",
    ctx.digest ? `المرجع: ${ctx.digest}` : "",
    ctx.note ? `ملاحظة: ${ctx.note}` : "",
    `الخطأ: ${clean(message, 300)}`,
    stack ? `الأثر: ${stack}` : "",
  ].filter(Boolean).join("\n");

  try {
    await tgCall("sendMessage", { chat_id: chatId, text, disable_web_page_preview: true });
  } catch {
    /* تليجرام واقع أو التوكن غلط: اللوج موجود، ومبنعطّلش الصفحة عشان تنبيه */
  }
}
