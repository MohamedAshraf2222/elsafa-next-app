import { Suspense } from "react";
import Link from "next/link";
import { Eye, ShoppingCart, MessageCircle, RefreshCw } from "lucide-react";
import { can, getSession } from "../_auth";
import { adminClient, adminConfigured } from "../../lib/supabase-server";
import { getProducts } from "../../lib/products";
import AdminLogin from "../AdminLogin";
import NoAccess from "../NoAccess";
import { PageHeader } from "../ui";
import { refreshRollup } from "./actions";
import ResetButton from "./ResetButton";

export const metadata = { title: "العدّادات - لوحة التحكم", robots: { index: false, follow: false } };

const RANGES: [string, string, number][] = [["7", "آخر 7 أيام", 7], ["30", "آخر 30 يوم", 30], ["90", "آخر 90 يوم", 90]];
const cairoDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });
const num = (n: number) => n.toLocaleString("en-US");
const rate = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) + "%" : "—");

type Row = { id: number; name: string; views: number; carts: number; wa: number };

// بيلخّص الأيام اللي عدّت اللي فيها أحداث ولسه مالهاش ملخص، لوحده لما الصفحة تتفتح.
// بيدوّر على آخر 7 أيام: لو اليوم مالوش صف في الملخص وفيه أحداث، بيمسح صفوفه (لو موجودة) ويلخّصه من جديد —
// فلو اشتغل مرتين بيطلع نفس الأرقام بالظبط، ومستحيل يزوّد مرتين. النهارده مش داخل: بيتقرا من الأحداث مباشرة.
async function ensureRollup(sb: ReturnType<typeof adminClient>) {
  const days: string[] = [];
  for (let i = 1; i <= 7; i++) days.push(cairoDay(new Date(Date.now() - i * 864e5)));
  const { data: sum, error } = await sb.from("product_stats").select("day").gte("day", days[days.length - 1]);
  if (error) return; // الجداول لسه مش متظبطة
  const have = new Set((sum ?? []).map((r) => String((r as { day: string }).day)));
  const missing = days.filter((d) => !have.has(d));
  if (!missing.length) return;
  const withEvents: string[] = [];
  await Promise.all(missing.map(async (day) => {
    const { count } = await sb.from("product_events").select("day", { count: "exact", head: true }).eq("day", day);
    if ((count ?? 0) > 0) withEvents.push(day);
  }));
  await Promise.all(withEvents.map(async (day) => {
    await sb.from("product_stats").delete().eq("day", day);
    await sb.rpc("rollup_product_stats", { p_from: day, p_to: day });
  }));
}

