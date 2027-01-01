import { SITE, imgSrc, parsePrice, titleOf } from "./utils";
import { RETURNS_DAYS } from "./shop-config";
import { SHIPPING_RATES } from "./shipping-rates";
import { SOCIAL_LINKS, STORE_HOURS } from "./shop-config";

// رابط الموقع الأساسي. الدومين الرسمي هو الافتراضي، ومتغير NEXT_PUBLIC_SITE_URL يقدر يغيّره لو احتاجنا.
// مهم: الافتراضي هو الدومين مش رابط فيرسيل — الخريطة وrobots والـcanonical كلهم بيقروا من هنا.
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL && /^https?:\/\//.test(process.env.NEXT_PUBLIC_SITE_URL)
    ? process.env.NEXT_PUBLIC_SITE_URL
    : "https://elsafafactory.com"
).replace(/\/+$/, "");
export const abs = (p: string) => (/^https?:\/\//.test(p) ? p : `${SITE_URL}${p.startsWith("/") ? "" : "/"}${p}`);
export const absImg = (p: string) => abs(imgSrc(p));
export const productTitle = titleOf;

// كل صفحة لازم يبقى ليها عنوان و canonical بتوعها (من غير اسم البراند: القالب بيضيفه)
export const pageMeta = (title: string, description: string, path: string) => ({
  title,
  description,
  alternates: { canonical: path },
  openGraph: { type: "website" as const, locale: "ar_EG", siteName: "مصنع الصفا للمفروشات", title, description, url: path, images: [{ url: "/og.jpg", width: 1200, height: 630, type: "image/jpeg", alt: title }] },
  twitter: { card: "summary_large_image" as const, title, description, images: ["/og.jpg"] },
});

// الاسم واحد في كل حاجة: «مصنع الصفا للمفروشات». التنويعات اللي الناس بتكتبها
// بتتسجل في alternateName عشان جوجل يربطها بنفس الكيان بدل ما يفتكرهم مصنعين مختلفين.
export const BRAND_NAME = "مصنع الصفا للمفروشات";
export const BRAND_ALIASES = ["مصنع الصفا", "الصفا للمفروشات", "مصنع الصفا للمفروشات"];

export const businessLd = {
  "@context": "https://schema.org",
  "@type": "Store",
  name: BRAND_NAME,
  alternateName: BRAND_ALIASES,
  url: SITE_URL,
  logo: abs("/photos/logo.png"),
  image: abs("/og.jpg"),
  telephone: `+${SITE.phoneIntl}`,
  priceRange: "$$",
  // العنوان هنا بالحقول اللي الكود نفسه بيملكها فعلاً: الشارع زي ما هو مكتوب في صفحة المحلة،
  // والمدينة والمحافظة من SITE.address. مفيش علامة مميزة ولا كود بريدي لحد ما يتأكدوا من العميل.
  address: {
    "@type": "PostalAddress",
    streetAddress: "شارع قسم ثالث",
    addressLocality: "المحلة الكبرى",
    addressRegion: "الغربية",
    addressCountry: "EG",
  },
  areaServed: "EG",
  // الاتنين دول بيظهروا في جوجل بس لو متظبطين في shop-config (مفيش بيانات مخترعة هنا)
  ...(SOCIAL_LINKS.length ? { sameAs: SOCIAL_LINKS } : {}),
  ...(STORE_HOURS.length
    ? {
        openingHoursSpecification: STORE_HOURS.map((h) => ({
          "@type": "OpeningHoursSpecification",
          dayOfWeek: h.days,
          opens: h.opens,
          closes: h.closes,
        })),
      }
    : {}),
};

// تفاصيل الشحن لجوجل. جوجل بياخد سعر واحد لكل منطقة، والجدول في app/lib/shipping-rates.ts
// فيه محافظات فيها أكتر من سعر حسب المنطقة (جنوب سيناء 260 و350، البحر الأحمر 260 و300،
// مطروح 250 و300...). فبنطلع سطر لكل سعر، وكل سطر بيسمّي المحافظات اللي السعر ده متاح فيها.
// كده أقل وأعلى سعر في البيانات المنظمة (120 و350) هو نفسه اللي مكتوب في صفحة الشحن
// واللي بيتحسب في feeFor — قبل كده كان بياخد سعر المدينة الأساسية بس، فأعلى رقم كان 320.
const shippingDetailsLd = () => {
  const groups = new Map<number, string[]>();
  for (const row of SHIPPING_RATES) {
    for (const fee of new Set(row.areas.map((a) => a.fee))) {
      const arr = groups.get(fee) ?? [];
      if (!arr.includes(row.gov)) arr.push(row.gov);
      groups.set(fee, arr);
    }
  }
  return [...groups.entries()].sort((a, b) => a[0] - b[0]).map(([fee, govs]) => ({
    "@type": "OfferShippingDetails",
    shippingRate: { "@type": "MonetaryAmount", value: fee, currency: "EGP" },
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "EG", addressRegion: govs },
    deliveryTime: {
      "@type": "ShippingDeliveryTime",
      // المصدر بيقول «التوصيل خلال يومين» (SHIPPING_DAYS_NOTE)، والرقم ده إجمالي من تأكيد الطلب.
      // handlingTime كان بيضيف يوم كمان فالبيانات كانت بتقول ٣ أيام؛ المصدر مبيقسّمش المدة
      // بين تحضير وطريق، فمفيش handlingTime هنا والإجمالي بقى ١–٢ يوم زي المكتوب للعميل.
      transitTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: 2, unitCode: "DAY" },
    },
  }));
};

