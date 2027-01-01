import { Suspense } from "react";
import Link from "next/link";
import { Check, Gift, MessageCircle, Phone } from "lucide-react";
import { getBundles } from "../lib/bundles";
import { offerMath } from "../lib/offer";
import { getProducts } from "../lib/products";
import { categoriesOf } from "../lib/categories";
import { brideLd, pageMeta } from "../lib/seo";
import type { Bundle, Product } from "../lib/types";
import { SITE, fmtPrice, imgSrc, parsePrice, telLink, waLink } from "../lib/utils";
import BundleItems from "../components/BundleItems";
import OfferCountdown from "../components/OfferCountdown";
import OfferGate from "../components/OfferGate";
import SmartImg from "../components/SmartImg";

export const metadata = pageMeta("عروض جهاز العروسة من المصنع", "عروض جهاز العروسة من مصنع الصفا: مفروشات العروسة مجمّعة في باقات جاهزة بعدد الأصناف والقطع، بسعر المصنع، وشحن لكل المحافظات.", "/bride");

// أي رقم مكتوب في اسم أو وصف العرض بيتظبط على الأرقام الحقيقية من محتوى العرض نفسه
const withCounts = (text: string, kinds: number, pieces: number) =>
  (text ?? "")
    .replace(/[\u0660-\u0669\d]+(?=\s*قطعة)/g, String(pieces))
    .replace(/[\u0660-\u0669\d]+(?=\s*قطعه)/g, String(pieces))
    .replace(/[\u0660-\u0669\d]+(?=\s*صنف)/g, String(kinds));

// عدد القطع الحقيقي: بنقرا عدد القطع من اسم الصنف نفسه (مفرش 3 قطع = 3) ونضربه في الكمية.
// الأرقام اللي جنب «ك» (زي 6 ك) وزن مش قطع، فمش بتتحسب.
const AR_D = "٠١٢٣٤٥٦٧٨٩";
// استثناءات بالأرقام: منتجات عدد قطعها ثابت مهما كان اسمها مكتوب إيه
const PIECES_BY_ID: Record<number, number> = { 145: 4, 120: 4 };

const piecesOf = (name: string, id?: number) => {
  if (id && PIECES_BY_ID[id]) return PIECES_BY_ID[id];
  const raw = name || "";
  // البرنس بيتحسب ٤ قطع دايماً، حتى لو اسمه مفيهوش رقم
  if (/(?:^|\s)برن[سص](?!س)|(?:^|\s)برانس(?!س)/.test(raw)) return 4;
  const n = raw.replace(/[٠-٩]/g, (d) => String(AR_D.indexOf(d)));
  const m = n.match(/(\d+)\s*قط/);
  return m ? Number(m[1]) : 1;
};

// كل الأرقام اللي الباقة بتعرضها بتتحسب هنا مرة واحدة، عشان الصفحة والبيانات المنظمة
// ياخدوا نفس السعر ونفس عدد الأصناف والقطع بالظبط، ومفيش رقم يختلف بين الاتنين.
function bundleView(b: Bundle, byId: Map<number, Product>) {
  const comps = b.product_items.flatMap((it) => {
    const p = byId.get(it.id);
    return p ? [{ p, qty: it.qty, unit: parsePrice(p.price) || 0 }] : [];
  });
  // هدية العرض: منتج عادي في الكتالوج، بيظهر جوّا العرض بسعر 0، وبيتحسب في عدد الأصناف والقطع
  const gift = b.gift_id ? byId.get(b.gift_id) : undefined;
  // كل الأرقام من منتجات العرض نفسه (شوف offerMath)
  const giftPieces = gift ? piecesOf(gift.description.split("|")[0], gift.id) : 0;
  const kinds = new Set(comps.map((c) => c.p.id)).size + (gift ? 1 : 0);
  const m = offerMath(b.price, comps.map((c) => ({ unit: c.unit, qty: c.qty })));
  const pieces = comps.reduce((n, c) => n + piecesOf(c.p.description.split("|")[0], c.p.id) * c.qty, 0) + giftPieces;
  const covers = comps.map((c) => c.p.images[0]).filter(Boolean).slice(0, 4);
  const msg =
    `أريد طلب عرض العروسة: ${withCounts(b.title, kinds, pieces)}\n` +
    comps.map((c) => `• ${c.p.description.split("|")[0].trim()} × ${c.qty}`).join("\n") +
    (gift ? `\nهدية مع العرض: ${gift.description.split("|")[0].trim()}` : "") +
    (m.price > 0 ? `\nسعر العرض: ${m.price.toLocaleString("en-US")} ج.م` : "");
  return { comps, kinds, m, pieces, covers, msg, gift };
}

