import { Suspense } from "react";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { can, getSession } from "../_auth";
import { adminClient, adminConfigured } from "../../lib/supabase-server";
import AdminLogin from "../AdminLogin";
import NoAccess from "../NoAccess";
import { PageHeader } from "../ui";

export const metadata = { title: "العملاء - لوحة التحكم", robots: { index: false, follow: false } };

const money = (n: number) => Math.round(n).toLocaleString("en-US") + " ج.م";
const day = (d: string) => new Date(d).toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });
const fmtDate = (d: string) => new Date(d).toLocaleDateString("ar-EG-u-nu-latn", { dateStyle: "medium", timeZone: "Africa/Cairo" });
const digits = (s: string | null) => (s ?? "").replace(/[^0-9]/g, "");
const phoneKey = (s: string | null) => {
  const d = digits(s);
  return d.length >= 10 ? d.slice(-10) : d;
};

type OrderRow = { customer_name: string | null; customer_phone: string | null; total: number; status: string; created_at: string };
type Customer = { key: string; name: string; phone: string; orders: number; spent: number; first: string; last: string; daysAgo: number };

const SEGMENTS: [string, string][] = [["all", "كل العملاء"], ["repeat", "اشتروا أكتر من مرة"], ["stale", "ما اشتروش من 60 يوم"], ["top", "أعلى قيمة"]];
const SORTS: [string, string][] = [["spent", "الأعلى قيمة"], ["orders", "الأكتر طلبات"], ["recent", "الأحدث شراءً"], ["old", "الأقدم شراءً"]];

