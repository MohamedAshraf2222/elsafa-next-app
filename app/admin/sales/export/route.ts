import { can, getSession } from "../../../lib/admin-auth";
import { adminClient, serviceConfigured } from "../../../lib/supabase-server";
import { PAY_LABEL, STATUS_LABEL } from "../../../lib/audit";
import { sourceLabel } from "../../../lib/source";

// تنزيل الطلبات كـ CSV بيفتح في Excel بالعربي من غير أي إعداد. مفيش مكتبات: بنكتب الملف بنفسنا.

type OrderRow = {
  number: string | null;
  created_at: string;
  customer_name: string | null;
  customer_phone: string | null;
  governorate: string | null;
  address: string | null;
  notes: string | null;
  items: { id: number; name: string; qty: number; price: number }[] | null;
  subtotal: number | null;
  shipping: number | null;
  total: number | null;
  payment_method: string | null;
  status: string | null;
  whatsapp_sent_at: string | null;
  utm_source: string | null;
  utm_campaign: string | null;
  referrer: string | null;
};

const RANGES: Record<string, number | null> = { "1": 1, "7": 7, "30": 30, "90": 90, all: null };

const cell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  return '"' + s.replace(/"/g, '""') + '"';
};

const cairoDate = (d: string) => new Date(d).toLocaleString("ar-EG-u-nu-latn", { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Cairo" });

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || !can(session, "owner")) return new Response("غير مصرح", { status: 403 });
  if (!serviceConfigured) return new Response("Supabase مش متضبط", { status: 500 });

  const rangeKey = new URL(req.url).searchParams.get("range") ?? "30";
  const days = RANGES[rangeKey] ?? 30;

  let q = adminClient()
    .from("orders")
    .select("number, created_at, customer_name, customer_phone, governorate, address, notes, items, subtotal, shipping, total, payment_method, status, whatsapp_sent_at, utm_source, utm_campaign, referrer")
    .order("created_at", { ascending: false })
    .limit(5000);
  if (days) q = q.gte("created_at", new Date(Date.now() - days * 864e5).toISOString());

  const { data, error } = await q;
  if (error) return new Response("مقدرناش نقرا الطلبات: " + error.message, { status: 500 });
  const rows = (data ?? []) as OrderRow[];

  const head = ["رقم الطلب", "التاريخ", "الاسم", "التليفون", "المحافظة", "العنوان", "المنتجات", "عدد القطع", "الإجمالي", "الشحن", "طريقة الدفع", "الحالة", "اتبعتت واتساب", "المصدر", "الحملة", "ملاحظات"];
  const lines = [head.map(cell).join(",")];
  for (const o of rows) {
    const items = o.items ?? [];
    const pieces = items.reduce((s, i) => s + Number(i.qty ?? 0), 0);
    const names = items.map((i) => (i.name ?? "") + " × " + i.qty).join(" | ");
    lines.push([
      o.number, cairoDate(o.created_at), o.customer_name, o.customer_phone, o.governorate, o.address,
      names, pieces, o.total, o.shipping,
      PAY_LABEL[o.payment_method ?? ""] ?? o.payment_method,
      STATUS_LABEL[o.status ?? ""] ?? o.status,
      o.whatsapp_sent_at ? "أيوه" : "لأ",
      sourceLabel(o), o.utm_campaign, o.notes,
    ].map(cell).join(","));
  }

  const body = "\uFEFF" + lines.join("\r\n") + "\r\n";
  const stamp = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });
  return new Response(body, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="elsafa-orders-' + stamp + '.csv"',
      "cache-control": "no-store",
    },
  });
}
