import type { Session } from "./admin-auth";
import { adminClient, serviceConfigured } from "./supabase-server";

// سجل التغييرات: كل عملية كتابة في لوحة التحكم بتتسجل بمين عملها وإمتى وقبل/بعد.
// القاعدة: الإضافة بس — مفيش أي تعديل أو مسح على admin_audit من الكود.
export type AuditEntity = "product" | "bundle" | "order" | "user" | "price_batch" | "telegram_post" | "auth" | "campaign" | "coupon";

export type AuditEntry = {
  action: string;
  entity: AuditEntity;
  entityId?: string | number | null;
  summary?: string;
  before?: unknown;
  after?: unknown;
};

// التسجيل مايفشّلش العملية نفسها أبداً: أي خطأ بيتكتب في اللوج وبس.
export async function logAudit(session: Session | null, entry: AuditEntry): Promise<void> {
  if (!serviceConfigured) return;
  try {
    const { error } = await adminClient().from("admin_audit").insert({
      actor_uid: session?.uid ?? null,
      actor_name: session?.name ?? null,
      actor_role: session?.role ?? null,
      action: entry.action,
      entity: entry.entity,
      entity_id: entry.entityId === null || entry.entityId === undefined ? null : String(entry.entityId),
      summary: entry.summary ?? null,
      before: entry.before ?? null,
      after: entry.after ?? null,
    });
    if (error) console.error("admin_audit insert failed:", error.message);
  } catch (e) {
    console.error("admin_audit insert threw:", (e as Error).message);
  }
}

export const ACTION_LABEL: Record<string, string> = {
  "product.create": "أضاف منتج",
  "product.update": "عدّل منتج",
  "product.delete": "مسح منتج",
  "product.cost": "عدّل تكلفة منتج",
  "product.section": "غيّر أقسام منتج",
  "product.old_price": "عدّل السعر قبل التخفيض",
  "products.order": "رتّب المنتجات",
  "prices.adjust": "عدّل كل الأسعار بنسبة",
  "prices.undo": "رجّع آخر تعديل أسعار",
  "bundle.create": "أضاف عرض",
  "bundle.update": "عدّل عرض",
  "bundle.delete": "مسح عرض",
  "order.status": "غيّر حالة طلب",
  "order.sent": "علّم طلب إنه اتبعت واتساب",
  "order.delete": "مسح طلب",
  "user.create": "أضاف مشرف",
  "user.name": "غيّر اسم مشرف",
  "user.active": "فعّل أو وقف مشرف",
  "user.role": "غيّر صلاحية مشرف",
  "user.password": "غيّر باسورد مشرف",
  "user.delete": "مسح مشرف",
  "telegram.approve": "وافق على منشور تليجرام وحوّله لمنتج",
  "telegram.reject": "رفض منشور تليجرام",
  "auth.login": "دخل لوحة التحكم",
  "auth.logout": "خرج من لوحة التحكم",
  "spend.save": "سجّل مصاريف حملة",
  "spend.delete": "مسح مصاريف حملة",
  "coupon.create": "أضاف كوبون",
  "coupon.update": "عدّل كوبون",
  "coupon.toggle": "شغّل أو وقف كوبون",
  "coupon.delete": "مسح كوبون",
};

export const ENTITY_LABEL: Record<string, string> = {
  product: "منتج",
  bundle: "عرض",
  order: "طلب",
  user: "مشرف",
  price_batch: "دفعة أسعار",
  telegram_post: "منشور تليجرام",
  auth: "دخول",
  campaign: "حملة",
  coupon: "كوبون",
};

export const FIELD_LABEL: Record<string, string> = {
  price: "السعر",
  old_price: "قبل التخفيض",
  cost: "التكلفة",
  category: "القسم",
  description: "الاسم / الوصف",
  tags: "أقسام الرئيسية",
  available: "متاح للبيع",
  images: "الصور",
  title: "العنوان",
  active: "معروض",
  product_items: "منتجات العرض",
  items: "ملاحظات العرض",
  status: "الحالة",
  whatsapp_sent_at: "اتبعتت واتساب",
  number: "رقم الطلب",
  total: "الإجمالي",
  payment_method: "طريقة الدفع",
  governorate: "المحافظة",
  name: "الاسم",
  identifier: "البريد / الرقم",
  role: "الصلاحية",
  password: "الباسورد",
  count: "العدد",
  pct: "النسبة",
  round_to: "تقريب لـ",
  lines: "المنتجات",
  posts: "منشورات",
  product_id: "رقم المنتج",
  qty: "الكمية",
  pieces: "عدد القطع",
  id: "رقم",
  from: "من",
  to: "إلى",
  batch_id: "رقم الدفعة",
  price_after: "السعر بعد",
  price_before: "السعر قبل",
  campaign: "الحملة",
  channel: "القناة",
  spend: "المصاريف",
  code: "الكود",
  kind: "النوع",
  value: "القيمة",
  min_total: "أقل إجمالي",
  max_uses: "أقصى استخدام",
  used_count: "مرات الاستخدام",
  expires_at: "ينتهي في",
  day: "اليوم",
  note: "ملاحظة",
};

