import { getProducts } from "../../lib/products";
import { imgSrc, titleOf } from "../../lib/utils";
import { normalizeArabic, type SearchDoc } from "../../lib/search";

// فهرس البحث: الكتالوج كله في ملف واحد صغير، الزائر بيجيبه مرة واحدة ويخزنه في المتصفح،
// فمفيش أي طلب للسيرفر مع كل حرف بيكتبه. والرد نفسه بيتكاش ساعة على السيرفر.
// ملاحظة: مفيش segment config هنا (revalidate/dynamic) — مع cacheComponents في Next 16
// التصدير من النوع ده بيرمي خطأ، والكاش بيتظبط من الهيدر اللي تحت.

export async function GET() {
  const products = await getProducts();
  const docs: SearchDoc[] = products.map((p) => {
    const name = titleOf(p.description);
    return {
      id: p.id,
      name,
      code: String(p.id),
      price: p.price,
      img: imgSrc(p.images?.[0] || ""),
      cat: p.category,
      norm: normalizeArabic(`${name} ${p.category}`),
      // نفس اللي فوق بس مقسوم ٣ أجزاء، عشان الترتيب: الاسم الأول، وبعده القسم، وبعده الوصف
      nm: normalizeArabic(name),
      ct: normalizeArabic(p.category),
      ds: normalizeArabic(p.description),
    };
  });
  return Response.json(
    { v: docs.length, docs },
    { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } }
  );
}
