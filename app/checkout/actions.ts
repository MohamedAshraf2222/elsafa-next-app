"use server";
// تسجيل الطلب: الأسعار والإجمالي بيتحسبوا هنا من قاعدة البيانات، مش من المتصفح.
import { headers } from "next/headers";
import { adminClient, serviceConfigured } from "../lib/supabase-server";
import { GOVERNORATES, PAYMENT_METHODS, shippingFor, type PaymentKey } from "../lib/shop-config";
import { parsePrice } from "../lib/utils";
import { blocked, hit } from "../lib/rate-limit";
import type { CreateOrderInput, CreateOrderResult, OrderItem, PlacedOrder } from "../lib/order";

const fail = (error: string, code?: "total_changed" | "unavailable"): CreateOrderResult => ({ ok: false, error, code });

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
  const address = String(input?.customer?.address ?? "").trim();
  const notes = String(input?.notes ?? "").trim();
  const payment = String(input?.payment ?? "");

  if (name.length < 2 || name.length > 80) return fail("اكتب الاسم صح");
  if (phone.length < 10 || phone.length > 15) return fail("رقم التليفون مش صحيح");
  if (!(GOVERNORATES as readonly string[]).includes(gov)) return fail("اختار المحافظة");
  if (address.length < 1) return fail("اكتب عنوان التوصيل");
  if (notes.length > 600) return fail("الملاحظات طويلة أوي");
  if (!(payment in PAYMENT_METHODS)) return fail("اختار طريقة الدفع");

  // الكميات بس اللي بتيجي من المتصفح. بنضّم أي تكرار وبنحدّ الكمية بـ 99.
  const merged = new Map<number, number>();
  for (const it of (input?.items ?? []).slice(0, 60)) {
    const id = Number(it?.id);
    if (!Number.isInteger(id) || id <= 0) continue;
    const qty = Math.min(99, Math.max(1, Math.floor(Number(it?.qty) || 1)));
    merged.set(id, Math.min(99, (merged.get(id) ?? 0) + qty));
  }
  if (merged.size === 0) return fail("السلة فاضية");

  const sb = adminClient();
  const { data, error } = await sb.from("products").select("id, description, price").in("id", [...merged.keys()]);
  if (error) return fail("مقدرناش نقرا المنتجات. ابعت طلبك على واتساب.", "unavailable");

  type ProdRow = { id: number; description: string; price: number | string };
  const byId = new Map<number, ProdRow>();
  for (const r of (data ?? []) as ProdRow[]) byId.set(Number(r.id), r);

  const items: OrderItem[] = [];
  for (const [id, qty] of merged) {
    const row = byId.get(id);
    if (!row) return fail("في منتج اتشال من الكتالوج. راجع السلة.", "total_changed");
    const price = parsePrice(row.price);
    // منتج من غير سعر: منسجّلوش ببلاش، بنقول للعميل يكلمنا
    if (!Number.isFinite(price) || price <= 0) return fail("في منتج سعره لسه مش متحدد. كلمنا على واتساب.", "unavailable");
    items.push({ id, name: String(row.description).split("|")[0].trim().slice(0, 160), qty, price });
  }

  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const expected = Number(input?.expectedSubtotal);
  if (!Number.isFinite(expected) || Math.abs(expected - subtotal) > 0.5) {
    return fail(`الأسعار اتغيرت. راجع السلة الأول (إجمالي المنتجات دلوقتي ${subtotal.toLocaleString("en-US")} ج.م).`, "total_changed");
  }

  const shipping = shippingFor(gov);
  const total = subtotal + (shipping ?? 0);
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
    })
    .select("id, number, created_at")
    .single();

  if (insErr || !row) return fail("مقدرناش نسجل الطلب. ابعتّه على واتساب وهنظبطه من عندنا.", "unavailable");

  const order: PlacedOrder = {
    id: Number(row.id),
    number: String(row.number),
    createdAt: String(row.created_at),
    customer: { name, phone, gov, address },
    items,
    subtotal,
    shipping,
    total,
    payment: payment as PaymentKey,
  };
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
