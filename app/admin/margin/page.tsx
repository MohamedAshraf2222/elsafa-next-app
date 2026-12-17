import { Suspense } from "react";
import Link from "next/link";
import { Calculator, Search } from "lucide-react";
import { can, getSession } from "../_auth";
import { adminClient, adminConfigured } from "../../lib/supabase-server";
import { fetchAllRows, fetchCosts } from "../../lib/products";
import { fetchAllBundles } from "../../lib/bundles";
import { norm, parsePrice } from "../../lib/utils";
import { bundleMargin, categoryMargins, coverage, productMargin, realizedMargin } from "../../lib/margin";
import AdminLogin from "../AdminLogin";
import NoAccess from "../NoAccess";
import { setProductCost } from "./actions";

export const metadata = { title: "التكلفة والربح - لوحة التحكم", robots: { index: false, follow: false } };

const egp = (n: number) => `${Math.round(n).toLocaleString("en-US")} ج.م`;
const pctText = (n: number | null) => (n === null ? "—" : `${n.toFixed(0)}%`);
const NOT_SET = "التكلفة مش متسجلة";

// رأس عمود: بيظهر على الديسكتوب بس، والموبايل بياخد اللابل جوه الخانة نفسها
function Th({ children, w }: { children: React.ReactNode; w: string }) {
  return <span className={`${w} text-[11px] font-semibold leading-tight text-gray-500`}>{children}</span>;
}
// خانة قيمة: اللابل فوق الرقم على الموبايل، ومخفي على الديسكتوب
function Td({ children, w, label, className = "" }: { children: React.ReactNode; w: string; label: string; className?: string }) {
  return (
    <span className={`${w} ${className}`}>
      <span className="mb-0.5 block text-[10px] font-semibold text-gray-400 sm:hidden">{label}</span>
      {children}
    </span>
  );
}
// رأس القسم: عنوان + أسماء الأعمدة فوق نفس العرض بالظبط
function SectionHead({ title, cols }: { title: string; cols: { label: string; w: string }[] }) {
  return (
    <div className="flex items-center gap-3 border-b border-[color:var(--line)] px-5 py-3">
      <h2 className="flex-1 text-[15px] font-extrabold text-gray-800">{title}</h2>
      <div className="hidden gap-3 sm:flex">
        {cols.map((c) => <Th key={c.label} w={c.w}>{c.label}</Th>)}
      </div>
    </div>
  );
}
const PAIR = "نفس الربح بطريقتين";

