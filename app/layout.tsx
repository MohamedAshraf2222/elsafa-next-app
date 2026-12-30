import type { Metadata } from "next";
import { Suspense } from "react";
import { Cairo } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "./components/Toast";
import { CartProvider } from "./context/CartContext";
import Navbar from "./components/Navbar";
import AdminNav from "./components/AdminNav";
import Footer from "./components/Footer";
import FloatingContact from "./components/FloatingContact";
// import ScrollReveal from "./components/ScrollReveal";
import SourceCapture from "./components/SourceCapture";
import PresencePing from "./components/PresencePing";
import { getBundles } from "./lib/bundles";
import { getProducts } from "./lib/products";
import { categoriesOf } from "./lib/categories";
import { SITE_URL, businessLd } from "./lib/seo";
import { SITE } from "./lib/utils";
import ScrollGuard from "./components/ScrollGuard";
import Logo from "./components/Logo";
import { Phone } from "lucide-react";

// display: "optional" — لو الخط ما وصلش في أول ١٠٠ مللي، الصفحة تفضل بخط النظام ومفيش
// تبديل بعد كده. مع swap كان التبديل بيزق الصفحة كلها (CLS 0.16) وده سبب الرعشة.
const cairo = Cairo({ subsets: ["arabic"], display: "optional", preload: true, adjustFontFallback: true });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "مصنع الصفا للمفروشات | مفروشات جملة بسعر المصنع بالمحلة الكبرى", template: "%s | مصنع الصفا للمفروشات" },
  description: "مفروشات جملة وقطاعي من مصنع الصفا بالمحلة الكبرى: أطقم سرير، بطاطين، كوفرتات، فوط حمام وبشاكير بسعر المصنع، وشحن لكل المحافظات. واتساب 01132877010",
  openGraph: { type: "website", locale: "ar_EG", siteName: "مصنع الصفا للمفروشات", title: "مصنع الصفا للمفروشات | مفروشات جملة بسعر المصنع بالمحلة الكبرى", description: "مفروشات جملة وقطاعي بسعر المصنع، وشحن لكل المحافظات.", images: [{ url: "/og.jpg", width: 1200, height: 630, type: "image/jpeg", alt: "مصنع الصفا للمفروشات، مفروشات جملة بسعر المصنع في المحلة الكبرى" }] },
  twitter: { card: "summary_large_image", title: "مصنع الصفا للمفروشات | مفروشات جملة بسعر المصنع بالمحلة الكبرى", description: "مفروشات جملة وقطاعي بسعر المصنع، وشحن لكل المحافظات.", images: ["/og.jpg"] },
  verification: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION } : undefined,
  icons: { icon: "/photos/logo.png", apple: "/photos/logo.png" },
};

// نسخة ساكنة من الشريط بتتعرض وقت الـprerender بس (لحد ما الشريط الحقيقي يوصل)،
// بنفس الارتفاع والخلفية عشان مفيش قفزة في الصفحة. مفيش أي هوك هنا.
function HeaderFallback() {
  return (
    <nav className="nav-glass sticky top-0 z-50">
      <div className="container mx-auto px-4 min-h-[56px] flex items-center justify-between gap-3 md:min-h-16">
        <span className="flex items-center gap-3 shrink-0">
          <Logo size={44} />
          <span className="leading-tight">
            <span className="block text-lg font-extrabold whitespace-nowrap" style={{ color: "var(--forest)" }}>{SITE.name}</span>
            <span className="hidden sm:block text-[12.5px] text-gray-500 whitespace-nowrap">{SITE.tagline}</span>
          </span>
        </span>
        <a href={`tel:${SITE.phoneIntl}`} className="shrink-0 flex items-center gap-2 text-sm font-semibold text-gray-800 bg-[color:var(--stone)] border border-[color:var(--line)] rounded-xl px-3.5 py-2" dir="ltr">
          <Phone size={16} /> {SITE.phoneLocal}
        </a>
      </div>
    </nav>
  );
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [bundles, products] = await Promise.all([getBundles(), getProducts()]); // مخزّنة، فمش بتبطّأ الموقع
  const categories = categoriesOf(products).map(({ slug, label, count }) => ({ slug, label, count }));
  return (
    <html lang="ar" dir="rtl">
      <body className={`${cairo.className} min-h-screen antialiased`}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessLd) }} />
        <ToastProvider>
          <CartProvider>
            {/* الشريط بيلفّه Suspense: جواه مكوّنات كلينت بتقرا usePathname، وNext بيرمي
                CLIENT_HOOK_DYNAMIC لما يتعمل prerender لراوت بمعاملات ديناميكية (صفحة منتج أو قسم)
                والمسار لسه مش معروف — وده اللي كان بيرجّع 500 على كل صفحات المنتجات والأقسام. */}
            <Suspense fallback={<HeaderFallback />}>
              <Navbar categories={categories} showBridal={bundles.length > 0} adminSlot={<Suspense fallback={null}><AdminNav /></Suspense>} />
            </Suspense>
            <main className="container mx-auto px-4 py-8">{children}</main>
            <Footer />
            {/* <ScrollReveal /> */}
        <Suspense fallback={null}><FloatingContact /></Suspense>
        <SourceCapture />
        <Suspense fallback={null}><ScrollGuard /></Suspense>
          <PresencePing />
          </CartProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
