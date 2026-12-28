"use server";
// تسجيل الطلب: الأسعار والإجمالي بيتحسبوا هنا من قاعدة البيانات، مش من المتصفح.
import { cookies, headers } from "next/headers";
import { after } from "next/server";
import { adminClient, serviceConfigured } from "../lib/supabase-server";
import { areasOf, GOVERNORATES, needsArea, PAYMENT_METHODS, shippingFor, type PaymentKey } from "../lib/shop-config";
import { parsePrice } from "../lib/utils";
import { blocked, hit } from "../lib/rate-limit";
import type { CreateOrderInput, CreateOrderResult, OrderItem, PlacedOrder } from "../lib/order";
import { sendOrderEmails } from "../lib/order-email";
import { SOURCE_COOKIE, parseSource } from "../lib/source";

const fail = (error: string, code?: "total_changed" | "unavailable" | "coupon"): CreateOrderResult => ({ ok: false, error, code });

// أرقام عربية -> لاتينية، وبعدين أرقام بس
const digits = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g, "");

// حد بسيط ضد التكرار (8 طلبات كل 10 دقايق من نفس الـ IP). مش حماية أمنية، بس بيمنع العبث بالسيرفر.
const MAX_PER_WINDOW = 8;
const WINDOW_MS = 10 * 60 * 1000;

export async function createOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
  // أي خطأ غير متوقع بيتسجل في التيرمنال وبيرجع رسالة مفهومة، مش استثناء يخلّي العميل يشوف شاشة فاضية
  try {
    return await placeOrder(input);
  } catch (e) {
    console.error("createOrder failed", e);
    return fail("مقدرناش نسجل الطلب. ابعتّه على واتساب وهنظبطه من عندنا.", "unavailable");
  }
}

