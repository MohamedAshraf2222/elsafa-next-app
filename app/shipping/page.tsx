import { Suspense } from "react";
import Link from "next/link";
import { Clock, RotateCcw, Truck } from "lucide-react";
import { categoriesOf } from "../lib/categories";
import { getProducts } from "../lib/products";
import { pageMeta } from "../lib/seo";
import { GOVERNORATES, RETURNS_DAYS, SHIPPING_DAYS_NOTE, SHIPPING_FEES, SHIPPING_FROM, SHIPPING_ON_REQUEST } from "../lib/shop-config";

export const metadata = pageMeta(
  "الشحن والتوصيل لكل المحافظات",
  "أسعار الشحن لكل محافظة من مصنع الصفا في المحلة الكبرى: توصيل خلال يومين للجملة والقطاعي، والاستبدال والاسترجاع خلال 14 يوم، و30 يوم لو المنتج فيه عيب.",
  "/shipping",
);

const money = (n: number) => n.toLocaleString("en-US");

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
  const rows = GOVERNORATES.map((g) => ({ g, fee: SHIPPING_FEES[g] as number | undefined, onRequest: SHIPPING_ON_REQUEST.includes(g) }));

  return (
    <div className="max-w-5xl mx-auto">
      <section className="hero-weave rise rounded-3xl px-6 py-10 md:px-12 md:py-14 text-white mb-8">
        <h1 className="text-3xl md:text-4xl font-extrabold mb-3">الشحن والتوصيل</h1>
        <p className="text-white/80 text-lg leading-relaxed max-w-2xl">
          بنشحن من المحلة الكبرى لكل محافظات مصر. أسعار الشحن ثابتة لكل محافظة وبتظهر لك تلقائي في صفحة الطلب، ومفيش أي مبلغ بيتضاف من غير ما تشوفه.
        </p>
      </section>

      <section className="grid sm:grid-cols-3 gap-4 mb-8">
        <div className="shop-card p-5">
          <span className="w-11 h-11 rounded-xl flex items-center justify-center mb-3 text-white" style={{ background: "var(--forest)" }}><Truck size={22} /></span>
          <h2 className="font-bold text-gray-800 mb-1">الشحن يبدأ من {money(SHIPPING_FROM)} ج.م</h2>
          <p className="text-gray-600 text-sm leading-relaxed">حسب المحافظة، والتفاصيل في الجدول تحت.</p>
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
          <p className="text-sm text-gray-500">الأسعار بالجنيه المصري، للطلب الواحد.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map(({ g, fee, onRequest }) => (
            <div key={g} className="flex items-center justify-between gap-3 px-5 py-3 border-b border-[color:var(--line)]">
              <span className="font-semibold text-gray-800">{g}</span>
              <span className="tabular-nums font-bold" style={{ color: "var(--forest)" }}>
                {onRequest || fee === undefined ? <span className="text-gray-500 font-semibold">عند الطلب</span> : `${money(fee)} ج.م`}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="shop-card p-6 text-sm text-gray-600 leading-relaxed">
        <p className="mb-2"><b className="text-gray-800">إزاي بيتحسب؟</b> أول ما تختار المحافظة في صفحة الطلب، سعر الشحن بيظهر لوحده وبيتضاف على الإجمالي وبيتكتب في الفاتورة.</p>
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
