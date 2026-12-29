import { Suspense } from "react";
import type { Metadata } from "next";
import { getProducts } from "../lib/products";
import Catalogue, { type CatalogueParams } from "../components/Catalogue";
import { PAGE_SIZE } from "../lib/pagination";

const BASE = "https://elsafafactory.com";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? (v[0] ?? "") : (v ?? ""));

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const sp = await searchParams;
  const page = Math.max(1, Number(one(sp.page)) || 1);
  const cat = one(sp.cat);
  const q = one(sp.q);
  // أي فلتر أو بحث = صفحة مش للفهرسة (زي صفحات الأقسام المفلترة بالظبط).
  // الصفحة النضيفة /products وترقيم الصفحات بس هما اللي بيتفهرسوا.
  const filtered = Boolean(q || cat || one(sp.collection) || one(sp.min) || one(sp.max) || one(sp.sort) || one(sp.pieces) || one(sp.size));
  // الترقيم النضيف بس هو اللي بيشاور على نفسه؛ أي بحث أو فلتر أو ترتيب noindex وكانونيكاله الكتالوج الأصلي
  const canonical = !filtered && page > 1 ? `${BASE}/products?page=${page}` : `${BASE}/products`;
  const title = q
    ? `نتائج البحث عن «${q}»`
    : cat
      ? `${cat} — كل المنتجات`
      : page > 1
        ? `كل المنتجات — صفحة ${page}`
        : "كل المنتجات — مفروشات جملة بسعر المصنع";
  return {
    title,
    description: "كتالوج مصنع الصفا كامل: أطقم سرير، بطاطين، كوفرتات، فوط وبشاكير، ومفروشات العرائس بأسعار الجملة، مع تصفح حسب القسم والترتيب بالسعر.",
    alternates: { canonical },
    ...(filtered ? { robots: { index: false, follow: true } } : {}),
    openGraph: { type: "website", locale: "ar_EG", siteName: "مصنع الصفا للمفروشات", url: canonical, title, description: "كتالوج مصنع الصفا كامل بأسعار الجملة." },
  };
}

function Skeleton() {
  return (
    <div>
      <div className="h-8 w-48 rounded-lg bg-[color:var(--stone)] mb-4" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="shop-card h-[320px] animate-pulse bg-[color:var(--stone)]" />
        ))}
      </div>
    </div>
  );
}

// قراءة searchParams لازم تكون جوه Suspense (cacheComponents): القشرة بتتكاش، والفلاتر بتتحسب لكل طلب
async function Products({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const products = await getProducts();
  // نفس ترتيب الرئيسية القديم (home_order اللي أودي ظابطه)، والباقي بعده
  const ordered = [...products].sort((a, b) => (a.home_order ?? Number.MAX_SAFE_INTEGER) - (b.home_order ?? Number.MAX_SAFE_INTEGER));
  // بنبعت الاسم والنقط (قبل ||) وبنسيب فقرة الشرح الطويلة على السيرفر: ٤٠٪ أقل نص في الصفحة،
  // والبحث لسه بيلاقي الاسم والقسم والنقط. الصورة الأولى بس زي الأول.
  // بنشيل كمان الحقول اللي المتصفح مش بيستخدمها (تاريخ الإنشاء وترتيب المخزن) — ٨٥٣ منتج × حقلين = وزن زيادة
  const slim = ordered.map((p) => ({ ...p, description: p.description.split("||")[0].trim(), images: p.images.slice(0, 1), created_at: null, sort_order: null, home_order: null }));

  const sortRaw = one(sp.sort);
  const initial: CatalogueParams = {
    q: one(sp.q),
    cat: one(sp.cat),
    collection: one(sp.collection),
    min: one(sp.min),
    max: one(sp.max),
    sort: sortRaw === "asc" || sortRaw === "desc" ? sortRaw : "default",
    page: Math.max(1, Number(one(sp.page)) || 1),
  };

  // بيانات منظمة: أول ٢٤ منتج في الكتالوج (نفس صفحة ١) بترتيبها
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "كتالوج مصنع الصفا",
    numberOfItems: slim.length,
    itemListElement: slim.slice(0, PAGE_SIZE).map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${BASE}/product/${p.id}`,
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Catalogue products={slim} initial={initial} />
    </>
  );
}

// الترقيم اللي بره المدى بيرجع 404 من proxy.ts قبل ما الصفحة تتبني، فالستاتس بيتحدد
// من غير ما نستنى searchParams هنا — الاستناه هنا كان بيمنع الصفحة من الستريم (Next بتحذّر منه).
export default function Page({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Products searchParams={searchParams} />
    </Suspense>
  );
}
