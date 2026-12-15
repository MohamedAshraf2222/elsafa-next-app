import type { MetadataRoute } from "next";
import { getProducts } from "./lib/products";
import { getBundles } from "./lib/bundles";
import { SITE_URL } from "./lib/seo";
import { categoriesOf } from "./lib/categories";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, bundles] = await Promise.all([getProducts(), getBundles()]);
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/contact`, changeFrequency: "monthly", priority: 0.4 },
    ...["faq", "shipping", "returns", "privacy", "terms"].map((s) => ({ url: `${SITE_URL}/${s}`, changeFrequency: "yearly" as const, priority: 0.3 })),
    ...(bundles.length ? [{ url: `${SITE_URL}/bride`, changeFrequency: "weekly" as const, priority: 0.8 }] : []),
  ];
  const cats: MetadataRoute.Sitemap = categoriesOf(products).map((c) => ({ url: `${SITE_URL}/category/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.9 }));
  const items: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${SITE_URL}/product/${p.id}`,
    ...(p.created_at ? { lastModified: new Date(p.created_at) } : {}),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));
  return [...pages, ...cats, ...items];
}
