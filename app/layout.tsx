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
import ScrollGuard from "./components/ScrollGuard";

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

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [bundles, products] = await Promise.all([getBundles(), getProducts()]); // مخزّنة، فمش بتبطّأ الموقع
  const categories = categoriesOf(products).map(({ slug, label, count }) => ({ slug, label, count }));
  return (
    <html lang="ar" dir="rtl">
      <body className={`${cairo.className} min-h-screen antialiased`}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessLd) }} />
        <ToastProvider>
          <CartProvider>
            <Navbar categories={categories} showBridal={bundles.length > 0} adminSlot={<Suspense fallback={null}><AdminNav /></Suspense>} />
            <main className="container mx-auto px-4 py-8">{children}</main>
            <Footer />
            {/* <ScrollReveal /> */}
        <FloatingContact />
        <SourceCapture />
        <ScrollGuard />
          <PresencePing />
          </CartProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
