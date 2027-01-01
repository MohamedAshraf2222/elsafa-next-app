import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getProducts } from "../lib/products";
import { categoriesOf } from "../lib/categories";
import { imgSrc } from "../lib/utils";
import { pageMeta } from "../lib/seo";
import SmartImg from "../components/SmartImg";

// صفحة كل الأقسام: بديل زرار «كل الأقسام» اللي كان بيودّي على /products.
// بتعرض الـ١٣ قسم بأسمائهم وأعدادهم في شبكة، وآخر خانة «كل المنتجات».
// المقاسات على الموبايل زي باقي الموقع: عنوان page-h1 (١٨px)، شبكة ٤ في السطر،
// كارت بصورة مربعة + اسم + عدد.
export const metadata = pageMeta(
  "كل الأقسام",
  "كل أقسام مصنع الصفا للمفروشات في المحلة الكبرى: أطقم سرير، بطاطين، كوفرتات، فوط، برانس، مفارش — بعدد منتجات كل قسم وبسعر المصنع.",
  "/categories"
);

export default async function CategoriesPage() {
  const products = await getProducts();
  // الأكبر الأول: القسم اللي فيه منتجات أكتر هو اللي الناس بتدور عليه أكتر
  const cats = categoriesOf(products).sort((a, b) => b.count - a.count);
  const total = products.length;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-4 sm:mb-6">
        <h1 className="page-h1 text-3xl md:text-4xl font-extrabold" style={{ color: "var(--ink)" }}>كل الأقسام</h1>
        <p className="page-sub mt-1 text-sm text-gray-600 tabular-nums">
          {cats.length} قسم · {total} منتج — اختار القسم تشوف كل منتجاته
        </p>
      </div>

      <div className="grid grid-cols-4 gap-x-2.5 gap-y-4 md:grid-cols-6">
        {cats.map((c) => {
          const cover = c.cover || c.items.find((p) => p.images?.[0])?.images[0] || "";
          return (
            <Link key={c.slug} href={`/category/${c.slug}`} className="group flex flex-col items-center gap-1">
              {/* relative إلزامي: الصورة بترسم بـnext/image fill */}
              <span className="relative block w-full overflow-hidden rounded-xl" style={{ aspectRatio: "1 / 0.84", background: "var(--stone)" }}>
                {cover && (
                  <SmartImg
                    src={imgSrc(cover)}
                    alt={`قسم ${c.label}`}
                    sizes="(min-width: 768px) 160px, 88px"
                    quality={75}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                )}
              </span>
              <span className="text-[10px] font-semibold leading-[1.15] text-center line-clamp-2 min-h-[23px]" style={{ color: "var(--ink)" }}>
                {c.label}
              </span>
              <span className="text-[10px] leading-none text-gray-500 tabular-nums">{c.count}</span>
            </Link>
          );
        })}

        {/* كل المنتجات: خانة أخيرة بلون المصنع */}
        <Link href="/products" className="group flex flex-col items-center gap-1">
          <span
            className="relative block w-full overflow-hidden rounded-xl grid place-items-center text-center px-1"
            style={{ aspectRatio: "1 / 0.84", background: "var(--forest)", color: "#fff" }}
          >
            <span className="text-[11px] font-extrabold leading-tight">كل<br />المنتجات</span>
          </span>
          <span className="text-[10px] font-semibold leading-[1.15] text-center line-clamp-2 min-h-[23px]" style={{ color: "var(--ink)" }}>
            الكتالوج كامل
          </span>
          <span className="text-[10px] leading-none text-gray-500 tabular-nums">{total}</span>
        </Link>
      </div>

      <Link href="/products" className="mt-8 inline-flex items-center gap-1.5 text-[13px] font-bold" style={{ color: "var(--brass-ink)" }}>
        <ArrowLeft size={14} /> شوف كل المنتجات في صفحة واحدة
      </Link>
    </div>
  );
}