// الصفحة دي بتترندر على السيرفر بالكامل: التكلفة عمرها ما بتوصل للمتصفح كبيانات.
async function Gate({ q }: { q: string }) {
  if (!adminConfigured) return <p className="adm-card p-6 text-center">لوحة التحكم مش متفعّلة.</p>;
  const session = await getSession();
  if (!session) return <AdminLogin />;
  if (!can(session, "owner")) return <NoAccess />;

  const sb = adminClient();
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const [products, costs, bundles, ord] = await Promise.all([
    fetchAllRows(sb),
    fetchCosts(sb),
    fetchAllBundles(sb).catch(() => []),
    sb.from("orders").select("items, status").gte("created_at", since).limit(2000),
  ]);
  const orders = (ord.error ? [] : ord.data ?? []) as { items: { id?: number; qty?: number; price?: number }[] | null; status?: string }[];

  const cov = coverage(products, costs);
  const realized = realizedMargin(orders, costs);
  const cats = categoryMargins(products, costs);
  const rows = products.map((p) => productMargin(p, costs));
  const offers = bundles.map((b) => bundleMargin(b, products, costs));
  const withCost = rows.filter((r) => r.cost !== null);
  const thin = [...withCost].sort((a, b) => (a.pct ?? 0) - (b.pct ?? 0)).slice(0, 6);
  const query = norm(q);
  const editor = (query ? products.filter((p) => norm(`${p.description} ${p.category}`).includes(query)) : products.filter((p) => !(p.id in costs) || costs[p.id] === null)).slice(0, 60);

  const catCols = [
    { label: "منتجات بتكلفة", w: "w-28" },
    { label: "متوسط مكسب القطعة", w: "w-24" },
    { label: `مكسب على التكلفة — ${PAIR}`, w: "w-24" },
    { label: "هامش من سعر البيع", w: "w-24" },
  ];
  const offerCols = [
    { label: "القطع", w: "w-24" },
    { label: "سعر العرض", w: "w-28" },
    { label: "تكلفة القطع", w: "w-32" },
    { label: "الربح", w: "w-28" },
    { label: `مكسب على التكلفة — ${PAIR}`, w: "w-24" },
    { label: "هامش من سعر البيع", w: "w-24" },
  ];
  const thinCols = [
    { label: "القسم", w: "w-28" },
    { label: "سعر البيع", w: "w-24" },
    { label: "التكلفة", w: "w-24" },
    { label: `مكسب على التكلفة — ${PAIR}`, w: "w-24" },
    { label: "هامش من سعر البيع", w: "w-24" },
  ];
  const editorCols = [
    { label: "القسم", w: "w-28" },
    { label: "سعر البيع", w: "w-24" },
    { label: "التكلفة (اكتبها واحفظ)", w: "w-28" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-[22px] font-extrabold text-gray-800"><Calculator size={22} /> التكلفة والربح</h1>
          <p className="mt-1 text-[13px] text-gray-500">الأرباح محسوبة من سعر البيع الفعلي في الطلبات آخر 30 يوم.</p>
          <p className="mt-1 text-[12px] text-gray-400">
            <b className="text-gray-600">المكسب على التكلفة</b> = (البيع − التكلفة) ÷ التكلفة &nbsp;·&nbsp;
            <b className="text-gray-600">الهامش من سعر البيع</b> = (البيع − التكلفة) ÷ البيع
          </p>
        </div>
        <form action="/admin/margin" className="flex items-center gap-2">
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input name="q" defaultValue={q} placeholder="دوّر على منتج عشان تسجّل تكلفته" className="adm-field adm-field-icon w-64" />
          </div>
          <button className="adm-btn adm-btn-ghost adm-btn-sm">بحث</button>
        </form>
      </div>

      {cov.missing > 0 && (
        <div className="adm-note">
          {cov.missing} من {cov.total} منتج من غير تكلفة — الأرقام تحت جزئية ومحسوبة على {cov.withCost} منتج بس.
          {cov.withCost === 0 && " (شغّلت supabase-cost.sql؟ التكلفة مش هتتسجل قبل كده.)"}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="adm-card p-4">
          <p className="text-[12.5px] font-semibold text-gray-500">ربح آخر 30 يوم (للمنتجات اللي ليها تكلفة)</p>
          <p className="mt-1 text-[24px] font-extrabold" style={{ color: "var(--forest)" }}>{egp(realized.profit)}</p>
          <p className="mt-1 text-[12px] text-gray-500">
            مكسب على التكلفة <b className="text-gray-700">{pctText(realized.markup)}</b>
            <span className="mx-1 text-gray-300">·</span>
            هامش من البيع <b className="text-gray-700">{pctText(realized.pct)}</b>
          </p>
          <p className="mt-0.5 text-[12px] text-gray-500">مبيعات {egp(realized.knownRevenue)}</p>
        </div>
        <div className="adm-card p-4">
          <p className="text-[12.5px] font-semibold text-gray-500">مبيعات من غير تكلفة مسجّلة</p>
          <p className="mt-1 text-[24px] font-extrabold text-gray-700">{egp(realized.missingRevenue)}</p>
          <p className="mt-1 text-[12px] text-gray-500">مش داخلة في حساب الربح فوق</p>
        </div>
        <div className="adm-card p-4">
          <p className="text-[12.5px] font-semibold text-gray-500">تغطية التكلفة</p>
          <p className="mt-1 text-[24px] font-extrabold text-gray-700">{cov.withCost} / {cov.total}</p>
          <p className="mt-1 text-[12px] text-gray-500">منتج مسجّل له تكلفة</p>
        </div>
      </div>

      <section className="adm-card adm-card-clip">
        <SectionHead title="الأرباح حسب القسم" cols={catCols} />
        <div className="divide-y divide-[color:var(--line)]">
          {cats.map((c) => (
            <div key={c.category} className="adm-row flex-wrap">
              <span className="flex-1 text-[13.5px] font-bold text-gray-800">{c.category}</span>
              <Td w="w-28" label="منتجات بتكلفة" className="text-[12.5px] text-gray-500">{c.withCost} / {c.products}</Td>
              <Td w="w-24" label="متوسط مكسب القطعة" className="text-[13px] font-semibold text-gray-700">{c.avgProfit === null ? NOT_SET : egp(c.avgProfit)}</Td>
              <Td w="w-24" label="مكسب على التكلفة" className="text-left text-[13px] font-extrabold" ><span style={{ color: "var(--forest)" }}>{pctText(c.avgMarkup)}</span></Td>
              <Td w="w-24" label="هامش من سعر البيع" className="text-left text-[12px] text-gray-500">{pctText(c.avgPct)}</Td>
            </div>
          ))}
          {!cats.length && <p className="px-5 py-6 text-center text-sm text-gray-500">مفيش منتجات.</p>}
        </div>
      </section>

      <section className="adm-card adm-card-clip">
        <SectionHead title="العروض (عرض العروسة): سعر العرض مقابل تكلفة القطع" cols={offerCols} />
        <div className="divide-y divide-[color:var(--line)]">
          {offers.map((b) => (
            <div key={b.id} className="adm-row flex-wrap">
              <span className="flex-1 text-[13.5px] font-bold text-gray-800">{b.title}</span>
              <Td w="w-24" label="القطع" className="text-[12.5px] text-gray-500">{b.pieces} قطعة</Td>
              <Td w="w-28" label="سعر العرض" className="text-[13px] text-gray-700">{egp(b.price)}</Td>
              <Td w="w-32" label="تكلفة القطع" className="text-[13px] text-gray-700">{b.piecesCost === null ? NOT_SET : egp(b.piecesCost)}</Td>
              <Td w="w-28" label="الربح" className="text-[13px] font-semibold text-gray-800">{b.profit === null ? "—" : egp(b.profit)}</Td>
              <Td w="w-24" label="مكسب على التكلفة" className="text-left text-[13px] font-extrabold"><span style={{ color: b.pct !== null && b.pct < 0 ? "#b91c1c" : "var(--forest)" }}>{pctText(b.markup)}</span></Td>
              <Td w="w-24" label="هامش من سعر البيع" className="text-left text-[12px] text-gray-500">{pctText(b.pct)}</Td>
              {b.missing > 0 && <span className="w-full text-[12px] text-amber-700">{b.missing} قطعة في العرض من غير تكلفة — الهامش ناقص.</span>}
            </div>
          ))}
          {!offers.length && <p className="px-5 py-6 text-center text-sm text-gray-500">مفيش عروض.</p>}
        </div>
      </section>

      {thin.length > 0 && (
        <section className="adm-card adm-card-clip">
          <SectionHead title="أقل 6 منتجات في الهامش" cols={thinCols} />
          <div className="divide-y divide-[color:var(--line)]">
            {thin.map((r) => (
              <div key={r.id} className="adm-row flex-wrap">
                <span className="flex-1 truncate text-[13.5px] font-semibold text-gray-800">{r.name}</span>
                <Td w="w-28" label="القسم" className="text-[12.5px] text-gray-500">{r.category}</Td>
                <Td w="w-24" label="سعر البيع" className="text-[13px] text-gray-700">{egp(r.price)}</Td>
                <Td w="w-24" label="التكلفة" className="text-[13px] text-gray-700">{egp(r.cost ?? 0)}</Td>
                <Td w="w-24" label="مكسب على التكلفة" className="text-left text-[13px] font-extrabold"><span style={{ color: (r.pct ?? 0) < 0 ? "#b91c1c" : "var(--forest)" }}>{pctText(r.markup)}</span></Td>
                <Td w="w-24" label="هامش من سعر البيع" className="text-left text-[12px] text-gray-500">{pctText(r.pct)}</Td>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="adm-card adm-card-clip">
        <SectionHead title={query ? `نتايج البحث: ${editor.length}` : "منتجات محتاجة تكلفة"} cols={editorCols} />
        <p className="border-b border-[color:var(--line)] px-5 py-2 text-[12px] text-gray-500">اكتب التكلفة واحفظ. سيب الخانة فاضية لو عايز تمسحها.</p>
        <div className="divide-y divide-[color:var(--line)]">
          {editor.map((p) => {
            const row = rows.find((r) => r.id === p.id)!;
            return (
              <form key={p.id} action={setProductCost} className="adm-row flex-wrap">
                <input type="hidden" name="id" value={p.id} />
                <span className="flex-1 truncate text-[13.5px] font-semibold text-gray-800">{p.description.split("|")[0]}</span>
                <Td w="w-28" label="القسم" className="text-[12.5px] text-gray-500">{p.category}</Td>
                <Td w="w-24" label="سعر البيع" className="text-[13px] text-gray-700">{egp(parsePrice(p.price))}</Td>
                <span className="w-28">
                  <span className="mb-0.5 block text-[10px] font-semibold text-gray-400 sm:hidden">التكلفة</span>
                  <input name="cost" defaultValue={row.cost === null ? "" : String(row.cost)} inputMode="decimal" placeholder={NOT_SET} className="adm-field adm-field-sm adm-num w-28" />
                </span>
                <button className="adm-btn adm-btn-ghost adm-btn-sm">حفظ</button>
              </form>
            );
          })}
          {!editor.length && <p className="px-5 py-6 text-center text-sm text-gray-500">{query ? "مفيش نتايج." : "كل المنتجات مسجّل لها تكلفة."}</p>}
        </div>
      </section>

      <p className="text-center text-[12.5px] text-gray-500">
        <Link href="/admin/dashboard" className="underline">رجوع للوحة المؤشرات</Link>
      </p>
    </div>
  );
}

export default async function MarginPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = (await searchParams).q ?? "";
  return (
    <Suspense fallback={<div className="animate-pulse h-64 rounded-2xl bg-gray-200" />}>
      <Gate q={q} />
    </Suspense>
  );
}
