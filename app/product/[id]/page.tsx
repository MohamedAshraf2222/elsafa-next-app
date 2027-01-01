import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { fetchImageColors, getAllProductsIncludingHidden, getProducts, getTitleCounts } from "../../lib/products";
import { publicClient, supabaseConfigured } from "../../lib/supabase-server";
import { categoryInfo, categorySlug } from "../../lib/categories";
import { SITE_URL, absImg, productLd, productTitle } from "../../lib/seo";
import { norm, parsePrice, waLink } from "../../lib/utils";
import ProductClient from "./ProductClient";

// عدد صفحات المنتجات اللي بتتبني وقت الـbuild. الباقي بيتعمل عند أول طلب وبيتكاش
// بنفس use cache + cacheTag("products")، فالزائر ومحرك البحث مش شايفين فرق.
// السبب: بناء ٩١٠ صفحة ساكنة بيعدّي ٢ جيجا هيب (حوالي ٣.٣ ميجا لكل صفحة) والبناء بيفشل بـOOM.
// ٢٥٠ صفحة = حوالي ٢٧٠ صفحة ساكنة إجمالاً، وده بيفضل جوّه الهيب الافتراضي بأمان.
const PRERENDER_LIMIT = 250;

export async function generateStaticParams() {
  const products = await getProducts();
  const ids = products.slice(0, PRERENDER_LIMIT).map((p) => ({ id: String(p.id) }));
  return ids.length ? ids : [{ id: "0" }];
}

// وصف جوجل والـOG: الحد ١٥٥ حرف، بس القطع على آخر جملة كاملة أو آخر كلمة كاملة،
// مش في نص كلمة. قبل كده كان القطع ثابت عند ١٥٥ فكل صفحة كانت بتخلص بـ«...من مصنع الصف».
const META_MAX = 155;
// أدوات الربط اللي لو وقفنا عندها يبقى الوصف ناقص: «... من» أو «... و»
const DANGLING_TAIL = /(^|\s)(و|أو|من|في|على|إلى|عن|مع|ثم|كما|حتى|بين|خلال|عند|لـ|بـ|كـ)$/u;

