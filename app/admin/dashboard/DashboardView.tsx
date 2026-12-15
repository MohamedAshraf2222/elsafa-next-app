import Link from "next/link";
import { AlertTriangle, CheckCircle2, Info, Package, Receipt, ShoppingBag, TrendingUp, Wallet } from "lucide-react";
import { Empty, Panel, RankList, StatCard, Trend } from "../ui";
import { SalesChart } from "./charts";
import { STATUS_LABEL, trendOf, type Dashboard } from "./metrics";

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const STATUS_STYLE: Record<string, string> = {
  new: "bg-orange-100 text-orange-800", confirmed: "bg-sky-100 text-sky-800", shipped: "bg-indigo-100 text-indigo-800",
  delivered: "bg-emerald-100 text-emerald-800", cancelled: "bg-gray-100 text-gray-500",
};
const when = (iso: string) => new Date(iso).toLocaleString("ar-EG-u-nu-latn", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Cairo" });

// عرض بحت (بياخد بيانات جاهزة): سهل تجربته وتعديله من غير ما تلمس الاستعلامات.
export default function DashboardView({ d, ordersReady }: { d: Dashboard; ordersReady: boolean }) {
  const noOrders = d.orders === 0 && d.ordersPrev === 0;
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-extrabold text-gray-800">نظرة عامة</h2>
        <p className="text-sm text-gray-500">آخر 30 يوم، والمقارنة مع الـ 30 يوم اللي قبلهم.</p>
      </div>

      {!ordersReady && (
        <div className="flex items-start gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-900">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <p>مقدرتش أقرا جدول الطلبات (orders). اتأكد إنك شغّلت ملف SQL بتاعه وإنك ادّيت صلاحية <code dir="ltr">grant all on table public.orders to service_role</code>. أرقام المبيعات تحت هتفضل صفر لحد ما ده يتحل.</p>
        </div>
      )}

      {d.alerts.length > 0 && (
        <div className="grid gap-2 md:grid-cols-2">
          {d.alerts.map((a) => {
            const Icon = a.tone === "warn" ? AlertTriangle : Info;
            const body = (
              <div className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold ${a.tone === "warn" ? "border-orange-200 bg-orange-50 text-orange-900" : "border-[color:var(--line)] bg-white text-gray-700"}`}>
                <Icon size={17} className="shrink-0" /> <span>{a.text}</span>
              </div>
            );
            return a.href ? <Link key={a.text} href={a.href} className="transition-opacity hover:opacity-80">{body}</Link> : <div key={a.text}>{body}</div>;
          })}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="المبيعات" value={fmt(d.revenue)} unit="ج.م" icon={Wallet} foot={<Trend value={trendOf(d.revenue, d.revenuePrev)} />} />
        <StatCard label="عدد الطلبات" value={fmt(d.orders)} icon={Receipt} foot={<Trend value={trendOf(d.orders, d.ordersPrev)} />} />
        <StatCard label="متوسط قيمة الطلب" value={fmt(d.aov)} unit="ج.م" icon={TrendingUp} foot={<Trend value={trendOf(d.aov, d.aovPrev)} />} />
        <StatCard label="طلبات جديدة" value={fmt(d.newOrders)} icon={ShoppingBag} tone={d.newOrders ? "alert" : "default"} foot={<span className="text-xs text-gray-500">{d.newOrders ? "محتاجة تأكيد" : "مفيش طلبات معلّقة"}</span>} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="المبيعات اليومية" sub="إجمالي الطلبات غير الملغية في كل يوم" className="xl:col-span-2">
          {noOrders ? <Empty text="لسه مفيش طلبات في آخر 30 يوم. أول ما توصل طلبات هيظهر الرسم هنا." /> : <SalesChart days={d.days} />}
        </Panel>
        <Panel title="حالة الطلبات" sub="آخر 30 يوم">
          {noOrders ? <Empty text="مفيش بيانات" /> : <RankList rows={d.statuses} />}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
        <Panel title="أكتر المنتجات مبيعاً" sub="حسب قيمة المبيعات">{d.topProducts.length ? <RankList rows={d.topProducts} format={(n) => `${fmt(n)} ج.م`} /> : <Empty text="مفيش بيانات" />}</Panel>
        <Panel title="أكتر الأقسام" sub="حسب قيمة المبيعات">{d.topCategories.length ? <RankList rows={d.topCategories} format={(n) => `${fmt(n)} ج.م`} color="var(--brass)" /> : <Empty text="مفيش بيانات" />}</Panel>
        <Panel title="المحافظات" sub="حسب عدد الطلبات">{d.governorates.length ? <RankList rows={d.governorates} /> : <Empty text="مفيش بيانات" />}</Panel>
        <Panel title="طرق الدفع" sub="حسب عدد الطلبات">{d.payments.length ? <RankList rows={d.payments} color="#6b7a74" /> : <Empty text="مفيش بيانات" />}</Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="صحة الكتالوج" sub={`${fmt(d.catalog.total)} منتج في ${d.catalog.categories} قسم`} action={<Link href="/admin" className="text-sm font-semibold hover:underline" style={{ color: "var(--forest)" }}>إدارة المنتجات</Link>}>
          <ul className="divide-y divide-[color:var(--line)] text-sm">
            {[
              { l: "منتجات من غير صور", n: d.catalog.noImage }, { l: "منتجات سعرها صفر أو ناقص", n: d.catalog.noPrice },
              { l: "منتجات بأسماء مكررة", n: d.catalog.duplicateProducts },
            ].map((r) => (
              <li key={r.l} className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2 text-gray-700">{r.n ? <AlertTriangle size={16} className="text-orange-600" /> : <CheckCircle2 size={16} className="text-emerald-600" />} {r.l}</span>
                <span className={`font-bold tabular-nums ${r.n ? "text-orange-700" : "text-emerald-700"}`}>{r.n}</span>
              </li>
            ))}
            <li className="flex items-center justify-between py-2.5"><span className="flex items-center gap-2 text-gray-700"><Package size={16} className="text-gray-400" /> أُضيف آخر 7 أيام</span><span className="font-bold tabular-nums text-gray-800">{d.catalog.addedWeek}</span></li>
          </ul>
        </Panel>

        <Panel title="آخر الطلبات" className="xl:col-span-2" action={<Link href="/admin/sales" className="text-sm font-semibold hover:underline" style={{ color: "var(--forest)" }}>كل الطلبات</Link>}>
          {d.recent.length === 0 ? <Empty text="مفيش طلبات لسه." /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead><tr className="border-b border-[color:var(--line)] text-xs text-gray-500"><th className="pb-2 text-right font-semibold">الطلب</th><th className="pb-2 text-right font-semibold">العميل</th><th className="pb-2 text-right font-semibold">الإجمالي</th><th className="pb-2 text-right font-semibold">الحالة</th><th className="pb-2 text-right font-semibold">الوقت</th></tr></thead>
                <tbody className="divide-y divide-[color:var(--line)]">
                  {d.recent.map((o) => (
                    <tr key={o.number}>
                      <td className="py-2.5 pl-4 text-xs font-semibold tabular-nums text-gray-600 whitespace-nowrap" dir="ltr">{o.number}</td>
                      <td className="py-2.5 pl-3 text-gray-700 whitespace-nowrap">{o.customer_name}</td>
                      <td className="py-2.5 font-bold tabular-nums">{fmt(Number(o.total))} ج.م</td>
                      <td className="py-2.5"><span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_STYLE[o.status] ?? "bg-gray-100 text-gray-600"}`}>{STATUS_LABEL[o.status] ?? o.status}</span></td>
                      <td className="py-2.5 text-gray-500">{when(o.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