export const PAY_LABEL: Record<string, string> = {
  cod: "كاش عند الاستلام",
  instapay: "إنستاباي",
  vodafone: "فودافون كاش",
};

export const STATUS_LABEL: Record<string, string> = {
  new: "جديد",
  confirmed: "متأكد",
  shipped: "اتشحن",
  delivered: "اتسلّم",
  cancelled: "ملغي",
  owner: "مالك",
  editor: "محرر",
};

// عرض القيمة بشكل مقروء بدل JSON خام
export function fmtValue(key: string, v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "boolean") return v ? "نعم" : "لا";
  if (typeof v === "number") return v.toLocaleString("en-US");
  if (typeof v === "string") {
    if (key === "status" && STATUS_LABEL[v]) return STATUS_LABEL[v];
    if (key === "role" && STATUS_LABEL[v]) return STATUS_LABEL[v];
    if (key === "payment_method" && PAY_LABEL[v]) return PAY_LABEL[v];
    if (/^\d{4}-\d{2}-\d{2}T/.test(v)) {
      return new Date(v).toLocaleString("ar-EG-u-nu-latn", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" });
    }
    return v.length > 90 ? v.slice(0, 90) + "…" : v;
  }
  if (Array.isArray(v)) {
    if (key === "images") return v.length ? v.length + " صورة" : "مفيش صور";
    if (key === "product_items") return v.length + " منتج";
    if (v.length === 0) return "—";
    const parts = v.slice(0, 4).map((x) => {
      if (x && typeof x === "object") {
        const o = x as Record<string, unknown>;
        if ("qty" in o && "id" in o) return "#" + String(o.id) + " × " + String(o.qty);
        return Object.values(o).slice(0, 2).join(" / ");
      }
      return String(x);
    });
    return parts.join("، ") + (v.length > 4 ? " و" + (v.length - 4) + " كمان" : "");
  }
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    const keys = Object.keys(o).slice(0, 3);
    return keys.map((k) => (FIELD_LABEL[k] ?? k) + ": " + fmtValue(k, o[k])).join(" · ");
  }
  return String(v);
}

export type Change = { key: string; label: string; from: string; to: string };

// الفروق بين قبل وبعد: بس الحقول اللي اتغيرت فعلاً
export function diffFields(before: unknown, after: unknown, limit = 8): { changes: Change[]; more: number } {
  const b = (before && typeof before === "object" ? before : {}) as Record<string, unknown>;
  const a = (after && typeof after === "object" ? after : {}) as Record<string, unknown>;
  const keys = Array.from(new Set([...Object.keys(b), ...Object.keys(a)]));
  const changes: Change[] = [];
  for (const k of keys) {
    const bv = b[k];
    const av = a[k];
    const same = JSON.stringify(bv ?? null) === JSON.stringify(av ?? null);
    if (same) continue;
    changes.push({ key: k, label: FIELD_LABEL[k] ?? k, from: fmtValue(k, bv), to: fmtValue(k, av) });
  }
  return { changes: changes.slice(0, limit), more: Math.max(0, changes.length - limit) };
}

// بداية اليوم وينتهي بتوقيت القاهرة (عشان الفلتر بالتاريخ يبقى مظبوط)
export function cairoDayStart(ymd: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  let t = Date.UTC(y, mo - 1, d);
  for (let i = 0; i < 2; i++) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Africa/Cairo", hour12: false,
      year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).formatToParts(new Date(t));
    const get = (k: string) => Number(parts.find((p) => p.type === k)?.value ?? 0);
    const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute"), get("second"));
    t += Date.UTC(y, mo - 1, d) - asUtc;
  }
  return new Date(t).toISOString();
}
