import type { MetadataRoute } from "next";
import { getProducts } from "./lib/products";
import { getBundles } from "./lib/bundles";
import { SITE_URL } from "./lib/seo";
import { categoriesOf } from "./lib/categories";
import { PER_PAGE } from "./lib/category-filter";

// لينك القسم: المسار العربي بيتعمله encodeURIComponent عشان الـXML يطلع صالح
// وكل <loc> يبقى لينك صح يفتح في المتصفح زي ما هو.
const catUrl = (slug: string, q = "") => `${SITE_URL}/category/${encodeURIComponent(slug)}${q}`;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, bundles] = await Promise.all([getProducts(), getBundles()]);
  // أحدث منتج = أحدث تعديل حقيقي للكتالوج (أصدق من تاريخ البناء اللي بيتغير كل مرة)
  const newest = (list: { created_at?: string | null }[]) =>
    list.reduce<number>((t, p) => {
      const d = p.created_at ? new Date(p.created_at).getTime() : 0;
      return d > t ? d : t;
    }, 0);
  const siteDate = Math.max(newest(products), newest(bundles));
  // كل لينك لازم يكون فيه lastmod. المنتج اللي ليه created_at بياخد تاريخه،
  // واللي created_at بتاعه null بياخد تاريخ آخر تعديل معروف للكتالوج (مش تاريخ مخترع لكل منتج).
  const stamp = (ms?: number | null): { lastModified: Date } => ({ lastModified: new Date(ms || siteDate || Date.now()) });

  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1, ...stamp(siteDate) },
    // صفحة المنتجات (الكتالوج الكامل) — صفحة أولى + صفحات الترقيم كلها في الخريطة
    { url: `${SITE_URL}/products`, changeFrequency: "daily", priority: 0.9, ...stamp(siteDate) },
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.4, ...stamp(siteDate) },
    { url: `${SITE_URL}/contact`, changeFrequency: "monthly", priority: 0.4, ...stamp(siteDate) },
    // صفحة هبوط لبحث «مفروشات المحلة» — صفحة ثابتة بتتغير مع الكتالوج
    { url: `${SITE_URL}/mahalla`, changeFrequency: "monthly", priority: 0.8, ...stamp(siteDate) },
    ...["faq", "shipping", "returns", "privacy", "terms"].map((s) => ({ url: `${SITE_URL}/${s}`, changeFrequency: "yearly" as const, priority: 0.3, ...stamp(siteDate) })),
    ...(bundles.length ? [{ url: `${SITE_URL}/bride`, changeFrequency: "weekly" as const, priority: 0.8, ...stamp(newest(bundles)) }] : []),
  ];
  // صفحات ترقيم /products: صفحة لكل ٢٤ منتج، كل واحدة رابطها ?page=N
  const PRODUCTS_PER_PAGE = 24;
  const productsPages: MetadataRoute.Sitemap = Array.from(
    { length: Math.max(0, Math.ceil(products.length / PRODUCTS_PER_PAGE) - 1) },
    (_, i) => ({ url: `${SITE_URL}/products?page=${i + 2}`, changeFrequency: "weekly" as const, priority: 0.6, ...stamp(siteDate) })
  );
  const catList = categoriesOf(products);
  const cats: MetadataRoute.Sitemap = catList.map((c) => ({ url: catUrl(c.slug), changeFrequency: "weekly" as const, priority: 0.9, ...stamp(newest(c.items)) }));
  // صفحات الأقسام ٢ وما بعدها: كل صفحة ليها رابطها الخاص (?page=N) وكلها في الخريطة
  const catPages: MetadataRoute.Sitemap = catList.flatMap((c) => {
    const pages = Math.ceil(c.count / PER_PAGE);
    return Array.from({ length: Math.max(0, pages - 1) }, (_, i) => ({
      url: catUrl(c.slug, `?page=${i + 2}`),
      changeFrequency: "weekly" as const,
      priority: 0.7,
      ...stamp(newest(c.items)),
    }));
  });
  const items: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${SITE_URL}/product/${p.id}`,
    ...stamp(p.created_at ? new Date(p.created_at).getTime() : siteDate),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));
  return [...pages, ...productsPages, ...cats, ...catPages, ...items];
}
