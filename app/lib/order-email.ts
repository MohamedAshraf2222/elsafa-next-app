// إيميلات الطلب: تأكيد للعميل + إشعار للمالك، عن طريق Resend.
// القاعدة الأساسية: أي فشل هنا بيتسجل في التيرمنال ومبيوقفش الطلب أبداً.
// المفتاح من process.env.RESEND_API_KEY (بيتظبط في هوستنجر) ومش متخزن في الكود.
import type { PlacedOrder } from "./order";
import { PAYMENT_METHODS, SHIPPING_PENDING_NOTE, paymentNote } from "./shop-config";
import { SITE } from "./utils";

const API = "https://api.resend.com/emails";
const SITE_URL = "https://elsafafactory.com";
const LOGO = `${SITE_URL}/photos/logo.png`;

// نفس ألوان الفاتورة (Invoice.tsx) عشان الإيميل يطلع بنفس الشكل
const ACCENT = "#14352e";
const GOLD = "#b8893b";
const SOFT = "#f2f3f0";
const LINE = "#e2e5df";
const MUTED = "#6b7571";
const FONT = "'Cairo','Segoe UI',Tahoma,Arial,sans-serif";

// الإرسال محصور بـ 6 ثواني عشان العميل مايستناش لو Resend اتأخر
const TIMEOUT_MS = 6000;

// من العنوان ده بيتبعت. أي عنوان على دومين متأكد في Resend بيشتغل من غير ما تعمل صندوق بريد،
// بس الردود محتاجة صندوق — عشان كده بنحط Reply-To على جيميل المالك.
const FROM = (process.env.ORDER_EMAIL_FROM || "EL SAFA <orders@elsafafactory.com>").trim();
const REPLY_TO = (process.env.ORDER_EMAIL_REPLY_TO || "mohamed.ashraf222224444@gmail.com").trim();
const OWNER_TO = (process.env.ORDER_EMAIL_TO || "mohamed.ashraf222224444@gmail.com").trim();

const money = (n: number) => `${Math.round(n).toLocaleString("en-US")} جنيه`;
const esc = (s: unknown) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const shippingLabel = (o: PlacedOrder) =>
  // جوه الإيميل بنشيل كلمة "الشحن" من أول النص عشان السطر بيبقى «الشحن: الشحن يُحسب...»
  o.shipping == null ? SHIPPING_PENDING_NOTE.replace(/^الشحن\s+/, "") : o.shipping === 0 ? "مجاني" : money(o.shipping);

const placeLine = (o: PlacedOrder) =>
  [o.customer.gov, o.customer.area, o.customer.address].map((s) => String(s ?? "").trim()).filter(Boolean).join(" · ");

// رقم التليفون لرابط tel: — لازم يبقى بصيغة دولية من غير صفر في الأول.
// بنغطي: 01208588969 و+201208588969 و201208588969 و00201208588969 ومسافات/شرطات.
// أي رقم مش متأكدين منه بيرجع null، وساعتها بنعرضه نص عادي بدل لينك مش بيعمل اتصال.
const AR_DIGITS: Record<string, string> = { "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9" };
export function telHref(phone: string | null | undefined): string | null {
  const raw = String(phone ?? "").replace(/[٠-٩]/g, (d) => AR_DIGITS[d] ?? d).trim();
  if (!raw) return null;
  let n = raw.replace(/[^\d+]/g, "");
  if (!n) return null;
  const hadPlus = n.startsWith("+");
  n = n.replace(/\+/g, "");
  if (n.startsWith("00")) n = n.slice(2);
  if (hadPlus && !n.startsWith("20")) {
    // رقم دولي مش مصري: منقبله لو طوله معقول
    return n.length >= 10 && n.length <= 15 ? `+${n}` : null;
  }
  if (n.startsWith("20")) {
    const rest = n.slice(2).replace(/^0+/, "");
    return rest.length === 10 ? `+20${rest}` : null;
  }
  if (n.startsWith("0")) {
    const rest = n.slice(1);
    return rest.length === 10 ? `+20${rest}` : null;
  }
  // رقم مصري مكتوب من غير صفر (10 خانات بيبدأ بـ1)
  if (n.length === 10 && n.startsWith("1")) return `+20${n}`;
  return null;
}

