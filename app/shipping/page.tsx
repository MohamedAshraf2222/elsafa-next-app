import { Suspense } from "react";
import Link from "next/link";
import { Clock, RotateCcw, Truck } from "lucide-react";
import { categoriesOf } from "../lib/categories";
import { getProducts } from "../lib/products";
import { pageMeta } from "../lib/seo";
import {
  RATE_CARD_CARRIER,
  RATE_CARD_EFFECTIVE,
  RETURNS_DAYS,
  SHIPPING_DAYS_NOTE,
  SHIPPING_FROM,
  SHIPPING_ON_REQUEST,
  SHIPPING_RATES,
  SHIPPING_TO,
} from "../lib/shop-config";

export const metadata = pageMeta(
  "الشحن والتوصيل لكل المحافظات",
  "أسعار الشحن لكل منطقة وكل محافظة من مصنع الصفا في المحلة الكبرى: توصيل خلال يومين للجملة والقطاعي، والاستبدال والاسترجاع خلال 14 يوم، و30 يوم لو المنتج فيه عيب.",
  "/shipping",
);

const money = (n: number) => n.toLocaleString("en-US");
// 2026-12-10 -> 10/12/2026
const dateLabel = (iso: string) => iso.split("-").reverse().join("/");

// روابط داخلية: من صفحة الشحن للكتالوج وللعروض الجاهزة
async function CatLinks() {
  const cats = categoriesOf(await getProducts());
  return (
    <div className="flex flex-wrap gap-2">
      <Link href="/bride" className="px-4 py-2 rounded-full border border-[color:var(--line)] bg-white hover:shadow-sm text-sm font-semibold">عروض العروسة الجاهزة</Link>
      {cats.map((c) => (
        <Link key={c.slug} href={`/category/${c.slug}`} className="px-4 py-2 rounded-full border border-[color:var(--line)] bg-white hover:shadow-sm text-sm font-semibold">{c.label}</Link>
      ))}
    </div>
  );
}

export default function ShippingPage() {
  // كل الأرقام هنا من app/lib/shipping-rates.ts — نفس الملف اللي صفحة الطلب والفاتورة بيحسبوا منه
  const rows = SHIPPING_RATES.map((r) => {
    const fees = [...new Set(r.areas.map((a) => a.fee))].sort((a, b) => a - b);
    return { gov: r.gov, areas: r.areas, fees };
  });

  return (
    <div className="max-w-5xl mx-auto">
      <section className="hero-weave rise rounded-3xl px-6 py-10 md:px-12 md:py-14 text-white mb-8">
        <h1 className="page-h1 text-3xl md:text-4xl font-extrabold mb-3">الشحن والتوصيل</h1>
        <p className="text-white/80 text-lg leading-relaxed max-w-2xl">
          بنشحن من المحلة الكبرى لكل محافظات مصر. سعر الشحن ثابت لكل منطقة، وبتظهر لك تلقائي في صفحة الطلب، ومفيش أي مبلغ بيتضاف من غير ما تشوفه.
        </p>
      </section>

      <section className="grid sm:grid-cols-3 gap-4 mb-8">
        <div className="shop-card p-5">
          <span className="w-11 h-11 rounded-xl flex items-center justify-center mb-3 text-white" style={{ background: "var(--forest)" }}><Truck size={22} /></span>
          <h2 className="font-bold text-gray-800 mb-1">الشحن من {money(SHIPPING_FROM)} لـ {money(SHIPPING_TO)} ج.م</h2>
          <p className="text-gray-600 text-sm leading-relaxed">حسب المحافظة والمنطقة، والتفاصيل في الجدول تحت.</p>
        </div>
        <div className="shop-card p-5">
          <span className="w-11 h-11 rounded-xl flex items-center justify-center mb-3 text-white" style={{ background: "var(--brass)" }}><Clock size={22} /></span>
          <h2 className="font-bold text-gray-800 mb-1">{SHIPPING_DAYS_NOTE}</h2>
          <p className="text-gray-600 text-sm leading-relaxed">بنحدد معاك الميعاد بالظبط وقت تأكيد الطلب.</p>
        </div>
        <div className="shop-card p-5">
          <span className="w-11 h-11 rounded-xl flex items-center justify-center mb-3 text-white" style={{ background: "var(--forest)" }}><RotateCcw size={22} /></span>
          <h2 className="font-bold text-gray-800 mb-1">استبدال واسترجاع {RETURNS_DAYS} يوم</h2>
          <p className="text-gray-600 text-sm leading-relaxed">لو فيه أي مشكلة في الطلب، رجّعه أو استبدله.</p>
        </div>
      </section>

      <section className="shop-card overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-[color:var(--line)]">
          <h2 className="text-xl font-extrabold text-gray-800">سعر الشحن لكل محافظة</h2>
          <p className="text-sm text-gray-500">الأسعار بالجنيه المصري، للطلب الواحد. المحافظات اللي فيها أكتر من سعر، افتحها وشوف سعر منطقتك.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map(({ gov, areas, fees }) => (
            <div key={gov} className="px-5 py-3 border-b border-[color:var(--line)]">
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold text-gray-800">{gov}</span>
                <span className="tabular-nums font-bold text-left" style={{ color: "var(--forest)" }}>
                  {fees.length === 1 ? `${money(fees[0])} ج.م` : `من ${money(fees[0])} لـ ${money(fees[fees.length - 1])} ج.م`}
                </span>
              </div>
              {areas.length > 1 && (
                <details className="mt-1.5">
                  <summary className="cursor-pointer text-[12.5px] font-semibold text-gray-500">أسعار المناطق</summary>
                  <ul className="mt-2 space-y-1">
                    {areas.map((a) => (
                      <li key={a.area} className="flex items-center justify-between gap-2 text-[12.5px] text-gray-600">
                        <span>{a.area}</span>
                        <span className="tabular-nums shrink-0">{money(a.fee)} ج.م</span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          ))}
          {SHIPPING_ON_REQUEST.map((gov) => (
            <div key={gov} className="flex items-center justify-between gap-3 px-5 py-3 border-b border-[color:var(--line)]">
              <span className="font-semibold text-gray-800">{gov}</span>
              <span className="text-gray-500 font-semibold">عند الطلب</span>
            </div>
          ))}
        </div>
        <p className="px-5 py-3 text-[12.5px] text-gray-500 border-t border-[color:var(--line)]">
          الأسعار دي من جدول {RATE_CARD_CARRIER} من المحلة، اعتبارًا من {dateLabel(RATE_CARD_EFFECTIVE)}.
        </p>
      </section>

      <section className="shop-card p-6 text-sm text-gray-600 leading-relaxed">
        <p className="mb-2"><b className="text-gray-800">إزاي بيتحسب؟</b> أول ما تختار المحافظة (والمنطقة لو المحافظة فيها أكتر من سعر) في صفحة الطلب، سعر الشحن بيظهر لوحده وبيتضاف على الإجمالي وبيتكتب في الفاتورة.</p>
        <p className="mb-2"><b className="text-gray-800">الطلبات الكبيرة والجملة:</b> لو الكمية كبيرة، كلمنا على واتساب ونتفق معاك على سعر شحن مناسب.</p>
        <p><b className="text-gray-800">وقت الاستلام:</b> راجع العدد والأصناف وحالة المنتجات، ولو فيه أي مشكلة كلمنا على طول.</p>
      </section>

      <section className="shop-card p-6">
        <h2 className="text-xl font-extrabold text-gray-800 mb-3">تصفح المنتجات</h2>
        <Suspense fallback={null}>
          <CatLinks />
        </Suspense>
      </section>
    </div>
  );
}
