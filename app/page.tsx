import { Suspense } from "react";
import { getProducts } from "./lib/products";
import { getBundles } from "./lib/bundles";
import HomeClient from "./components/HomeClient";
import HomeSkeleton from "./components/HomeSkeleton";

// عنوان الرئيسية: بيبدأ باسم المصنع (الناس بتدور عليه بالاسم) وبعده اللي بيدور عليه التجار،
// وفي الآخر الوعد اللي بيفرّقنا: أسعار المصنع والشحن. الوصف بيحط أرقام حقيقية من الكتالوج.
const HOME_TITLE = "مصنع الصفا للمفروشات — مفروشات جملة من المصنع بالمحلة الكبرى";
const HOME_DESC = "مفروشات جملة وقطاعي من المصنع مباشرة في المحلة الكبرى: أطقم سرير وبطاطين وكوفرتات وفوط وبشاكير، وشحن لكل محافظات مصر. اطلب على واتساب 01132877010";

export const metadata = {
  alternates: { canonical: "/" },
  title: { absolute: HOME_TITLE },
  description: HOME_DESC,
  openGraph: { type: "website" as const, locale: "ar_EG", siteName: "مصنع الصفا للمفروشات", url: "/", title: HOME_TITLE, description: HOME_DESC, images: [{ url: "/og.jpg", width: 1200, height: 630, type: "image/jpeg", alt: "مصنع الصفا للمفروشات، مفروشات جملة بسعر المصنع في المحلة الكبرى" }] },
  twitter: { card: "summary_large_image" as const, title: HOME_TITLE, description: HOME_DESC, images: ["/og.jpg"] },
};

async function Catalog() {
  const [products, bundles] = await Promise.all([getProducts(), getBundles()]);
  // ترتيب الرئيسية: المنتجات اللي ليها رقم home_order الأول (بالترتيب اللي اتعمل في صفحة «ترتيب المنتجات»)،
  // والباقي بعدهم بنفس ترتيبه القديم. الترتيب في JS مستقر، فالصفوف اللي مالهاش رقم مابتتبدلش أماكنها.
  const home = [...products].sort((a, b) => (a.home_order ?? Number.MAX_SAFE_INTEGER) - (b.home_order ?? Number.MAX_SAFE_INTEGER));
  // الرئيسية بتستخدم أول صورة بس من كل منتج، فمش محتاجين نبعت كل صور المنتج (وكمان اللي معاهم في السلة)
  // للمتصفح: 837 منتج × 4 صور = حوالي نص ميجا في الـ HTML ببلاش.
  // الرئيسية بتعرض الاسم بس من الوصف، فمش محتاجين نبعت الفقرات الطويلة (٢٠٩ ألف حرف → ٢٦ ألف).
  // نفس الشيء للصور: أول صورة بس. الاسم اللي بيتخزن في السلة هو نفسه من غير أي فرق.
  const slim = home.map((p) => ({ ...p, description: p.description.split("|")[0].trim(), images: p.images.slice(0, 1), created_at: null, sort_order: null }));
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