const RETURN_POLICY_LD = {
  "@type": "MerchantReturnPolicy",
  applicableCountry: "EG",
  returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
  merchantReturnDays: RETURNS_DAYS,
};


export function productLd(p: { id: number; description: string; category: string; price: number | string; images: string[] }) {
  const price = parsePrice(p.price);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: productTitle(p.description),
    description: p.description.replace(/\|/g, " - "),
    category: p.category,
    // الكود الحقيقي بتاع المنتج: هو نفسه الرقم اللي العميل بيشوفه «كود 462»
    // وفي رسالة واتساب وفي عنوان الصفحة لو الاسم مكرر. مفيش sku مخترع.
    sku: String(p.id),
    url: abs(`/product/${p.id}`),
    image: p.images.slice(0, 5).map(absImg),
    brand: { "@type": "Brand", name: BRAND_NAME },
    ...(Number.isFinite(price) && price > 0
      ? { offers: { "@type": "Offer", url: abs(`/product/${p.id}`), priceCurrency: "EGP", price, availability: "https://schema.org/InStock", itemCondition: "https://schema.org/NewCondition", seller: { "@type": "Organization", name: BRAND_NAME }, shippingDetails: shippingDetailsLd(), hasMerchantReturnPolicy: RETURN_POLICY_LD } }
      : {}),
  };
}

// ---------------------------------------------------------------
// صفحة عروض العروسة (/bride): مش منتج واحد، دي مجموعة باقات جاهزة بسعر واحد.
// فالتوصيف الصح: CollectionPage فيها ItemList، وكل باقة Product بعرض (Offer) بسعرها الحقيقي.
// كل القيم بتيجي من الباقة نفسها (الاسم/الوصف/السعر/الصور) — مفيش حقل متخترع،
// والباقة اللي سعرها مش متحدد بتطلع من غير offers، زي ما بيحصل في صفحة المنتج.
export type BrideBundleLd = {
  title: string;
  description: string;
  price: number;
  images: string[];
};

export function brideLd(bundles: BrideBundleLd[]) {
  const url = abs("/bride");
  const items = bundles.map((b, i) => {
    const name = b.title.trim();
    const desc = b.description.trim();
    const images = b.images.filter(Boolean).slice(0, 5).map(absImg);
    return {
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Product",
        name,
        ...(desc ? { description: desc.replace(/\|/g, " - ") } : {}),
        ...(images.length ? { image: images } : {}),
        brand: { "@type": "Brand", name: BRAND_NAME },
        ...(Number.isFinite(b.price) && b.price > 0
          ? {
              offers: {
                "@type": "Offer",
                url,
                priceCurrency: "EGP",
                price: b.price,
                availability: "https://schema.org/InStock",
                itemCondition: "https://schema.org/NewCondition",
                seller: { "@type": "Organization", name: BRAND_NAME },
                shippingDetails: shippingDetailsLd(),
                hasMerchantReturnPolicy: RETURN_POLICY_LD,
              },
            }
          : {}),
      },
    };
  });

  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "عروض جهاز العروسة",
    description:
      "باقات جهاز عروسة جاهزة من مصنع الصفا للمفروشات: عدد الأصناف والقطع والسعر لكل باقة، بسعر المصنع وشحن لكل المحافظات.",
    url,
    isPartOf: { "@type": "WebSite", name: "مصنع الصفا للمفروشات", url: SITE_URL },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: items.length,
      itemListElement: items,
    },
  };
}