async function placeOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
  if (!serviceConfigured) return fail("تسجيل الطلبات مش متاح دلوقتي. ابعت طلبك على واتساب.", "unavailable");

  const h = await headers();
  const ip = h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const key = `order|${ip}`;
  if (blocked(key, MAX_PER_WINDOW)) return fail("بعته كتير قوي. استنى شوية أو ابعت طلبك على واتساب.", "unavailable");
  hit(key, WINDOW_MS);

  const name = String(input?.customer?.name ?? "").trim();
  const phone = digits(String(input?.customer?.phone ?? ""));
  const gov = String(input?.customer?.gov ?? "").trim();
  const area = String(input?.customer?.area ?? "").trim().slice(0, 80);
  const address = String(input?.customer?.address ?? "").trim();
  const email = String(input?.customer?.email ?? "").trim().slice(0, 120);
  const notes = String(input?.notes ?? "").trim();
  const payment = String(input?.payment ?? "");

  if (name.length < 2 || name.length > 80) return fail("اكتب الاسم صح");
  if (phone.length < 10 || phone.length > 15) return fail("رقم التليفون مش صحيح");
  if (!(GOVERNORATES as readonly string[]).includes(gov)) return fail("اختار المحافظة");
  // المحافظة اللي فيها أكتر من سعر: المنطقة إجبارية، ولازم تكون من مناطقها بالجدول
  if (needsArea(gov) && !area) return fail("اختار المنطقة عشان نحسب الشحن");
  if (area && !areasOf(gov).some((a) => a.area === area)) return fail("المنطقة مش من المحافظة اللي اخترتها. راجع الاختيار.");
  if (address.length < 1) return fail("اكتب عنوان التوصيل");
  // الإيميل اختياري: بنتحقق منه بس لو العميل كتبه — خانة فاضية مش خطأ ومبتوقفش الطلب
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail("الإيميل مش مظبوط. صحّحه أو سيب الخانة فاضية.");
  if (notes.length > 600) return fail("الملاحظات طويلة أوي");
  if (!(payment in PAYMENT_METHODS)) return fail("اختار طريقة الدفع");

  // الكميات بس اللي بتيجي من المتصفح. بنضّم أي تكرار وبنحدّ الكمية بـ 99.
  // الكمية بس هي اللي بتيجي من المتصفح. المفتاح = المنتج + اللون، فنفس المنتج بلونين = سطرين.
  const merged = new Map<string, { id: number; qty: number; color?: string }>();
  for (const it of (input?.items ?? []).slice(0, 60)) {
    const id = Number(it?.id);
    if (!Number.isInteger(id) || id <= 0) continue;
    const color = String(it?.color ?? "").trim().slice(0, 40) || undefined;
    const key = `${id}|${color ?? ""}`;
    const qty = Math.min(99, Math.max(1, Math.floor(Number(it?.qty) || 1)));
    const prev = merged.get(key);
    merged.set(key, { id, color, qty: Math.min(99, (prev?.qty ?? 0) + qty) });
  }
  if (merged.size === 0) return fail("السلة فاضية");

  const sb = adminClient();
  const { data, error } = await sb.from("products").select("id, description, price, available").in("id", [...new Set([...merged.values()].map((m) => m.id))]);
  if (error) return fail("مقدرناش نقرا المنتجات. ابعت طلبك على واتساب.", "unavailable");

  type ProdRow = { id: number; description: string; price: number | string; available?: boolean | null };
  const byId = new Map<number, ProdRow>();
  for (const r of (data ?? []) as ProdRow[]) byId.set(Number(r.id), r);

  const items: OrderItem[] = [];
  for (const { id, qty, color } of merged.values()) {
    const row = byId.get(id);
    if (!row) return fail("في منتج اتشال من الكتالوج. راجع السلة.", "total_changed");
    // منتج مش متاح: بنرفض الطلب من السيرفر، مش من الواجهة بس
    if (row.available === false) return fail("في منتج في السلة مش متاح للبيع دلوقتي. شيله من السلة وحاول تاني.", "unavailable");
    const price = parsePrice(row.price);
    // منتج من غير سعر: منسجّلوش ببلاش، بنقول للعميل يكلمنا
    if (!Number.isFinite(price) || price <= 0) return fail("في منتج سعره لسه مش متحدد. كلمنا على واتساب.", "unavailable");
    items.push({ id, name: String(row.description).split("|")[0].trim().slice(0, 160), qty, price, ...(color ? { color } : {}) });
  }

  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const expected = Number(input?.expectedSubtotal);
  if (!Number.isFinite(expected) || Math.abs(expected - subtotal) > 0.5) {
    return fail(`الأسعار اتغيرت. راجع السلة الأول (إجمالي المنتجات دلوقتي ${subtotal.toLocaleString("en-US")} ج.م).`, "total_changed");
  }

  // السعر بيتحسب هنا من نفس الملف اللي صفحة الشحن بتقرا منه — مفيش رقم بيتاخد من المتصفح
  const shipping = shippingFor(gov, area);

  // كود الخصم: بيتحقق منه على السيرفر، ومفيش أي خصم بيتحسب من المتصفح
  const couponRaw = String(input?.coupon ?? "").trim().slice(0, 40);
  let discount = 0;
  let couponCode: string | null = null;
  if (couponRaw) {
    const { data: cres, error: cerr } = await sb.rpc("check_coupon", { p_code: couponRaw });
    const c = (Array.isArray(cres) ? cres[0] : cres) as { ok?: boolean; reason?: string | null; code?: string; kind?: string; value?: number; min_total?: number } | null;
    if (cerr) return fail("مقدرناش نتحقق من كود الخصم. شيله وحاول تاني.", "coupon");
    if (!c || !c.ok) return fail(c?.reason ?? "كود الخصم مش صالح.", "coupon");
    const min = Number(c.min_total) || 0;
    if (subtotal < min) return fail("الكود ده يشتغل من " + min.toLocaleString("en-US") + " ج.م، وإجمالي منتجاتك " + subtotal.toLocaleString("en-US") + " ج.م.", "coupon");
    discount = c.kind === "percent" ? Math.round((subtotal * (Number(c.value) || 0)) / 100) : Math.min(Number(c.value) || 0, subtotal);
    if (!Number.isFinite(discount) || discount <= 0) return fail("كود الخصم مش صالح.", "coupon");
    discount = Math.min(discount, subtotal);
    couponCode = String(c.code ?? couponRaw);
  }

  const total = Math.max(0, subtotal + (shipping ?? 0) - discount);
  // رقم الفاتورة بيتولّد في قاعدة البيانات (تسلسل يومي) عشان مفيش رقمين يتكرروا
  const { data: row, error: insErr } = await sb
    .from("orders")
    .insert({
      customer_name: name,
      customer_phone: phone,
      governorate: gov,
      address,
      notes: notes || null,
      items,
      subtotal,
      // العمود shipping في الجدول NOT NULL، فبنكتب 0 وبنعلّم "لسه بيتحسب" بالعمود shipping_pending
      shipping: shipping ?? 0,
      shipping_pending: shipping === null,
      total,
      payment_method: payment,
      status: "new",
      coupon_code: couponCode,
      discount,
    })
    .select("id, number, created_at")
    .single();

  if (insErr || !row) return fail("مقدرناش نسجل الطلب. ابعتّه على واتساب وهنظبطه من عندنا.", "unavailable");

  // الإيميل بيتحفظ بعد تسجيل الطلب وبأفضل مجهود — لو العمود customer_email لسه مش موجود، الطلب بيكمل عادي
  if (email) {
    try {
      const { error: mailErr } = await sb.from("orders").update({ customer_email: email }).eq("id", row.id);
      if (mailErr) console.error("order email save failed:", mailErr.message);
    } catch (e) {
      console.error("order email save failed:", (e as Error).message);
    }
  }

  // مصدر الطلب: بيتحفظ بعد تسجيل الطلب وبأفضل مجهود — لو العمود لسه مش موجود الطلب بيكمل عادي
  try {
    const src = parseSource((await cookies()).get(SOURCE_COOKIE)?.value);
    if (src) {
      await sb.from("orders").update({
        utm_source: src.utm_source ?? null,
        utm_medium: src.utm_medium ?? null,
        utm_campaign: src.utm_campaign ?? null,
        referrer: src.referrer ?? null,
        landing_path: src.landing_path ?? null,
        source_at: src.at ?? new Date().toISOString(),
      }).eq("id", row.id);
    }
  } catch (e) {
    console.error("order source save failed:", (e as Error).message);
  }

  // الخصم اتطبق فعلاً: بنزود عدّاد استخدام الكود مرة واحدة
  if (couponCode) {
    try {
      await sb.rpc("claim_coupon", { p_code: couponCode });
    } catch (e) {
      console.error("coupon claim failed:", (e as Error).message);
    }
  }

  const order: PlacedOrder = {
    id: Number(row.id),
    number: String(row.number),
    createdAt: String(row.created_at),
    customer: { name, phone, gov, ...(area ? { area } : {}), address, email: email || undefined },
    items,
    subtotal,
    shipping,
    discount,
    couponCode,
    total,
    payment: payment as PaymentKey,
    notes: notes || undefined,
  };

  // إيميلات الطلب: تأكيد للعميل (لو كتب إيميل) + إشعار للمالك.
  // after() بتشغلها بعد ما الرد يوصل للعميل، فأي تعطيل في Resend مبيأخرش الفاتورة ومبيوقفش الطلب.
  try {
    after(async () => {
      try {
        await sendOrderEmails(order);
      } catch (e) {
        console.error("order emails failed:", (e as Error).message);
      }
    });
  } catch (e) {
    console.error("order emails skipped:", (e as Error).message);
  }

  return { ok: true, order };
}

