import { parsePrice } from "./utils";

const TOKEN = () => process.env.TELEGRAM_BOT_TOKEN ?? "";

// القنوات المسموحة (أرقام مفصولة بفاصلة). لازم تكون متظبطة: من غيرها الويب هوك بيرفض أي منشور،
// عشان محدش يضيف البوت لقناته ويبعت منتجات للمراجعة.
export const allowedChats = () =>
  (process.env.TELEGRAM_ALLOWED_CHATS ?? "").split(",").map((s) => s.trim()).filter(Boolean);

export const telegramConfigured = () =>
  Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_WEBHOOK_SECRET && allowedChats().length);

export async function tgCall<T = unknown>(method: string, body?: Record<string, unknown>): Promise<{ ok: boolean; result?: T; description?: string }> {
  const res = await fetch(`https://api.telegram.org/bot${TOKEN()}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
    cache: "no-store",
  });
  return res.json();
}

// حالة الويب هوك زي ما تليجرام شايفها: الرابط المسجل، التحديثات المستنية، وآخر خطأ.
// بتتستخدم في صفحة /admin/telegram عشان أي وقفة تبان بدل ما تضيع في السكوت.
export type WebhookInfo = {
  url?: string;
  has_custom_certificate?: boolean;
  pending_update_count?: number;
  last_error_date?: number;
  last_error_message?: string;
  max_connections?: number;
  allowed_updates?: string[];
  ip_address?: string;
};

// ---------- بيانات البوت والقناة (لتشخيص /admin/telegram) ----------
export type TgMe = { id: number; is_bot: boolean; first_name: string; username?: string };
export type TgChat = { id: number; type: string; title?: string; username?: string };
export type TgMember = { status: string; user?: { id: number; username?: string } };

type TgResult<T> = { ok: boolean; result?: T; description?: string };

async function guarded<T>(method: string, body?: Record<string, unknown>): Promise<TgResult<T>> {
  if (!TOKEN()) return { ok: false, description: "TELEGRAM_BOT_TOKEN مش متظبط" };
  try {
    return await tgCall<T>(method, body);
  } catch (e) {
    return { ok: false, description: (e as Error).message };
  }
}

// البوت نفسه: عشان نعرف رقمه ونستخدمه في getChatMember
export const tgGetMe = () => guarded<TgMe>("getMe");
// القناة: العنوان والـusername، عشان يتأكد إن الرقم اللي في الإعدادات هو القناة الصح
export const tgGetChat = (chatId: string) => guarded<TgChat>("getChat", { chat_id: chatId });
// عضوية البوت في القناة: administrator/creator = بيستقبل بوستات، غير كده لأ
export const tgGetChatMember = (chatId: string, userId: number) => guarded<TgMember>("getChatMember", { chat_id: chatId, user_id: userId });

export async function tgWebhookInfo(): Promise<{ ok: boolean; result?: WebhookInfo; description?: string }> {
  if (!TOKEN()) return { ok: false, description: "TELEGRAM_BOT_TOKEN مش متظبط" };
  try {
    return await tgCall<WebhookInfo>("getWebhookInfo");
  } catch (e) {
    return { ok: false, description: (e as Error).message };
  }
}

// بيحمّل الصورة من تليجرام (الرابط بيحتوي التوكن السري، فمبيتبعتش للمتصفح أبداً)
export async function tgDownload(fileId: string): Promise<{ data: ArrayBuffer; type: string }> {
  const info = await tgCall<{ file_path: string }>("getFile", { file_id: fileId });
  if (!info.ok || !info.result?.file_path) throw new Error(info.description ?? "getFile failed");
  const res = await fetch(`https://api.telegram.org/file/bot${TOKEN()}/${info.result.file_path}`);
  if (!res.ok) throw new Error(`download failed (${res.status})`);
  const type = res.headers.get("content-type");
  return { data: await res.arrayBuffer(), type: type && type.startsWith("image/") ? type : "image/jpeg" };
}

// ---------- قراءة الاسم والسعر من النص اللي تحت الصورة ----------
const DIGITS = "٠١٢٣٤٥٦٧٨٩";
const latin = (s: string) => s.replace(/[٠-٩]/g, (d) => String(DIGITS.indexOf(d))); // نفس الطول، فالأماكن بتفضل صح
const NUM = "(\\d[\\d,٬.]*)";
const CUR = "(?:جنيه|جنية|EGP|ج\\.?\\s?م(?![ء-ي])|ج(?![ء-ي])|L\\.?E(?![A-Za-z]))";
const PRICE_RES = [
  new RegExp(`(?:السعر|سعر|بسعر|price)\\s*[:：=\\-–]?\\s*${NUM}(?:\\s*${CUR})?`, "i"), // "السعر: 1250"
  new RegExp(`${NUM}\\s*${CUR}`, "i"), // "1250 جنيه"
];
const hasText = (s: string) => /[\p{L}\p{N}]/u.test(s);

// علامات الاتجاه المخفية (تليجرام بيحطها أحياناً في النص العربي) والإيموشن
const INVISIBLE = /[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
const EMOJI = /[\p{Extended_Pictographic}\p{Emoji_Presentation}\p{Regional_Indicator}\u200d\ufe0e\ufe0f\u20e3]/gu;

// بينضف العنوان: يشيل الإيموشن والعلامات المخفية والمسافات الزايدة (الأرقام والحروف بتفضل زي ما هي)
export const cleanTitle = (s: string) =>
  s.replace(INVISIBLE, "").replace(EMOJI, "").replace(/[ \t]+/g, " ").replace(/\s*\|\s*/g, " | ").replace(/^[\s\-–:|•*]+|[\s\-–:|•*]+$/g, "").trim();

// بترجّع الاسم (وأي تفاصيل تانية) والسعر. لو مفهمتش حاجة بترجّع فاضي، والأدمن بيكملها بإيده.
export function parseCaption(caption: string | null | undefined): { description: string; price: string } {
  const lines = (caption ?? "").replace(INVISIBLE, "").replace(/\r/g, "").split("\n").map((l) => l.trim());
  let price = "";
  const found: [number, RegExpMatchArray][] = [];
  for (const re of PRICE_RES) lines.forEach((l, i) => { const m = latin(l).match(re); if (m) found.push([i, m]); }); // أول حاجة اللي فيها كلمة "السعر"، وبعدها اللي جنبها عملة
  for (const [i, m] of found) {
    const n = parsePrice(m[1]);
    if (Number.isFinite(n) && n > 0) {
      price = String(n);
      lines[i] = (lines[i].slice(0, m.index!) + " " + lines[i].slice(m.index! + m[0].length)).trim();
      break;
    }
  }
  if (!price) {
    // سطر فيه رقم لوحده (مثلاً "980")
    const i = lines.findIndex((l) => /^\D{0,3}\d[\d,٬.]*\D{0,6}$/.test(latin(l)));
    if (i >= 0) { const n = parsePrice(lines[i]); if (Number.isFinite(n) && n > 0) { price = String(n); lines[i] = ""; } }
  }
  const description = lines.map(cleanTitle).filter(hasText).join(" | ");
  return { description, price };
}