async function Gate({ searchParams }: { searchParams: Promise<{ seg?: string; sort?: string }> }) {
  const session = await getSession();
  if (!session) return <AdminLogin />;
  if (!can(session, "owner")) return <NoAccess />;
  if (!adminConfigured) return <p className="adm-card p-6 text-center">Supabase مش متضبط.</p>;

  const sp = await searchParams;
  const seg = SEGMENTS.some(([k]) => k === (sp.seg ?? "")) ? String(sp.seg) : "all";
  const sort = SORTS.some(([k]) => k === (sp.sort ?? "")) ? String(sp.sort) : "spent";

  const { data, error } = await adminClient()
    .from("orders")
    .select("customer_name, customer_phone, total, status, created_at")
    .order("created_at", { ascending: false })
    .limit(5000);

  if (error) return <p className="adm-card p-6 text-center text-red-700">{error.message}</p>;

  const rows = (data ?? []) as OrderRow[];
  const map = new Map<string, Customer>();
  for (const o of rows) {
    if (o.status === "cancelled") continue;
    const key = phoneKey(o.customer_phone);
    if (!key) continue;
    const c = map.get(key) ?? { key, name: (o.customer_name ?? "").trim() || "بدون اسم", phone: digits(o.customer_phone), orders: 0, spent: 0, first: o.created_at, last: o.created_at, daysAgo: 0 };
    c.orders += 1;
    c.spent += Number(o.total) || 0;
    if (new Date(o.created_at) < new Date(c.first)) c.first = o.created_at;
    if (new Date(o.created_at) > new Date(c.last)) { c.last = o.created_at; c.name = (o.customer_name ?? "").trim() || c.name; c.phone = digits(o.customer_phone); }
    map.set(key, c);
  }
  const today = day(new Date().toISOString());
  const all = [...map.values()].map((c) => ({ ...c, daysAgo: Math.max(0, Math.round((new Date(today).getTime() - new Date(day(c.last)).getTime()) / 864e5)) }));

  const repeat = all.filter((c) => c.orders > 1);
  const stale = all.filter((c) => c.daysAgo >= 60);
  const base = seg === "repeat" ? repeat : seg === "stale" ? stale : seg === "top" ? [...all].sort((a, b) => b.spent - a.spent).slice(0, 50) : all;
  const list = [...base].sort((a, b) => (sort === "orders" ? b.orders - a.orders : sort === "recent" ? a.daysAgo - b.daysAgo : sort === "old" ? b.daysAgo - a.daysAgo : b.spent - a.spent));
  const totalSpent = all.reduce((s, c) => s + c.spent, 0);

  const chip = (active: boolean) => "adm-chip " + (active ? "adm-chip-on" : "");
  const waTo = (phone: string, text: string) => "https://wa.me/" + (phone.startsWith("0") ? "2" + phone : phone) + "?text=" + encodeURIComponent(text);
  const winBack = (c: Customer) => "أهلاً " + c.name + "، وحشتنا! عندنا منتجات جديدة في مصنع الصفا. تحب أبعثلك آخر العروض؟";

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="العملاء" sub="كل عميل برقم تليفونه: اشترى كام مرة، بإجمالي كام، وآخر مرة كان إمتى." />

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="adm-card p-4"><div className="text-[12px] text-gray-500">عدد العملاء</div><div className="mt-1 text-2xl font-extrabold tabular-nums">{all.length}</div></div>
        <div className="adm-card p-4"><div className="text-[12px] text-gray-500">اشتروا أكتر من مرة</div><div className="mt-1 text-2xl font-extrabold tabular-nums">{repeat.length}</div></div>
        <div className="adm-card p-4"><div className="text-[12px] text-gray-500">ما اشتروش من 60 يوم</div><div className="mt-1 text-2xl font-extrabold tabular-nums">{stale.length}</div></div>
        <div className="adm-card p-4"><div className="text-[12px] text-gray-500">إجمالي شراء العملاء</div><div className="mt-1 text-2xl font-extrabold tabular-nums">{money(totalSpent)}</div></div>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        {SEGMENTS.map(([k, l]) => <Link key={k} href={"/admin/customers?seg=" + k + "&sort=" + sort} className={chip(seg === k)}>{l}</Link>)}
        <span className="mx-1 h-5 w-px bg-[color:var(--line)]" />
        {SORTS.map(([k, l]) => <Link key={k} href={"/admin/customers?seg=" + seg + "&sort=" + k} className={chip(sort === k)}>{l}</Link>)}
        <span className="mr-auto text-[12px] text-gray-500">{list.length} عميل</span>
      </div>

      <div className="adm-card overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b border-[color:var(--line)] text-[11.5px] text-gray-500">
              <th className="px-4 py-2.5 text-right font-semibold">العميل</th>
              <th className="px-3 py-2.5 text-right font-semibold">الطلبات</th>
              <th className="px-3 py-2.5 text-right font-semibold">إجمالي الشراء</th>
              <th className="px-3 py-2.5 text-right font-semibold">آخر طلب</th>
              <th className="px-3 py-2.5 text-right font-semibold">أول طلب</th>
              <th className="px-3 py-2.5 text-right font-semibold" />
            </tr>
          </thead>
          <tbody>
            {list.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-gray-500">مفيش عملاء في القسم ده لسه.</td></tr>}
            {list.slice(0, 200).map((c) => (
              <tr key={c.key} className="border-b border-[color:var(--line)] last:border-0">
                <td className="px-4 py-2.5">
                  <div className="font-semibold text-gray-800">{c.name}</div>
                  <a className="text-[12px] text-gray-500 underline" dir="ltr" href={"tel:" + c.phone}>{c.phone}</a>
                </td>
                <td className="px-3 py-2.5 tabular-nums">
                  {c.orders}
                  {c.orders > 1 && <span className="mr-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700">متكرر</span>}
                </td>
                <td className="px-3 py-2.5 tabular-nums font-semibold" style={{ color: "var(--forest)" }}>{money(c.spent)}</td>
                <td className="px-3 py-2.5">
                  <div className="tabular-nums">{fmtDate(c.last)}</div>
                  <div className={"text-[11px] " + (c.daysAgo >= 60 ? "font-semibold text-amber-700" : "text-gray-500")}>
                    {c.daysAgo === 0 ? "النهارده" : "من " + c.daysAgo + " يوم"}
                  </div>
                </td>
                <td className="px-3 py-2.5 tabular-nums text-gray-500">{fmtDate(c.first)}</td>
                <td className="px-3 py-2.5">
                  <a className="adm-btn adm-btn-ghost adm-btn-sm" target="_blank" rel="noopener noreferrer" href={waTo(c.phone, winBack(c))}>
                    <MessageCircle size={15} /> واتساب
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {list.length > 200 && <p className="mt-2 text-center text-[12px] text-gray-500">معروض أول 200 عميل من {list.length}.</p>}
    </div>
  );
}

export default function CustomersPage({ searchParams }: { searchParams: Promise<{ seg?: string; sort?: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto h-64 max-w-5xl animate-pulse rounded-2xl bg-gray-200" />}>
      <Gate searchParams={searchParams} />
    </Suspense>
  );
}
