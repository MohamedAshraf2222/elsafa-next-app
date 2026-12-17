import { Suspense } from "react";
import { Trash2, Power } from "lucide-react";
import { can, getSession } from "../_auth";
import { adminClient, adminConfigured } from "../../lib/supabase-server";
import AdminLogin from "../AdminLogin";
import NoAccess from "../NoAccess";
import { PageHeader } from "../ui";
import { deleteCouponForm, saveCouponForm, toggleCouponForm } from "./actions";

export const metadata = { title: "الكوبونات - لوحة التحكم", robots: { index: false, follow: false } };

const money = (n: number) => Math.round(n).toLocaleString("en-US") + " ج.م";
const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleDateString("ar-EG-u-nu-latn", { dateStyle: "medium", timeZone: "Africa/Cairo" }) : "—");

type Coupon = { id: number; code: string; kind: string; value: number; min_total: number; expires_at: string | null; max_uses: number | null; used_count: number; active: boolean; note: string | null };

function state(c: Coupon): { label: string; cls: string } {
  if (!c.active) return { label: "متوقف", cls: "bg-gray-100 text-gray-600" };
  if (c.expires_at && new Date(c.expires_at) < new Date()) return { label: "انتهى", cls: "bg-rose-50 text-rose-700" };
  if (c.max_uses !== null && c.used_count >= c.max_uses) return { label: "خلص", cls: "bg-amber-50 text-amber-800" };
  return { label: "شغال", cls: "bg-emerald-50 text-emerald-700" };
}

async function Gate({ searchParams }: { searchParams: Promise<{ saved?: string; err?: string }> }) {
  const session = await getSession();
  if (!session) return <AdminLogin />;
  if (!can(session, "owner")) return <NoAccess />;
  if (!adminConfigured) return <p className="adm-card p-6 text-center">Supabase مش متضبط.</p>;

  const sp = await searchParams;
  const { data, error } = await adminClient().from("coupons").select("*").order("created_at", { ascending: false }).limit(200);
  const rows = (data ?? []) as Coupon[];
  const field = "adm-field mt-1";
  const label = "text-[11.5px] font-semibold text-gray-500";

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="الكوبونات" sub="كود خصم بنسبة أو بمبلغ، بصلاحية وحد استخدام." />

      {sp.saved && <div className="mb-4 rounded-[10px] border border-emerald-200 bg-emerald-50 p-3 text-[13px] text-emerald-900">اتحفظ.</div>}
      {sp.err && <div className="mb-4 rounded-[10px] border border-red-200 bg-red-50 p-3 text-[13px] text-red-800">{sp.err}</div>}
      {error && (
        <div className="mb-4 rounded-[10px] border border-amber-200 bg-amber-50 p-3 text-[13px] text-amber-900">
          {error.message} — شغّل ملف supabase-coupons.sql في Supabase الأول.
        </div>
      )}

      <form action={saveCouponForm} className="adm-card mb-4 p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex flex-col">
            <span className={label}>الكود</span>
            <input name="code" required placeholder="WINTER10" className={field + " h-10 uppercase"} dir="ltr" />
          </label>
          <label className="flex flex-col">
            <span className={label}>النوع</span>
            <select name="kind" className={field + " h-10"} defaultValue="percent">
              <option value="percent">نسبة %</option>
              <option value="fixed">مبلغ ثابت</option>
            </select>
          </label>
          <label className="flex flex-col">
            <span className={label}>القيمة</span>
            <input name="value" required inputMode="decimal" placeholder="10 أو 100" className={field + " h-10 adm-num"} />
          </label>
          <label className="flex flex-col">
            <span className={label}>أقل إجمالي (اختياري)</span>
            <input name="min_total" inputMode="decimal" placeholder="500" className={field + " h-10 adm-num"} />
          </label>
          <label className="flex flex-col">
            <span className={label}>ينتهي في (اختياري)</span>
            <input type="date" name="expires_at" lang="ar-EG" className={field + " h-10"} dir="ltr" />
          </label>
          <label className="flex flex-col">
            <span className={label}>أقصى عدد استخدام (اختياري)</span>
            <input name="max_uses" inputMode="numeric" placeholder="50" className={field + " h-10 adm-num"} />
          </label>
          <label className="flex flex-col sm:col-span-2">
            <span className={label}>ملاحظة (اختياري)</span>
            <input name="note" placeholder="حملة فيسبوك ديسمبر" className={field + " h-10"} />
          </label>
        </div>
        <div className="mt-4 flex justify-end">
          <button className="adm-btn adm-btn-primary" type="submit">ضيف الكوبون</button>
        </div>
      </form>

      <div className="adm-card overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b border-[color:var(--line)] text-[11.5px] text-gray-500">
              <th className="px-4 py-2.5 text-right font-semibold">الكود</th>
              <th className="px-3 py-2.5 text-right font-semibold">الخصم</th>
              <th className="px-3 py-2.5 text-right font-semibold">أقل إجمالي</th>
              <th className="px-3 py-2.5 text-right font-semibold">ينتهي</th>
              <th className="px-3 py-2.5 text-right font-semibold">استُخدم</th>
              <th className="px-3 py-2.5 text-right font-semibold">الحالة</th>
              <th className="px-3 py-2.5 text-right font-semibold" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center">
                  <p className="text-[14px] font-semibold text-gray-700">مفيش كوبونات لسه</p>
                  <p className="mt-1 text-[12.5px] text-gray-500">ضيف أول كود من الفورم فوق: اكتب الكود، اختار نسبة أو مبلغ، وحدد صلاحيته.</p>
                </td>
              </tr>
            )}
            {rows.map((c) => {
              const st = state(c);
              return (
                <tr key={c.id} className="border-b border-[color:var(--line)] last:border-0">
                  <td className="px-4 py-2.5">
                    <span className="font-extrabold tracking-wide" dir="ltr">{c.code}</span>
                    {c.note && <div className="text-[11px] text-gray-500">{c.note}</div>}
                  </td>
                  <td className="px-3 py-2.5 tabular-nums font-semibold" style={{ color: "var(--forest)" }}>{c.kind === "percent" ? c.value + "%" : money(c.value)}</td>
                  <td className="px-3 py-2.5 tabular-nums text-gray-600">{c.min_total ? money(c.min_total) : "—"}</td>
                  <td className="px-3 py-2.5 tabular-nums text-gray-600">{fmtDate(c.expires_at)}</td>
                  <td className="px-3 py-2.5 tabular-nums">{c.used_count}{c.max_uses !== null ? " / " + c.max_uses : ""}</td>
                  <td className="px-3 py-2.5"><span className={"rounded-full px-2 py-0.5 text-[11px] font-bold " + st.cls}>{st.label}</span></td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1">
                      <form action={toggleCouponForm}>
                        <input type="hidden" name="id" value={c.id} />
                        <input type="hidden" name="active" value={c.active ? "0" : "1"} />
                        <button className="adm-icon-btn" title="تشغيل / إيقاف" aria-label="تبديل"><Power size={16} /></button>
                      </form>
                      <form action={deleteCouponForm}>
                        <input type="hidden" name="id" value={c.id} />
                        <button className="adm-icon-btn adm-icon-btn-danger" title="حذف" aria-label="حذف"><Trash2 size={16} /></button>
                      </form>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function CouponsPage({ searchParams }: { searchParams: Promise<{ saved?: string; err?: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto h-64 max-w-5xl animate-pulse rounded-2xl bg-gray-200" />}>
      <Gate searchParams={searchParams} />
    </Suspense>
  );
}
