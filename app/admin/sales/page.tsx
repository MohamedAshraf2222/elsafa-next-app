import { Suspense } from "react";
import Link from "next/link";
import { can, getSession } from "../../lib/admin-auth";
import { adminClient, serviceConfigured } from "../../lib/supabase-server";
import { getProducts } from "../../lib/products";
import AdminLogin from "../AdminLogin";
import NoAccess from "../NoAccess";
import { PageHeader } from "../ui";
import OrdersTable, { type OrderRow } from "./OrdersTable";
import { sourceLabel } from "../../lib/source";

export const metadata = { title: "المبيعات", robots: { index: false, follow: false } };

const RANGES: [string, string, number | null][] = [["1", "آخر 24 ساعة", 1], ["7", "آخر 7 أيام", 7], ["30", "آخر 30 يوم", 30], ["90", "آخر 90 يوم", 90], ["all", "الكل", null]];
const money = (n: number) => `${Math.round(n).toLocaleString("en-US")} ج.م`;
const day = (d: string | Date) => new Date(d).toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });

function Kpi({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div className="adm-card p-5">
      <div className="text-[13px] font-semibold text-gray-500">{label}</div>
      <div className={`mt-1 text-2xl font-extrabold tabular-nums ${tone ?? "text-gray-800"}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-gray-500">{sub}</div>}
    </div>
  );
}

function Bars({ rows, fmt = (n: number) => String(n) }: { rows: { label: string; value: number }[]; fmt?: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label} className="text-[13px]">
          <div className="flex justify-between gap-3"><span className="line-clamp-1 text-gray-700">{r.label}</span><span className="shrink-0 font-semibold tabular-nums">{fmt(r.value)}</span></div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: "var(--forest)" }} /></div>
        </li>
      ))}
    </ul>
  );
}

async function Gate({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const session = await getSession();
  if (!session) return <AdminLogin />;
  if (!can(session, "owner")) return <NoAccess />;
  if (!serviceConfigured) return <p className="adm-card p-6 text-center">Supabase مش متضبط.</p>;

  const rangeKey = (await searchParams).range ?? "30";
  const range = RANGES.find((r) => r[0] === rangeKey) ?? RANGES[2];
  let q = adminClient().from("orders").select("*").order("created_at", { ascending: false }).limit(2000);
  if (range[2]) q = q.gte("created_at", new Date(Date.now() - range[2] * 864e5).toISOString());
  const { data, error } = await q;
  if (error) return <p className="adm-card p-6 text-center text-red-700">{error.message}. شغّل ملف supabase-admin-orders.sql في Supabase الأول.</p>;
  const orders = (data ?? []) as OrderRow[];
  const products = await getProducts();
  const catOf = new Map(products.map((p) => [p.id, p.category]));

  const valid = orders.filter((o) => o.status !== "cancelled");
  const revenue = valid.reduce((s, o) => s + Number(o.total), 0);
  const sent = valid.filter((o) => o.whatsapp_sent_at).length;
  const unsent = valid.length - sent;

  const sold = new Map<number, { name: string; qty: number; revenue: number }>();
  const byCat = new Map<string, number>();
  const byDay = new Map<string, number>();
  for (const o of valid) {
    byDay.set(day(o.created_at), (byDay.get(day(o.created_at)) ?? 0) + Number(o.total));
    for (const it of o.items) {
      const e = sold.get(it.id) ?? { name: it.name, qty: 0, revenue: 0 };
      e.qty += it.qty; e.revenue += it.qty * it.price; sold.set(it.id, e);
      const c = catOf.get(it.id) ?? "غير مصنّف";
      byCat.set(c, (byCat.get(c) ?? 0) + it.qty * it.price);
    }
  }
  // المصادر: الحملة أو القناة أو موقع الإحالة اللي جت منه الفاتورة
  const bySource = new Map<string, { count: number; revenue: number }>();
  for (const o of valid) {
    const k = sourceLabel(o);
    const e = bySource.get(k) ?? { count: 0, revenue: 0 };
    e.count += 1; e.revenue += Number(o.total);
    bySource.set(k, e);
  }
  const best = [...sold.values()].sort((a, b) => b.qty - a.qty).slice(0, 10);
  const nonSellers = products.filter((p) => !sold.has(p.id));
  const days: { label: string; value: number }[] = [];
  const nDays = Math.min(range[2] ?? 14, 14);
  for (let i = nDays - 1; i >= 0; i--) { const k = day(new Date(Date.now() - i * 864e5)); days.push({ label: k.slice(5), value: byDay.get(k) ?? 0 }); }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="المبيعات"
        sub="الفواتير اللي اتعملت من الموقع من وقت تفعيل النظام ده."
        actions={
          <div className="flex flex-wrap gap-2">
            {RANGES.map(([k, l]) => <Link key={k} href={`/admin/sales?range=${k}`} className={`adm-chip ${range[0] === k ? "adm-chip-on" : ""}`}>{l}</Link>)}
            <a href={`/admin/sales/export?range=${range[0]}`} className="adm-btn adm-btn-ghost adm-btn-sm">نزّل Excel / CSV</a>
          </div>
        }
      />

      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Kpi label="عدد الفواتير" value={String(orders.length)} sub={`${orders.length - valid.length} ملغية`} />
          <Kpi label="إجمالي المبيعات" value={money(revenue)} sub="من غير الملغية" />
          <Kpi label="متوسط الفاتورة" value={valid.length ? money(revenue / valid.length) : "—"} />
          <Kpi label="اتبعتت على واتساب" value={`${sent} / ${valid.length}`} sub={valid.length ? `${Math.round((sent / valid.length) * 100)}%` : ""} tone="text-emerald-700" />
        </div>

        {unsent > 0 && (
          <div className="rounded-[10px] border border-amber-200 bg-amber-50 p-3 text-[13px] text-amber-900">
            فيه <b>{unsent}</b> فاتورة العميل عملها ولسه ما ضغطش إرسال على واتساب. اتابعهم من تبويب «ما اتبعتتش واتساب» تحت.
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          <section className="adm-card p-5">
            <h2 className="mb-3 text-[15px] font-extrabold text-gray-800">المبيعات اليومية (آخر {nDays} يوم)</h2>
            <Bars rows={days} fmt={money} />
          </section>
          <section className="adm-card p-5">
            <h2 className="mb-3 text-[15px] font-extrabold text-gray-800">المبيعات حسب القسم</h2>
            {byCat.size ? <Bars rows={[...byCat].sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }))} fmt={money} /> : <p className="text-[13px] text-gray-500">لسه مفيش مبيعات.</p>}
          </section>
          <section className="adm-card p-5">
            <h2 className="mb-3 text-[15px] font-extrabold text-gray-800">الأكتر مبيعاً (بالقطع)</h2>
            {best.length ? <Bars rows={best.map((b) => ({ label: b.name, value: b.qty }))} /> : <p className="text-[13px] text-gray-500">لسه مفيش مبيعات.</p>}
          </section>
          <section className="adm-card p-5">
            <h2 className="mb-1 text-[15px] font-extrabold text-gray-800">منتجات ما اتباعتش في الفترة دي ({nonSellers.length})</h2>
            <p className="mb-3 text-xs text-gray-500">لو الفترة قصيرة أو النظام جديد، أغلب المنتجات هتظهر هنا. الأدق تستخدم 90 يوم أو أكتر.</p>
            <ul className="max-h-72 space-y-1 overflow-auto text-[13px]">
              {nonSellers.slice(0, 40).map((p) => <li key={p.id} className="flex justify-between gap-3"><Link className="line-clamp-1 hover:underline" href={`/product/${p.id}`}>{p.description.split("|")[0]}</Link><span className="shrink-0 text-gray-500">{p.category}</span></li>)}
            </ul>
            {nonSellers.length > 40 && <p className="mt-2 text-xs text-gray-500">وغيرهم {nonSellers.length - 40}.</p>}
          </section>
        </div>

        <section className="adm-card p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[15px] font-extrabold text-gray-800">الطلبات جاية من فين</h2>
            <Link href="/admin/sales/campaigns" className="adm-btn adm-btn-ghost adm-btn-sm">مصاريف الحملات وتكلفة الطلب</Link>
          </div>
          {bySource.size ? (
            <div className="grid gap-4 md:grid-cols-2">
              <Bars rows={[...bySource].sort((a, b) => b[1].count - a[1].count).map(([label, v]) => ({ label, value: v.count }))} />
              <ul className="space-y-1 text-[12.5px] text-gray-600">
                {[...bySource].sort((a, b) => b[1].revenue - a[1].revenue).map(([label, v]) => (
                  <li key={label} className="flex justify-between gap-3"><span className="line-clamp-1">{label}</span><span className="shrink-0 font-semibold tabular-nums">{money(v.revenue)}</span></li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-[13px] text-gray-500">لسه مفيش طلبات في الفترة دي.</p>
          )}
        </section>

        <OrdersTable orders={orders.slice(0, 200)} />
        {orders.length > 200 && <p className="text-center text-xs text-gray-500">معروض آخر 200 فاتورة من {orders.length}.</p>}
      </div>
    </div>
  );
}

export default function SalesPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto h-64 max-w-6xl animate-pulse rounded-2xl bg-gray-200" />}>
      <Gate searchParams={searchParams} />
    </Suspense>
  );
}