async function List() {
  const [bundles, products] = await Promise.all([getBundles(), getProducts()]);
  const byId = new Map(products.map((p) => [p.id, p]));

  if (bundles.length === 0) {
    return (
      <div className="shop-card text-center py-16 px-6">
        <h2 className="text-xl font-bold text-gray-700 mb-2">مفيش عروض متاحة حالياً</h2>
        <p className="text-gray-500 mb-6">كلمنا ونجهّزلك عرض على حسب طلبك.</p>
        <a href={waLink("أريد الاستفسار عن عرض العروسة")} target="_blank" rel="noopener noreferrer" className="btn-accent btn-md inline-flex items-center gap-2">
          <MessageCircle size={20} /> كلمنا على واتساب
        </a>
      </div>
    );
  }

  const views = bundles.map((b) => bundleView(b, byId));
  // البيانات المنظمة للصفحة: نفس الباقات اللي فوق، بنفس الاسم والسعر والصور الظاهرة
  const ld = brideLd(
    bundles.map((b, i) => ({
      title: withCounts(b.title, views[i].kinds, views[i].pieces),
      description: withCounts(b.description, views[i].kinds, views[i].pieces),
      price: views[i].m.price,
      images: views[i].covers.length ? views[i].covers : b.images,
    }))
  );

  return (
    <div className="space-y-5 md:space-y-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      {bundles.map((b, i) => {
        const { comps, kinds, m, pieces, covers, msg, gift } = views[i];
        const price = m.price;

        return (
          <OfferGate key={b.id} endsAt={b.offer_ends_at}>
          <article className="rise shop-card" style={{ "--i": Math.min(i, 6) } as React.CSSProperties}>
            {/* الهيدر: صور المنتجات + العنوان */}
            <div className="grid md:grid-cols-5">
              {/* الموبايل: العنوان والسعر وزرار الطلب قبل الصور، عشان الزرار ميتأخرش */}
              <div className="order-2 md:order-1 md:col-span-2 p-4">
                {covers.length > 0 ? (
                  <div className={`grid gap-2 ${covers.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
                    {covers.map((c, j) => (
                      <div key={j} className={`relative overflow-hidden rounded-2xl ${covers.length > 1 ? "h-36" : "h-72"}`}>
                        <SmartImg src={imgSrc(c)} alt={`${withCounts(b.title, kinds, pieces)} — صورة ${j + 1} من العرض`} quality={90} loading={i === 0 ? "eager" : "lazy"} decoding="async"
                          sizes={covers.length > 1 ? "(min-width: 768px) 18vw, 45vw" : "(min-width: 768px) 36vw, 90vw"}
                          className="absolute inset-0 h-full w-full object-cover" />
                      </div>
                    ))}
                  </div>
                ) : <div className="w-full h-72 rounded-2xl bg-gray-100" />}
              </div>

              <div className="order-1 md:order-2 md:col-span-3 p-6 flex flex-col">
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <OfferCountdown endsAt={b.offer_ends_at} />
                </div>
                <h2 className="text-2xl font-extrabold text-gray-800 mb-2">{withCounts(b.title, kinds, pieces)}</h2>
                {/* زرار الطلب بدري: قبل الوصف وقايمة المحتويات الطويلة */}
                {/* على الموبايل الزرار بدري (قبل الصور والوصف) عشان ميتأخرش.
                    على الكمبيوتر كان بيطلع جنب زرار الفوتر بنفس النص — فبنشيله هنا ونسيب زرار الفوتر. */}
                <div data-cta className="mb-3 flex flex-wrap items-center gap-2 md:hidden">
                  <a href={waLink(msg)} target="_blank" rel="noopener noreferrer" data-cta className="btn-accent btn-md inline-flex items-center gap-2"><MessageCircle size={18} /> اطلب العرض</a>
                  <a href={telLink} className="btn-primary btn-md inline-flex items-center gap-2" dir="ltr"><Phone size={16} /> {SITE.phoneLocal}</a>
                </div>
                {b.description && <p className="text-gray-600 leading-relaxed mb-4 whitespace-pre-line">{withCounts(b.description, kinds, pieces)}</p>}
                <p className="text-sm text-[#4b5563] mb-2">{kinds} صنف · {pieces} قطعة</p>

                <div className="mt-auto pt-4 border-t border-[color:var(--line)] flex flex-wrap items-end justify-between gap-4">
                  <div className="leading-tight">
                    <span className="price-main">{price > 0 ? price.toLocaleString("en-US") : fmtPrice(b.price)} <span className="cur">ج.م</span></span>
                  </div>
                  <div data-cta className="flex flex-wrap gap-3">
                    <a href={waLink(msg)} target="_blank" rel="noopener noreferrer" data-cta className="btn-accent btn-md inline-flex items-center gap-2"><MessageCircle size={20} /> اطلب العرض</a>
                    <a href={telLink} className="btn-primary btn-md inline-flex items-center gap-2" dir="ltr"><Phone size={18} /> {SITE.phoneLocal}</a>
                  </div>
                </div>
              </div>
            </div>

            {/* تفاصيل المنتجات اللي في العرض */}
            {comps.length > 0 && (
              <div className="border-t border-[color:var(--line)] p-4 md:p-6">
                <h3 className="font-extrabold text-gray-800 mb-3">محتويات العرض</h3>
                {/* أول ٤ صور بس من كل منتج: كل صورة زيادة بتتحمّل وبتتحط في الصفحة،
                    وصفحة العروسة كانت بتنزّل ٣٨٧ صورة في أول فتحة */}
                <BundleItems items={comps.map((c) => ({ id: c.p.id, name: c.p.description.split("|")[0].trim(), category: c.p.category, qty: c.qty, unit: c.unit, images: c.p.images.slice(0, 4) }))}
                  gift={gift ? { id: gift.id, name: gift.description.split("|")[0].trim(), category: gift.category, qty: 1, unit: 0, images: gift.images.slice(0, 4) } : null} />
                {b.items.length > 0 && (
                  <ul className="mt-3 space-y-1">
                    {b.items.map((it, k) => (
                      <li key={k} className="flex items-center gap-2 text-gray-700 text-sm"><Check size={16} style={{ color: "var(--forest)" }} /> {it}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* زرار الطلب في آخر العرض: بعد ما العميل يخلص فرجة على كل المنتجات */}
            <div className="border-t border-[color:var(--line)] bg-[color:var(--stone)] p-5 md:p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="leading-tight">
                <p className="font-extrabold text-gray-800 text-lg">عجبك العرض؟ اطلبه دلوقتي</p>
                <p className="text-sm text-gray-600 mt-1">
                  {kinds} صنف · {pieces} قطعة بسعر <b>{price > 0 ? price.toLocaleString("en-US") : fmtPrice(b.price)} ج.م</b>
                </p>
              </div>
              <div data-cta className="flex flex-wrap gap-3">
                <a href={waLink(msg)} target="_blank" rel="noopener noreferrer" data-cta className="btn-accent btn-lg inline-flex items-center gap-2"><MessageCircle size={22} /> اطلب العرض على واتساب</a>
                <a href={telLink} className="btn-primary btn-lg inline-flex items-center gap-2" dir="ltr"><Phone size={18} /> {SITE.phoneLocal}</a>
              </div>
            </div>
          </article>
          </OfferGate>
        );
      })}
    </div>
  );
}

// روابط داخلية للأقسام: بتوصل صفحة العروسة بالكتالوج والعكس، وبتدي جوجل مسار واضح
async function CategoryLinks() {
  const cats = categoriesOf(await getProducts());
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {cats.map((c) => (
        <Link key={c.slug} href={`/category/${c.slug}`} className="inline-flex min-h-11 items-center px-4 py-2 rounded-full border border-[color:var(--line)] bg-white hover:shadow-sm text-sm font-semibold">{c.label} ({c.count})</Link>
      ))}
    </div>
  );
}

export default function BridePage() {
  return (
    <div className="max-w-5xl mx-auto">
      <section className="hero-weave rise rounded-3xl px-6 py-12 md:px-12 md:py-14 text-white mb-10">
        <span className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-bold mb-4" style={{ background: "var(--brass)" }}><Gift size={16} /> تجهيز العروسة</span>
        <h1 className="page-h1 text-3xl md:text-5xl font-extrabold leading-tight mb-3">عروض جهاز العروسة</h1>
        <p className="text-white/80 text-lg max-w-2xl leading-relaxed">باقات جاهزة من مفروشات مصنع الصفا لتجهيز العروسة، بسعر المصنع، وشحن لكل المحافظات. اضغط على صورة أي منتج تكبّرها وتشوف ألوانه.</p>
      </section>

      <Suspense fallback={<div className="animate-pulse h-80 rounded-2xl bg-gray-200" />}>
        <List />
      </Suspense>

      <section className="mt-12 text-center">
        <h2 className="text-xl font-extrabold mb-3">مفروشات العروسة حسب القسم</h2>
        <Suspense fallback={null}>
          <CategoryLinks />
        </Suspense>
        <p className="text-center mt-6 text-sm">
          <Link href="/shipping" className="font-semibold hover:underline" style={{ color: "var(--forest)" }}>الشحن لكل المحافظات</Link>
          <span className="text-gray-600"> · </span>
          <Link href="/" className="font-semibold hover:underline" style={{ color: "var(--forest)" }}>العودة للكتالوج</Link>
        </p>
      </section>
    </div>
  );
}
