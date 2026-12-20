import { Suspense } from "react";
import { getProducts } from "./lib/products";
import { getBundles } from "./lib/bundles";
import HomeClient from "./components/HomeClient";
import HomeSkeleton from "./components/HomeSkeleton";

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

// هيكل التحميل (كومبوننت كلاينت عشان يقدر يعرض زرار إعادة تحميل لو المحتوى اتأخر)
function Skeleton() {
  return <HomeSkeleton />;
}

export default function Page() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Catalog />
    </Suspense>
  );
}