async function Gate({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const session = await getSession();
  if (!session) return <AdminLogin />;
  if (!can(session, "owner")) return <NoAccess />;
  if (!adminConfigured) return <p className="adm-card p-6 text-center">Supabase مش متضبط.</p>;

  const sp = await searchParams;
  const range = RANGES.find((r) => r[0] === (sp.range ?? "30")) ?? RANGES[1];
  const since = cairoDay(new Date(Date.now() - range[2] * 864e5));
  const sb = adminClient();

  await ensureRollup(sb);
  const onlineSince = new Date(Date.now() - 3 * 60 * 1000).toISOString();
  const [statsRes, todayRes, products, presenceRes] = await Promise.all([
    sb.from("product_stats").select("day, product_id, views, carts, wa_clicks").gte("day", since).limit(5000),
    sb.from("product_events").select("product_id, kind").gte("day", cairoDay(new Date())).limit(20000),
    getProducts(),
    sb.from("site_presence").select("session_id, is_admin").gte("last_seen", onlineSince).limit(5000),
  ]);
  // «دلوقتي على الموقع»: جلسات الزوار اللي اتشافت في آخر ٣ دقايق (جلسات الأدمن مش محسوبة)
  const online = new Set(
    (presenceRes.data ?? [])
      .filter((r) => !(r as { is_admin?: boolean }).is_admin)
      .map((r) => String((r as { session_id: string }).session_id)),
  ).size;
  const setupNeeded = !!statsRes.error || !!todayRes.error;

  const acc = new Map<number, Row>();
  const bump = (id: number | null, kind: string, n = 1) => {
    if (!id) return;
    const r = acc.get(id) ?? { id, name: "منتج #" + id, views: 0, carts: 0, wa: 0 };
    if (kind === "view") r.views += n;
    else if (kind === "cart") r.carts += n;
    else if (kind === "wa") r.wa += n;
    acc.set(id, r);
  };
  for (const s of statsRes.data ?? []) {
    const id = Number(s.product_id);
    bump(id, "view", Number(s.views) || 0);
    bump(id, "cart", Number(s.carts) || 0);
    bump(id, "wa", Number(s.wa_clicks) || 0);
  }
  for (const e of todayRes.data ?? []) bump(Number(e.product_id), String(e.kind));

  const names = new Map(products.map((p) => [p.id, p.description.split("|")[0].trim()]));
  const rows = [...acc.values()].map((r) => ({ ...r, name: names.get(r.id) ?? r.name })).sort((a, b) => b.views - a.views || b.carts - a.carts);
  const totals = rows.reduce((t, r) => ({ views: t.views + r.views, carts: t.carts + r.carts, wa: t.wa + r.wa }), { views: 0, carts: 0, wa: 0 });

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="العدّادات"
        sub="مشاهدات المنتجات، الإضافة للسلة، وضغطات واتساب."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {RANGES.map(([k, l]) => <Link key={k} href={"/admin/counters?range=" + k} className={"adm-chip " + (range[0] === k ? "adm-chip-on" : "")}>{l}</Link>)}
            <form action={refreshRollup}><button className="adm-btn adm-btn-ghost adm-btn-sm" type="submit"><RefreshCw size={15} /> حدّث الملخص</button></form>
            <ResetButton />
          </div>
        }
      />

      {setupNeeded && (
        <div className="mb-4 rounded-[10px] border border-amber-200 bg-amber-50 p-3 text-[13px] text-amber-900">
          شغّل ملف supabase-product-events.sql في Supabase الأول عشان العدّادات تشتغل.
        </div>
      )}

      <div className="mb-3 adm-card p-4">
        <div className="flex items-center gap-1.5 text-[12px] text-gray-500">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          دلوقتي على الموقع
        </div>
        <div className="mt-1 text-2xl font-extrabold tabular-nums">{num(online)}</div>
        <div className="text-[11px] text-gray-500">آخر ٣ دقايق</div>
      </div>

      <div className="mb-4 grid grid-cols-3 gap-3">
        <div className="adm-card p-4"><div className="flex items-center gap-1.5 text-[12px] text-gray-500"><Eye size={14} /> مشاهدات</div><div className="mt-1 text-2xl font-extrabold tabular-nums">{num(totals.views)}</div></div>
        <div className="adm-card p-4"><div className="flex items-center gap-1.5 text-[12px] text-gray-500"><ShoppingCart size={14} /> إضافة للسلة</div><div className="mt-1 text-2xl font-extrabold tabular-nums">{num(totals.carts)}</div><div className="text-[11px] text-gray-500">{rate(totals.carts, totals.views)} من المشاهدات</div></div>
        <div className="adm-card p-4"><div className="flex items-center gap-1.5 text-[12px] text-gray-500"><MessageCircle size={14} /> ضغط واتساب</div><div className="mt-1 text-2xl font-extrabold tabular-nums">{num(totals.wa)}</div><div className="text-[11px] text-gray-500">{rate(totals.wa, totals.views)} من المشاهدات</div></div>
      </div>

      <div className="adm-card overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b border-[color:var(--line)] text-[11.5px] text-gray-500">
              <th className="px-4 py-2.5 text-right font-semibold">المنتج</th>
              <th className="px-3 py-2.5 text-right font-semibold">مشاهدات</th>
              <th className="px-3 py-2.5 text-right font-semibold">للسلة</th>
              <th className="px-3 py-2.5 text-right font-semibold">واتساب</th>
              <th className="px-3 py-2.5 text-right font-semibold">نسبة الإضافة</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-gray-500">مفيش عدّادات في الفترة دي. العدّ بيبدأ من أول زيارة بعد النشر.</td></tr>}
            {rows.slice(0, 100).map((r) => (
              <tr key={r.id} className="border-b border-[color:var(--line)] last:border-0">
                <td className="px-4 py-2.5"><Link className="line-clamp-1 hover:underline" href={"/product/" + r.id}>{r.name}</Link></td>
                <td className="px-3 py-2.5 tabular-nums">{num(r.views)}</td>
                <td className="px-3 py-2.5 tabular-nums">{num(r.carts)}</td>
                <td className="px-3 py-2.5 tabular-nums">{num(r.wa)}</td>
                <td className="px-3 py-2.5 tabular-nums font-semibold" style={{ color: "var(--forest)" }}>{rate(r.carts, r.views)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > 100 && <p className="mt-2 text-center text-[12px] text-gray-500">معروض أول 100 منتج من {rows.length}.</p>}
      <p className="mt-3 text-[12px] leading-relaxed text-gray-500">
        المشاهدة بتتحسب مرة واحدة لكل جلسة لكل منتج. النهارده بيتقرا من الأحداث مباشرة، والأيام اللي عدّت من الملخص —
        اضغط «حدّث الملخص» بعد منتصف الليل عشان أرقام الأمس تتثبت.
      </p>
    </div>
  );
}

export default function CountersPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto h-64 max-w-5xl animate-pulse rounded-2xl bg-gray-200" />}>
      <Gate searchParams={searchParams} />
    </Suspense>
  );
}
