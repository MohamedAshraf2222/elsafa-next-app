import { Suspense } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { can, getSession } from "../../_auth";
import { adminClient, adminConfigured } from "../../../lib/supabase-server";
import AdminLogin from "../../AdminLogin";
import NoAccess from "../../NoAccess";
import { PageHeader } from "../../ui";
import { sourceLabel } from "../../../lib/source";
import { deleteSpendForm, saveSpendForm } from "./actions";

export const metadata = { title: "مصاريف الحملات - لوحة التحكم", robots: { index: false, follow: false } };

const RANGES: [string, string, number | null][] = [["30", "آخر 30 يوم", 30], ["90", "آخر 90 يوم", 90], ["all", "الكل", null]];
const money = (n: number) => Math.round(n).toLocaleString("en-US") + " ج.م";
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });

type Spend = { id: number; day: string; campaign: string; channel: string; spend: number; note: string | null; updated_by: string | null };
type OrderSrc = { utm_source: string | null; utm_medium: string | null; utm_campaign: string | null; referrer: string | null; total: number; status: string; created_at: string };

async function Gate({ searchParams }: { searchParams: Promise<{ range?: string; saved?: string; err?: string }> }) {
  const session = await getSession();
  if (!session) return <AdminLogin />;
  if (!can(session, "owner")) return <NoAccess />;
  if (!adminConfigured) return <p className="adm-card p-6 text-center">Supabase مش متضبط.</p>;

  const sp = await searchParams;
  const range = RANGES.find((r) => r[0] === (sp.range ?? "30")) ?? RANGES[0];
  const sb = adminClient();
  const since = range[2] ? new Date(Date.now() - range[2] * 864e5).toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" }) : null;

  let spendQ = sb.from("campaign_spend").select("*").order("day", { ascending: false }).limit(500);
  if (since) spendQ = spendQ.gte("day", since);
  let ordersQ = sb.from("orders").select("utm_source, utm_medium, utm_campaign, referrer, total, status, created_at").order("created_at", { ascending: false }).limit(2000);
  if (range[2]) ordersQ = ordersQ.gte("created_at", new Date(Date.now() - range[2] * 864e5).toISOString());

  const [spendRes, ordersRes] = await Promise.all([spendQ, ordersQ]);
  const setupNeeded = !!spendRes.error;

  const spends = (spendRes.data ?? []) as Spend[];
  const orders = ((ordersRes.data ?? []) as OrderSrc[]).filter((o) => o.status !== "cancelled");

  type Row = { name: string; spend: number; orders: number; revenue: number; channels: string[] };
  const rows = new Map<string, Row>();
  const key = (s: string | null | undefined) => (s ?? "").trim().toLowerCase();
  for (const s of spends) {
    const k = key(s.campaign) || "بدون حملة";
    const r = rows.get(k) ?? { name: s.campaign || "بدون حملة", spend: 0, orders: 0, revenue: 0, channels: [] };
    r.spend += Number(s.spend);
    if (s.channel && !r.channels.includes(s.channel)) r.channels.push(s.channel);
    rows.set(k, r);
  }
  for (const o of orders) {
    const label = sourceLabel(o);
    const k = key(o.utm_campaign) || key(label);
    const r = rows.get(k) ?? { name: label, spend: 0, orders: 0, revenue: 0, channels: [] };
    r.orders += 1;
    r.revenue += Number(o.total);
    rows.set(k, r);
  }
  const list = [...rows.values()].sort((a, b) => b.spend - a.spend || b.orders - a.orders);
  const totalSpend = list.reduce((s, r) => s + r.spend, 0);
  const totalOrders = orders.length;

  const field = "adm-field mt-1";
  const label = "text-[11.5px] font-semibold text-gray-500";

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="مصاريف الحملات"
        sub="اكتب مصاريف كل حملة بإيدك، والنظام يحسب تكلفة الطلب لوحده."
        actions={
          <div className="flex flex-wrap gap-2">
            {RANGES.map(([k, l]) => <Link key={k} href={"/admin/sales/campaigns?range=" + k} className={"adm-chip " + (range[0] === k ? "adm-chip-on" : "")}>{l}</Link>)}
          </div>
        }
      />

      {sp.saved && <div className="mb-4 rounded-[10px] border border-emerald-200 bg-emerald-50 p-3 text-[13px] text-emerald-900">اتسجل.</div>}
      {sp.err && <div className="mb-4 rounded-[10px] border border-red-200 bg-red-50 p-3 text-[13px] text-red-800">{sp.err}</div>}
      {setupNeeded && (
        <div className="mb-4 rounded-[10px] border border-amber-200 bg-amber-50 p-3 text-[13px] text-amber-900">
          شغّل ملف supabase-order-source.sql في Supabase الأول عشان جدول المصاريف وأعمدة مصدر الطلب يشتغلوا.
        </div>
      )}

      <form action={saveSpendForm} className="adm-card mb-4 grid gap-3 p-5 md:grid-cols-5">
        <label className="flex flex-col">
          <span className={label}>التاريخ</span>
          <input type="date" name="day" defaultValue={today()} required className={field} dir="ltr" />
        </label>
        <label className="flex flex-col">
          <span className={label}>الحملة</span>
          <input name="campaign" placeholder="مثال: عرض الشتاء" className={field} list="campaigns-seen" />
          <datalist id="campaigns-seen">
            {list.filter((r) => r.orders > 0).map((r) => <option key={r.name} value={r.name} />)}
          </datalist>
        </label>
        <label className="flex flex-col">
          <span className={label}>القناة</span>
          <input name="channel" placeholder="فيسبوك / إنستجرام / جوجل" className={field} />
        </label>
        <label className="flex flex-col">
          <span className={label}>المبلغ (ج.م)</span>
          <input name="spend" inputMode="decimal" required placeholder="300" className={field + " adm-num"} />
        </label>
        <div className="flex items-end">
          <button className="adm-btn adm-btn-primary w-full" type="submit">سجّل المصاريف</button>
        </div>
      </form>

      <div className="adm-card overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b border-[color:var(--line)] text-[11.5px] text-gray-500">
              <th className="px-4 py-2.5 text-right font-semibold">الحملة</th>
              <th className="px-3 py-2.5 text-right font-semibold">المصاريف</th>
              <th className="px-3 py-2.5 text-right font-semibold">الطلبات</th>
              <th className="px-3 py-2.5 text-right font-semibold">الإيراد</th>
              <th className="px-3 py-2.5 text-right font-semibold">تكلفة الطلب</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">لسه مفيش بيانات. سجّل مصاريف حملة فوق، أو استنى أول طلب.</td></tr>}
            {list.map((r) => (
              <tr key={r.name} className="border-b border-[color:var(--line)] last:border-0">
                <td className="px-4 py-2.5">
                  <span className="font-semibold text-gray-800">{r.name}</span>
                  {r.channels.length > 0 && <span className="mr-2 text-[11px] text-gray-500">({r.channels.join("، ")})</span>}
                </td>
                <td className="px-3 py-2.5 tabular-nums">{r.spend ? money(r.spend) : "—"}</td>
                <td className="px-3 py-2.5 tabular-nums">{r.orders}</td>
                <td className="px-3 py-2.5 tabular-nums">{r.revenue ? money(r.revenue) : "—"}</td>
                <td className="px-3 py-2.5 font-semibold tabular-nums" style={{ color: "var(--forest)" }}>
                  {r.spend && r.orders ? money(r.spend / r.orders) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-3">
        <div className="adm-card p-4"><div className="text-[12px] text-gray-500">إجمالي المصاريف</div><div className="mt-1 text-xl font-extrabold tabular-nums">{money(totalSpend)}</div></div>
        <div className="adm-card p-4"><div className="text-[12px] text-gray-500">عدد الطلبات في الفترة</div><div className="mt-1 text-xl font-extrabold tabular-nums">{totalOrders}</div></div>
        <div className="adm-card p-4"><div className="text-[12px] text-gray-500">تكلفة الطلب (الكلي)</div><div className="mt-1 text-xl font-extrabold tabular-nums">{totalSpend && totalOrders ? money(totalSpend / totalOrders) : "—"}</div></div>
      </div>

      <div className="adm-card mt-4">
        <h2 className="border-b border-[color:var(--line)] px-5 py-3 text-[14px] font-extrabold text-gray-800">المصاريف المسجلة ({spends.length})</h2>
        {spends.length === 0 ? (
          <p className="px-5 py-8 text-center text-[13px] text-gray-500">مفيش مصاريف مسجلة في الفترة دي.</p>
        ) : (
          <ul className="divide-y divide-[color:var(--line)]">
            {spends.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-2.5 text-[13px]">
                <span className="tabular-nums text-gray-500">{s.day}</span>
                <span className="font-semibold text-gray-800">{s.campaign || "بدون حملة"}</span>
                {s.channel && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-600">{s.channel}</span>}
                <span className="tabular-nums font-semibold">{money(Number(s.spend))}</span>
                {s.note && <span className="text-gray-500">— {s.note}</span>}
                <form action={deleteSpendForm} className="mr-auto">
                  <input type="hidden" name="id" value={s.id} />
                  <button className="adm-icon-btn adm-icon-btn-danger" aria-label="حذف" title="حذف"><Trash2 size={16} /></button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function CampaignsPage({ searchParams }: { searchParams: Promise<{ range?: string; saved?: string; err?: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto h-64 max-w-5xl animate-pulse rounded-2xl bg-gray-200" />}>
      <Gate searchParams={searchParams} />
    </Suspense>
  );
}
