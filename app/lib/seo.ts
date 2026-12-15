import { SITE, imgSrc, parsePrice, titleOf } from "./utils";
import { SOCIAL_LINKS, STORE_HOURS } from "./shop-config";

// رابط موقعك الأساسي. لما تشتري دومين (مثلاً elsafa.com) ضيفه في Vercel كمتغير NEXT_PUBLIC_SITE_URL
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://elsafa-next-app.vercel.app").replace(/\/+$/, "");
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

export const businessLd = {
  "@context": "https://schema.org",
  "@type": "Store",
  name: "مصنع الصفا للمفروشات",
  url: SITE_URL,
  logo: abs("/photos/logo.png"),
  image: abs("/og.jpg"),
  telephone: `+${SITE.phoneIntl}`,
  priceRange: "$$",
  address: { "@type": "PostalAddress", addressLocality: "المحلة الكبرى", addressRegion: "الغربية", addressCountry: "EG" },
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

export function productLd(p: { id: number; description: string; category: string; price: number | string; images: string[] }) {
  const price = parsePrice(p.price);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: productTitle(p.description),
    description: p.description.replace(/\|/g, " - "),
    category: p.category,
    image: p.images.slice(0, 5).map(absImg),
    brand: { "@type": "Brand", name: "مصنع الصفا" },
    ...(Number.isFinite(price) && price > 0
      ? { offers: { "@type": "Offer", url: abs(`/product/${p.id}`), priceCurrency: "EGP", price, availability: "https://schema.org/InStock", itemCondition: "https://schema.org/NewCondition", seller: { "@type": "Organization", name: "مصنع الصفا" } } }
      : {}),
  };
}