function clipMeta(raw: string, max = META_MAX): string {
  const text = raw.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const head = text.slice(0, max);
  // ١) لو فيه جملة كاملة بتخلص جوه الحد، نقف عندها: أنضف من نص مقطوع في النص
  const stop = head.match(/^[\s\S]*[.؟!](?=\s|$)/);
  if (stop && stop[0].length - 1 >= Math.floor(max * 0.55)) return stop[0].trim();
  // ٢) مفيش جملة كاملة: نرجع لآخر كلمة كاملة، ونشيل أي أداة أو ترقيم معلق في الآخر
  let cut = head;
  if (text[max] && !/\s/.test(text[max]) && cut.lastIndexOf(" ") > 0) cut = cut.slice(0, cut.lastIndexOf(" "));
  for (let i = 0; i < 4; i++) {
    const before = cut;
    cut = cut.replace(/[\s،,؛;:\-–—/|]+$/u, "").replace(DANGLING_TAIL, "").trim();
    if (cut === before) break;
  }
  return cut ? `${cut}…` : `${head.trim()}…`;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const p = (await getProducts()).find((x) => x.id === Number(id));
  if (!p) return { title: "المنتج غير موجود", robots: { index: false, follow: false } };
  const name = productTitle(p.description);
  // لو فيه منتج تاني بنفس الاسم، بنميّز العنوان بالكود عشان جوجل ميشوفهمش مكررين
  // «فيه منتج تاني بنفس الاسم؟» — بنقرا خريطة الأسماء المحسوبة مرة واحدة في الكاش،
  // مش بنلف على كل المنتجات جوه كل صفحة منتج.
  const counts = await getTitleCounts();
  const duplicated = (counts[norm(name)] ?? 0) > 1;
  const title = duplicated ? `${name} - كود ${p.id}` : name;
  const [head, ...rest] = p.description.split("||");
  const paragraph = rest.join("||").trim();
  const details = head.split("|").slice(1).map((s) => s.trim()).filter(Boolean).join("، ");
  const price = parsePrice(p.price);
  const base = `${title} من مصنع الصفا للمفروشات${Number.isFinite(price) && price > 0 ? ` بسعر ${price.toLocaleString("en-US")} ج.م` : ""}. ${p.category}، شحن لكل المحافظات.`;
  // الفقرة بقت وصف الصفحة في جوجل، ومن غيرها السلوك القديم زي ما هو.
  // القطع بقى على كلمة/جملة كاملة (clipMeta) بدل slice(0, 155) اللي كان بيكسر الكلمة.
  const desc = clipMeta(paragraph ? `${base} ${paragraph}` : `${base}${details ? ` ${clipMeta(details, 80)}` : ""}`);
  const img = p.images[0] ? absImg(p.images[0]) : undefined;
  // العنوان: الاسم + السعر + «| مصنع الصفا». اللاحقة القصيرة بتفضي حروف للسعر
  // على الأسماء الطويلة، والاسم الكامل للبراند لسه في العنوان الرئيسي وفي الـschema.
  // absolute عشان قالب الموقع مايضيفش اللاحقة الطويلة تاني.
  const priceBit = Number.isFinite(price) && price > 0 ? ` بسعر ${price.toLocaleString("en-US")} ج.م` : "";
  // لو الاسم مكرر بنضيف «- كود N» بس لو العنوان لسه هيقف تحت حد القطع في جوجل،
  // عشان السعر والبراند ميتقطعوش في الحالة دي.
  const SUFFIX = " | مصنع الصفا";
  const withCode = `${name} - كود ${p.id}${priceBit}${SUFFIX}`;
  const withPrice = `${name}${priceBit}${SUFFIX}`;
  // الأسماء الطويلة جداً: السعر بينزل للوصف (زي الأول) بدل ما يتقطع هو أو البراند في العنوان
  const titleTag = duplicated && withCode.length <= 60 ? withCode : withPrice.length <= 62 ? withPrice : `${name}${SUFFIX}`;
  return {
    title: { absolute: titleTag },
    description: desc,
    alternates: { canonical: `/product/${p.id}` },
    openGraph: { type: "website", locale: "ar_EG", title, description: desc, url: `/product/${p.id}`, ...(img ? { images: [{ url: img }] } : {}) },
    twitter: { card: "summary_large_image", title, description: desc, ...(img ? { images: [img] } : {}) },
  };
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const products = await getProducts();
  // لو الاستعلام ده وقع (شبكة/قاعدة بيانات) بنكمل بالكتالوج العادي بدل ما الصفحة تطلع فاضية
  const all = await getAllProductsIncludingHidden().catch(() => products); // عشان لو الرابط قديم والمنتج بقى مش متاح نقولها صريح
  const product = all.find((p) => p.id === Number(id)) ?? null;
  if (!product) notFound(); // صفحة 404 حقيقية بدل صفحة بتقول "مش موجود" بكود 200
  const suggested = products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);
  // لون كل صورة (image_colors) — لو العمود لسه مش موجود بترجع [] والتبديل بيتوقف لوحده
  const imageColors = supabaseConfigured ? await fetchImageColors(publicClient(), product.id) : [];
  const label = categoryInfo(product.category).label, catUrl = `/category/${categorySlug(product.category)}`;
  if (product.available === false) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <span className="inline-flex items-center rounded-full px-3 py-1 text-[12px] font-bold mb-4" style={{ background: "#FFEFD6", color: "#5D4200" }}>غير متاح للبيع دلوقتي</span>
        <h1 className="pdp-title page-h1 text-2xl font-extrabold text-gray-800 mb-3">{productTitle(product.description)}</h1>
        <p className="text-gray-600 leading-relaxed mb-6">المنتج ده مش متاح للطلب حالياً. كلمنا ونقولك إمتى يرجع، أو شوف باقي القسم.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <a href={waLink(`أستفسر عن: ${productTitle(product.description)} (كود ${product.id})`)} target="_blank" rel="noopener noreferrer" className="btn-accent btn-md inline-flex items-center gap-2">اسأل عنه على واتساب</a>
          <Link href={catUrl} className="btn-primary btn-md">باقي {label}</Link>
        </div>
      </div>
    );
  }
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "الرئيسية", item: `${SITE_URL}/` },
    { "@type": "ListItem", position: 2, name: label, item: `${SITE_URL}${catUrl}` },
    { "@type": "ListItem", position: 3, name: productTitle(product.description), item: `${SITE_URL}/product/${product.id}` } ] };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productLd(product)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs) }} />
      <nav aria-label="مسار التنقل" className="text-sm text-gray-500 mb-4"><Link href="/" className="hover:underline">الرئيسية</Link> <span>›</span> <Link href={catUrl} className="hover:underline">{label}</Link></nav>
      <ProductClient product={product} suggested={suggested} imageColors={imageColors} />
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
