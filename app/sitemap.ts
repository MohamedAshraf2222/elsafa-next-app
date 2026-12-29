import type { MetadataRoute } from "next";
import { getProducts } from "./lib/products";
import { getBundles } from "./lib/bundles";
import { SITE_URL } from "./lib/seo";
import { categoriesOf } from "./lib/categories";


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
  // lastmod بيتكتب بس لما يكون فيه تاريخ حقيقي للمنتج أو للقسم.
  // ٨٢٢ منتج من ٨٥٣ مالهمش created_at خالص، وكانوا كلهم بياخدوا تاريخ واحد (تاريخ آخر تعديل
  // للكتالوج) — وده بيدرّب جوجل إنه يتجاهل lastmod في الخريطة كلها. الأصدق إننا نسيبها فاضية
  // لما التاريخ مجهول، بدل ما نكتب تاريخ مش بتاع الصفحة.
  const stamp = (ms?: number | null): { lastModified?: Date } => (ms ? { lastModified: new Date(ms) } : {});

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
  // صفحات الترقيم (?page=N) مابقتش في الخريطة: جوجل كان بيعتبرها صفحات مكررة،
  // وهي بتوصل منه links عادية من الكتالوج نفسه. الخريطة بقت للمحتوى الحقيقي بس.
  const catList = categoriesOf(products);
  const cats: MetadataRoute.Sitemap = catList.map((c) => ({ url: catUrl(c.slug), changeFrequency: "weekly" as const, priority: 0.9, ...stamp(newest(c.items)) }));
  const items: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${SITE_URL}/product/${p.id}`,
    ...stamp(p.created_at ? new Date(p.created_at).getTime() : null),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));
  return [...pages, ...cats, ...items];
}
