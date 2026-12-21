import type { MetadataRoute } from "next";
import { getProducts } from "./lib/products";
import { getBundles } from "./lib/bundles";
import { SITE_URL } from "./lib/seo";
import { categoriesOf } from "./lib/categories";
import { PER_PAGE } from "./lib/category-filter";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, bundles] = await Promise.all([getProducts(), getBundles()]);
  // أحدث منتج = أحدث تعديل حقيقي للكتالوج (أصدق من تاريخ البناء اللي بيتغير كل مرة)
  const newest = (list: { created_at?: string | null }[]) =>
    list.reduce<number>((t, p) => {
      const d = p.created_at ? new Date(p.created_at).getTime() : 0;
      return d > t ? d : t;
    }, 0);
  const siteDate = newest(products);
  const stamp = (ms: number) => (ms ? { lastModified: new Date(ms) } : {});
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1, ...stamp(siteDate) },
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/contact`, changeFrequency: "monthly", priority: 0.4 },
    ...["faq", "shipping", "returns", "privacy", "terms"].map((s) => ({ url: `${SITE_URL}/${s}`, changeFrequency: "yearly" as const, priority: 0.3 })),
    ...(bundles.length ? [{ url: `${SITE_URL}/bride`, changeFrequency: "weekly" as const, priority: 0.8, ...stamp(newest(bundles)) }] : []),
  ];
  const catList = categoriesOf(products);
  const cats: MetadataRoute.Sitemap = catList.map((c) => ({ url: `${SITE_URL}/category/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.9, ...stamp(newest(c.items)) }));
  // صفحات الأقسام ٢ وما بعدها: كل صفحة ليها رابطها الخاص (?page=N) وكلها في الخريطة
  const catPages: MetadataRoute.Sitemap = catList.flatMap((c) => {
    const pages = Math.ceil(c.count / PER_PAGE);
    return Array.from({ length: Math.max(0, pages - 1) }, (_, i) => ({
      url: `${SITE_URL}/category/${c.slug}?page=${i + 2}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
      ...stamp(newest(c.items)),
    }));
  });
  const items: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${SITE_URL}/product/${p.id}`,
    ...(p.created_at ? { lastModified: new Date(p.created_at) } : {}),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));
  return [...pages, ...cats, ...catPages, ...items];
}
