import { Suspense } from "react";
import { getProducts } from "./lib/products";
import { getBundles } from "./lib/bundles";
import HomeClient from "./components/HomeClient";

export const metadata = {
  alternates: { canonical: "/" },
  openGraph: { type: "website" as const, locale: "ar_EG", siteName: "مصنع الصفا للمفروشات", url: "/", title: "مفروشات جملة بسعر المصنع في المحلة الكبرى | مصنع الصفا", description: "مفروشات جملة وقطاعي بسعر المصنع، وشحن لكل المحافظات.", images: [{ url: "/og.jpg", width: 1200, height: 630, type: "image/jpeg", alt: "مصنع الصفا للمفروشات، مفروشات جملة بسعر المصنع في المحلة الكبرى" }] },
};

async function Catalog() {
  const [products, bundles] = await Promise.all([getProducts(), getBundles()]);
  // الرئيسية بتستخدم أول صورة بس من كل منتج، فمش محتاجين نبعت كل صور المنتج (وكمان اللي معاهم في السلة)
  // للمتصفح: 837 منتج × 4 صور = حوالي نص ميجا في الـ HTML ببلاش.
  const slim = products.map((p) => (p.images.length > 1 ? { ...p, images: p.images.slice(0, 1) } : p));
  return <HomeClient products={slim} bundles={bundles} />;
}

// هيكل التحميل بنفس شكل الصفحة (هيرو + شريط + شبكة كروت)
function Skeleton() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="جاري التحميل">
      <div className="rounded-3xl bg-gray-200 h-80 mb-4" />
      <div className="rounded-2xl bg-gray-200 h-14 mb-8" />
      <div className="rounded-2xl bg-gray-200 h-48 mb-8" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl bg-white border border-[color:var(--line)] overflow-hidden">
            <div className="aspect-square bg-gray-200" />
            <div className="p-4 space-y-2"><div className="h-3 bg-gray-200 rounded w-1/3" /><div className="h-4 bg-gray-200 rounded" /><div className="h-4 bg-gray-200 rounded w-2/3" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Catalog />
    </Suspense>
  );
}
