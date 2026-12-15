import { SITE, imgSrc, parsePrice } from "./utils";

// رابط موقعك الأساسي. لما تشتري دومين (مثلاً elsafa.com) ضيفه في Vercel كمتغير NEXT_PUBLIC_SITE_URL
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://elsafa-next-app.vercel.app").replace(/\/+$/, "");
export const abs = (p: string) => (/^https?:\/\//.test(p) ? p : `${SITE_URL}${p.startsWith("/") ? "" : "/"}${p}`);
export const absImg = (p: string) => abs(imgSrc(p));
export const productTitle = (d: string) => d.split("|")[0].trim();

// كل صفحة لازم يبقى ليها عنوان و canonical بتوعها (من غير اسم البراند: القالب بيضيفه)
export const pageMeta = (title: string, description: string, path: string) => ({
  title,
  description,
  alternates: { canonical: path },
  openGraph: { type: "website" as const, locale: "ar_EG", siteName: "مصنع الصفا للمفروشات", title, description, url: path, images: [{ url: "/photos/hero.jpg" }] },
  twitter: { card: "summary_large_image" as const, title, description },
});

export const businessLd = {
  "@context": "https://schema.org",
  "@type": "Store",
  name: "مصنع الصفا للمفروشات",
  url: SITE_URL,
  logo: abs("/photos/logo.png"),
  image: abs("/photos/hero.jpg"),
  telephone: `+${SITE.phoneIntl}`,
  priceRange: "$$",
  address: { "@type": "PostalAddress", addressLocality: "المحلة الكبرى", addressRegion: "الغربية", addressCountry: "EG" },
  areaServed: "EG",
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