// بيتنادى لما العميل يفتح رسالة الواتساب (يعني الطلب خرج من الموقع). بيرجّع false لو الصف مش موجود.
export async function markOrderSent(id: number, number: string): Promise<{ ok: boolean }> {
  if (!serviceConfigured || !Number.isInteger(id) || !number) return { ok: false };
  const { error } = await adminClient()
    .from("orders")
    .update({ whatsapp_sent_at: new Date().toISOString() })
    .eq("id", id)
    .eq("number", String(number))
    .is("whatsapp_sent_at", null);
  return { ok: !error };
}

// فحص كود الخصم قبل الطلب (الواجهة بتستخدمه عشان تعرض الخصم قبل ما العميل يكمل)
export async function checkCoupon(code: string, subtotal: number): Promise<{ ok: true; code: string; discount: number } | { ok: false; error: string }> {
  const raw = String(code ?? "").trim().slice(0, 40);
  if (!raw) return { ok: false, error: "اكتب كود الخصم الأول" };
  const sub = Number(subtotal);
  if (!Number.isFinite(sub) || sub <= 0) return { ok: false, error: "السلة فاضية" };
  if (!serviceConfigured) return { ok: false, error: "الخصم مش متاح دلوقتي" };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = "coupon|" + ip;
  if (blocked(key, 40)) return { ok: false, error: "جرّب تاني بعد شوية" };
  hit(key, 60_000);
  const { data, error } = await adminClient().rpc("check_coupon", { p_code: raw });
  const c = (Array.isArray(data) ? data[0] : data) as { ok?: boolean; reason?: string | null; code?: string; kind?: string; value?: number; min_total?: number } | null;
  if (error) return { ok: false, error: "مقدرناش نتحقق من الكود" };
  if (!c || !c.ok) return { ok: false, error: c?.reason ?? "الكود مش صالح" };
  const min = Number(c.min_total) || 0;
  if (sub < min) return { ok: false, error: "الكود ده يشتغل من " + min.toLocaleString("en-US") + " ج.م" };
  const discount = c.kind === "percent" ? Math.round((sub * (Number(c.value) || 0)) / 100) : Math.min(Number(c.value) || 0, sub);
  if (!Number.isFinite(discount) || discount <= 0) return { ok: false, error: "الكود مش صالح" };
  return { ok: true, code: String(c.code ?? raw), discount: Math.min(discount, sub) };
}