const waHref = (text: string) => `https://wa.me/${SITE.phoneIntl}?text=${encodeURIComponent(text)}`;

// الهيكل المشترك: ترويسة خضرا + اللوجو + الفوتر. جداول وستايلات inline بس، عشان Gmail وOutlook.
function shell(opts: { title: string; badgeLabel: string; badgeValue: string; body: string }) {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(opts.title)}</title></head>
<body style="margin:0;padding:0;background:${SOFT};">
<div dir="rtl" style="background:${SOFT};padding:24px 12px;font-family:${FONT};color:#1c1f1d;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;border-collapse:collapse;background:#ffffff;border:1px solid ${LINE};border-radius:14px;">
        <tr>
          <td style="background:${ACCENT};padding:18px 20px;border-radius:13px 13px 0 0;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
              <tr>
                <td width="54" valign="middle" style="padding:0;">
                  <img src="${LOGO}" width="48" height="48" alt="EL SAFA" style="display:block;width:48px;height:48px;border-radius:8px;background:#ffffff;border:0;outline:none;text-decoration:none;">
                </td>
                <td valign="middle" style="padding:0 12px 0 0;">
                  <div style="font-size:17px;font-weight:800;color:#ffffff;line-height:1.4;">${esc(SITE.name)} للمفروشات</div>
                  <div style="font-size:11.5px;color:#c8d6d0;line-height:1.6;">${esc(SITE.tagline)}</div>
                </td>
                <td valign="middle" align="left" style="padding:0;">
                  <div style="font-size:11px;color:#c8d6d0;text-align:left;line-height:1.6;">${esc(opts.badgeLabel)}<br><b style="color:${GOLD};font-size:14px;" dir="ltr">${esc(opts.badgeValue)}</b></div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr><td style="padding:20px 20px 0;">${opts.body}</td></tr>
        <tr>
          <td style="padding:18px 20px 22px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;border-top:1px solid ${LINE};">
              <tr><td style="padding:14px 0 0;font-size:11.5px;color:${MUTED};line-height:1.9;text-align:center;">
                <b style="color:${ACCENT};">${esc(SITE.name)} للمفروشات</b> · ${esc(SITE.address)}<br>
                واتساب / اتصال: <a href="tel:+${SITE.phoneIntl}" dir="ltr" style="color:${ACCENT};text-decoration:none;font-weight:700;">${esc(SITE.phoneLocal)}</a>
                · ${esc(SITE.hours)}
              </td></tr>
            </table>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</div>
</body>
</html>`;
}

// جدول الأصناف: الصنف / الكمية / سعر الوحدة / الإجمالي
function itemsTable(o: PlacedOrder) {
  const rows = o.items
    .map(
      (it, i) => `<tr style="background:${i % 2 ? SOFT : "#ffffff"};">
        <td style="padding:9px 10px;border-bottom:1px solid #eeeeee;font-size:13px;color:#1c1f1d;line-height:1.5;">${esc(it.name)}</td>
        <td align="center" style="padding:9px 6px;border-bottom:1px solid #eeeeee;font-size:13px;font-weight:700;color:${ACCENT};">${it.qty}</td>
        <td align="left" style="padding:9px 8px;border-bottom:1px solid #eeeeee;font-size:12.5px;color:#3d4a45;white-space:nowrap;" dir="ltr">${esc(money(it.price))}</td>
        <td align="left" style="padding:9px 10px;border-bottom:1px solid #eeeeee;font-size:13px;font-weight:700;color:${ACCENT};white-space:nowrap;" dir="ltr">${esc(money(it.price * it.qty))}</td>
      </tr>`,
    )
    .join("");

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 4px;">
    <tr style="background:${ACCENT};">
      <th align="right" style="padding:9px 10px;font-size:12px;font-weight:700;color:#ffffff;">الصنف</th>
      <th align="center" style="padding:9px 6px;font-size:12px;font-weight:700;color:#ffffff;width:48px;">الكمية</th>
      <th align="left" style="padding:9px 8px;font-size:12px;font-weight:700;color:#ffffff;width:92px;">السعر</th>
      <th align="left" style="padding:9px 10px;font-size:12px;font-weight:700;color:#ffffff;width:96px;">الإجمالي</th>
    </tr>
    ${rows}
  </table>`;
}

