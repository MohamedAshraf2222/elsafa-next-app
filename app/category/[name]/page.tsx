import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { getProducts } from "../../lib/products";
import { categoriesOf, safeDecode } from "../../lib/categories";
import { SITE_URL, abs, productTitle } from "../../lib/seo";
import { SITE, imgSrc, waLink } from "../../lib/utils";
import SmartImg from "../../components/SmartImg";

async function load(name: string) {
  const cats = categoriesOf(await getProducts());
  const slug = safeDecode(name);
  return { cats, cat: cats.find((c) => c.slug === slug) };
}

export async function generateStaticParams() {
  const cats = categoriesOf(await getProducts());
  return cats.length ? cats.map((c) => ({ name: c.slug })) : [{ name: "x" }];
}

export async function generateMetadata({ params }: { params: Promise<{ name: string }> }): Promise<Metadata> {
  const { cat } = await load((await params).name);
  if (!cat) return { title: "القسم غير موجود", robots: { index: false, follow: false } };
  const from = Number.isFinite(cat.min) ? ` بأسعار تبدأ من ${cat.min.toLocaleString("en-US")} ج.م` : "";
  const title = `${cat.label} جملة في المحلة الكبرى`;
  const description = `${cat.label} بسعر المصنع من مصنع الصفا بالمحلة الكبرى: ${cat.count} منتج${from}. شحن لكل المحافظات، واطلب على واتساب.`;
  const img = cat.cover ? abs(imgSrc(cat.cover)) : undefined;
  return {
    title, description, alternates: { canonical: `/category/${cat.slug}` },
    openGraph: { type: "website", locale: "ar_EG", title, description, url: `/category/${cat.slug}`, ...(img ? { images: [{ url: img }] } : {}) },
  };
}

async function Content({ params }: { params: Promise<{ name: string }> }) {
  const { cats, cat } = await load((await params).name);
  if (!cat) notFound();
  const url = `${SITE_URL}/category/${cat.slug}`;
  const ld = [
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "الرئيسية", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: cat.label, item: url } ] },
    { "@context": "https://schema.org", "@type": "CollectionPage", name: `${cat.label} جملة`, url, mainEntity: { "@type": "ItemList",
      itemListElement: cat.items.slice(0, 30).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/product/${p.id}`, name: productTitle(p.description) })) } },
  ];
  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <nav aria-label="مسار التنقل" className="text-sm text-gray-500 mb-4"><Link href="/" className="hover:underline">الرئيسية</Link> <span>›</span> <span className="text-gray-800">{cat.label}</span></nav>
      <h1 className="text-[28px] lg:text-[36px] font-extrabold mb-3">{cat.label} جملة من مصنع الصفا</h1>
      <p className="text-gray-700 leading-loose max-w-3xl mb-2">
        {cat.intro} عندنا {cat.count} منتج في القسم{Number.isFinite(cat.min) ? `، وأسعارهم من ${cat.min.toLocaleString("en-US")} إلى ${cat.max.toLocaleString("en-US")} ج.م` : ""}. المصنع في {SITE.address.split("،")[0]} وبنشحن لكل محافظات مصر.
      </p>
      <a href={waLink(`مرحباً، عايز أستفسر عن ${cat.label} بالجملة`)} target="_blank" rel="noopener noreferrer" className="btn-accent px-5 py-2.5 inline-flex items-center gap-2 mb-8"><MessageCircle size={18} /> اسأل على واتساب</a>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
        {cat.items.map((p, i) => (
          <Link key={p.id} href={`/product/${p.id}`} className="group block h-full">
            <article className="h-full flex flex-col bg-white border border-[color:var(--line)] rounded-2xl overflow-hidden hover:shadow-md transition-shadow">
              <div className="aspect-square bg-gray-100 overflow-hidden">
                {p.images?.[0] && <SmartImg src={imgSrc(p.images[0])} alt={p.description} loading={i < 4 ? "eager" : "lazy"} decoding="async" className="w-full h-full object-cover" />}
              </div>
              <div className="p-4 flex flex-col gap-1.5 flex-1">
                <h2 className="font-bold text-gray-900 line-clamp-2 leading-relaxed text-base">{productTitle(p.description)}</h2>
                <span className="text-xl font-extrabold price mt-auto">{p.price} <span className="text-sm text-gray-500 font-normal">ج.م</span></span>
              </div>
            </article>
          </Link>
        ))}
      </div>

      <section className="mt-12">
        <h2 className="text-xl font-extrabold mb-3">أقسام تانية</h2>
        <div className="flex flex-wrap gap-2">
          {cats.filter((c) => c.slug !== cat.slug).map((c) => <Link key={c.slug} href={`/category/${c.slug}`} className="px-4 py-2 rounded-full border border-[color:var(--line)] bg-white hover:shadow-sm text-sm font-semibold">{c.label} ({c.count})</Link>)}
        </div>
      </section>
    </div>
  );
}

export default function CategoryPage({ params }: { params: Promise<{ name: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="animate-pulse" aria-busy="true" aria-label="جاري التحميل">
          <div className="h-4 w-40 bg-gray-200 rounded mb-4" />
          <div className="h-9 w-2/3 bg-gray-200 rounded mb-3" />
          <div className="h-4 w-full max-w-3xl bg-gray-200 rounded mb-8" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="aspect-square rounded-2xl bg-gray-200" />)}
          </div>
        </div>
      }
    >
      <Content params={params} />
    </Suspense>
  );
}