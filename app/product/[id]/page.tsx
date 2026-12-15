import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getProducts } from "../../lib/products";
import { categoryInfo, categorySlug } from "../../lib/categories";
import { SITE_URL, absImg, productLd, productTitle } from "../../lib/seo";
import { norm, parsePrice } from "../../lib/utils";
import ProductClient from "./ProductClient";

export async function generateStaticParams() {
  const products = await getProducts();
  const ids = products.map((p) => ({ id: String(p.id) }));
  return ids.length ? ids : [{ id: "0" }];
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const p = (await getProducts()).find((x) => x.id === Number(id));
  if (!p) return { title: "المنتج غير موجود", robots: { index: false, follow: false } };
  const name = productTitle(p.description);
  // لو فيه منتج تاني بنفس الاسم، بنميّز العنوان بالكود عشان جوجل ميشوفهمش مكررين
  const duplicated = (await getProducts()).some((x) => x.id !== p.id && norm(productTitle(x.description)) === norm(name));
  const title = duplicated ? `${name} - كود ${p.id}` : name;
  const details = p.description.split("|").slice(1).map((s) => s.trim()).filter(Boolean).join("، ");
  const price = parsePrice(p.price);
  const desc = `${title} من مصنع الصفا للمفروشات${Number.isFinite(price) && price > 0 ? ` بسعر ${price.toLocaleString("en-US")} ج.م` : ""}. ${p.category}، شحن لكل المحافظات.${details ? ` ${details.slice(0, 80)}` : ""}`;
  const img = p.images[0] ? absImg(p.images[0]) : undefined;
  return {
    title,
    description: desc,
    alternates: { canonical: `/product/${p.id}` },
    openGraph: { type: "website", locale: "ar_EG", title, description: desc, url: `/product/${p.id}`, ...(img ? { images: [{ url: img }] } : {}) },
    twitter: { card: "summary_large_image", title, description: desc, ...(img ? { images: [img] } : {}) },
  };
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const products = await getProducts();
  const product = products.find((p) => p.id === Number(id)) ?? null;
  if (!product) notFound(); // صفحة 404 حقيقية بدل صفحة بتقول "مش موجود" بكود 200
  const suggested = products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);
  const label = categoryInfo(product.category).label, catUrl = `/category/${categorySlug(product.category)}`;
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "الرئيسية", item: `${SITE_URL}/` },
    { "@type": "ListItem", position: 2, name: label, item: `${SITE_URL}${catUrl}` },
    { "@type": "ListItem", position: 3, name: productTitle(product.description), item: `${SITE_URL}/product/${product.id}` } ] };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productLd(product)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs) }} />
      <nav aria-label="مسار التنقل" className="text-sm text-gray-500 mb-4"><Link href="/" className="hover:underline">الرئيسية</Link> <span>›</span> <Link href={catUrl} className="hover:underline">{label}</Link></nav>
      <ProductClient product={product} suggested={suggested} />
    </>
  );
}

export default function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="animate-pulse max-w-6xl mx-auto h-96 rounded-2xl bg-gray-200" />}>
      <Content params={params} />
    </Suspense>
  );
}