// صندوق الإجمالي: المنتجات / الشحن / الخصم / الإجمالي
function totalsBox(o: PlacedOrder) {
  const row = (label: string, value: string, opts?: { bold?: boolean }) =>
    `<tr>
      <td style="padding:2px 0;font-size:13px;color:#3d4a45;">${esc(label)}</td>
      <td align="left" style="padding:2px 0;font-size:13px;color:${opts?.bold ? ACCENT : "#1c1f1d"};font-weight:${opts?.bold ? 800 : 600};white-space:nowrap;" dir="ltr">${esc(value)}</td>
    </tr>`;

  const totalLine =
    o.shipping == null
      ? `الإجمالي (غير شامل الشحن)`
      : `الإجمالي`;

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;background:${SOFT};border-radius:10px;">
    <tr><td style="padding:12px 14px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
        ${row("إجمالي المنتجات", money(o.subtotal))}
        ${row("الشحن", shippingLabel(o))}
        ${o.discount > 0 ? row(`الخصم${o.couponCode ? ` (${o.couponCode})` : ""}`, `- ${money(o.discount)}`) : ""}
        <tr><td colspan="2" style="padding:8px 0 0;border-top:1px dashed #c9cec8;font-size:0;line-height:0;">&nbsp;</td></tr>
        ${row(totalLine, money(o.total), { bold: true })}
      </table>
    </td></tr>
  </table>`;
}

function cta(href: string, label: string, color = "#128c6a") {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;margin:16px auto 0;">
    <tr><td align="center" bgcolor="${color}" style="border-radius:24px;">
      <a href="${esc(href)}" target="_blank" style="display:inline-block;padding:12px 26px;font-family:${FONT};font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:24px;">${esc(label)}</a>
    </td></tr>
  </table>`;
}

// ---------- إيميل العميل ----------
function customerMail(o: PlacedOrder) {
  const name = o.customer.name || "عميلنا العزيز";
  const body = `
    <p style="margin:0 0 6px;font-size:15px;line-height:1.9;color:#1c1f1d;">أهلاً <b>${esc(name)}</b>،</p>
    <p style="margin:0 0 14px;font-size:14px;line-height:1.9;color:#3d4a45;">
      شكراً لطلبك من ${esc(SITE.name)} للمفروشات. استلمنا طلبك ورقمه
      <b dir="ltr" style="color:${ACCENT};">${esc(o.number)}</b>،
      وفريقنا هيتواصل معاك على <b dir="ltr">${esc(o.customer.phone)}</b> لتأكيد التفاصيل وميعاد التوصيل.
    </p>
    ${itemsTable(o)}
    ${totalsBox(o)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:12px 0 0;">
      <tr><td style="padding:10px 12px;background:#ffffff;border:1px solid ${LINE};border-radius:10px;font-size:12.5px;color:#3d4a45;line-height:1.9;">
        <b style="color:${ACCENT};">طريقة الدفع:</b> ${esc(PAYMENT_METHODS[o.payment])} — ${esc(paymentNote(o.payment))}<br>
        <b style="color:${ACCENT};">التوصيل:</b> ${esc(placeLine(o))}
      </td></tr>
    </table>
    ${cta(waHref(`مرحباً، بستفسر عن طلبي رقم ${o.number}`), `كلمنا على واتساب ${SITE.phoneLocal}`)}
    <p style="margin:14px 0 0;font-size:12px;color:${MUTED};line-height:1.8;text-align:center;">
      لو محتاج تعدّل حاجة في الطلب، ابعتلنا على واتساب على <span dir="ltr">${esc(SITE.phoneLocal)}</span> واكتب رقم الطلب.
    </p>`;

  const text = [
    `أهلاً ${name}،`,
    ``,
    `شكراً لطلبك من ${SITE.name} للمفروشات. استلمنا طلبك ورقمه ${o.number}.`,
    `فريقنا هيتواصل معاك على ${o.customer.phone} لتأكيد التفاصيل وميعاد التوصيل.`,
    ``,
    `المنتجات:`,
    ...o.items.map((i) => `• ${i.name} × ${i.qty} = ${money(i.price * i.qty)}`),
    ``,
    `إجمالي المنتجات: ${money(o.subtotal)}`,
    `الشحن: ${shippingLabel(o)}`,
    ...(o.discount > 0 ? [`الخصم${o.couponCode ? ` (${o.couponCode})` : ""}: - ${money(o.discount)}`] : []),
    `${o.shipping == null ? "الإجمالي (غير شامل الشحن)" : "الإجمالي"}: ${money(o.total)}`,
    `طريقة الدفع: ${PAYMENT_METHODS[o.payment]}`,
    `التوصيل: ${placeLine(o)}`,
    ``,
    `واتساب: ${SITE.phoneLocal}`,
    `${SITE.name} للمفروشات — ${SITE.address}`,
  ].join("\n");

  return {
    to: [o.customer.email as string],
    subject: `تم استلام طلبك رقم ${o.number} — ${SITE.name} للمفروشات`,
    html: shell({ title: `تأكيد طلب ${o.number}`, badgeLabel: "طلب رقم", badgeValue: o.number, body }),
    text,
    reply_to: REPLY_TO,
  };
}

// ---------- إشعار المالك ----------
function ownerMail(o: PlacedOrder) {
  // الملاحظات بتظهر بس لو فيه حاجة مكتوبة فعلاً
  const notes = String(o.notes ?? "").trim();
  const tel = telHref(o.customer.phone);
  const body = `
    <p style="margin:0 0 12px;font-size:15px;line-height:1.9;color:#1c1f1d;">
      طلب جديد على الموقع — <b dir="ltr" style="color:${ACCENT};">${esc(o.number)}</b>
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;background:${SOFT};border-radius:10px;margin:0 0 14px;">
      <tr><td style="padding:12px 14px;font-size:13px;color:#3d4a45;line-height:2;">
        <b style="color:${ACCENT};">الاسم:</b> ${esc(o.customer.name)}<br>
        <b style="color:${ACCENT};">التليفون:</b> ${tel ? `<a href="tel:${esc(tel)}" dir="ltr" style="color:${ACCENT};text-decoration:none;font-weight:700;">${esc(o.customer.phone)}</a>` : `<span dir="ltr">${esc(o.customer.phone)}</span>`}<br>
        <b style="color:${ACCENT};">المحافظة:</b> ${esc(o.customer.gov)}${o.customer.area ? ` — ${esc(o.customer.area)}` : ""}<br>
        <b style="color:${ACCENT};">العنوان:</b> ${esc(o.customer.address)}<br>
        ${notes ? `<b style="color:${ACCENT};">ملاحظات العميل:</b> <span style="color:#7a1f3d;font-weight:700;">${esc(notes)}</span><br>` : ""}
        <b style="color:${ACCENT};">الدفع:</b> ${esc(PAYMENT_METHODS[o.payment])}
        ${o.customer.email ? `<br><b style="color:${ACCENT};">إيميل العميل:</b> <span dir="ltr">${esc(o.customer.email)}</span>` : ""}
      </td></tr>
    </table>
    ${itemsTable(o)}
    ${totalsBox(o)}
    ${cta(waHref(`مرحباً ${o.customer.name}، بخصوص طلبك رقم ${o.number} من ${SITE.name}`), `واتساب العميل ${o.customer.phone}`)}
    <p style="margin:14px 0 0;font-size:12px;color:${MUTED};line-height:1.8;text-align:center;">
      <a href="${SITE_URL}/admin/sales" style="color:${ACCENT};font-weight:700;text-decoration:none;">افتح الطلبات في لوحة التحكم</a>
    </p>`;

  const text = [
    `طلب جديد ${o.number}`,
    ``,
    `الاسم: ${o.customer.name}`,
    `التليفون: ${o.customer.phone}`,
    `المحافظة: ${o.customer.gov}${o.customer.area ? ` — ${o.customer.area}` : ""}`,
    `العنوان: ${o.customer.address}`,
    ...(notes ? [`ملاحظات العميل: ${notes}`] : []),
    `الدفع: ${PAYMENT_METHODS[o.payment]}`,
    ...(o.customer.email ? [`إيميل العميل: ${o.customer.email}`] : []),
    ``,
    `المنتجات:`,
    ...o.items.map((i) => `• ${i.name} × ${i.qty} = ${money(i.price * i.qty)}`),
    ``,
    `إجمالي المنتجات: ${money(o.subtotal)}`,
    `الشحن: ${shippingLabel(o)}`,
    ...(o.discount > 0 ? [`الخصم${o.couponCode ? ` (${o.couponCode})` : ""}: - ${money(o.discount)}`] : []),
    `${o.shipping == null ? "الإجمالي (غير شامل الشحن)" : "الإجمالي"}: ${money(o.total)}`,
    ``,
    `لوحة التحكم: ${SITE_URL}/admin/sales`,
  ].join("\n");

  return {
    to: [OWNER_TO],
    subject: `طلب جديد ${o.number} — ${o.customer.name} — ${money(o.total)}`,
    html: shell({ title: `طلب جديد ${o.number}`, badgeLabel: "طلب جديد", badgeValue: o.number, body }),
    text,
    reply_to: o.customer.email || REPLY_TO,
  };
}

// ---------- الإرسال ----------
export type SendResult = { ok: boolean; id?: string; status?: number; error?: string };

type Mail = { to: string[]; subject: string; html: string; text: string; reply_to?: string };

async function post(mail: Mail): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.error("order email skipped: RESEND_API_KEY مش متظبط");
    return { ok: false, error: "missing RESEND_API_KEY" };
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(API, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM,
        to: mail.to,
        reply_to: mail.reply_to,
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
      }),
      signal: ctrl.signal,
      cache: "no-store",
    });
    const data = (await res.json().catch(() => null)) as { id?: string; message?: string } | null;
    if (!res.ok) {
      console.error("order email failed:", res.status, data?.message ?? "");
      return { ok: false, status: res.status, error: data?.message ?? "send failed" };
    }
    return { ok: true, id: data?.id };
  } catch (e) {
    console.error("order email failed:", (e as Error).message);
    return { ok: false, error: (e as Error).message };
  } finally {
    clearTimeout(timer);
  }
}

// بيبعت الإيميلين. بيرجّع نتيجة كل واحد للتسجيل، ومش بيرمي أي استثناء.
export async function sendOrderEmails(order: PlacedOrder): Promise<{ owner: SendResult; customer?: SendResult }> {
  try {
    // الاتنين مع بعض، عشان الطلب مايستناش ضعف الوقت
    const [owner, customer] = await Promise.all([
      post(ownerMail(order)),
      order.customer.email ? post(customerMail(order)) : Promise.resolve(undefined),
    ]);
    return { owner, customer };
  } catch (e) {
    console.error("order emails failed:", (e as Error).message);
    return { owner: { ok: false, error: (e as Error).message } };
  }
}
