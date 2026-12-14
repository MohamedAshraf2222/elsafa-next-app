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
import { getBundles } from "./lib/bundles";
import { getProducts } from "./lib/products";
import { categoriesOf } from "./lib/categories";
import { SITE_URL, businessLd } from "./lib/seo";

const cairo = Cairo({ subsets: ["arabic"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "مصنع الصفا للمفروشات | جملة في المحلة الكبرى", template: "%s | مصنع الصفا للمفروشات" },
  description: "مصنع الصفا للمفروشات وتجارة الجملة في المحلة الكبرى. أطقم سرير وبطاطين وكوفرتات ودفايات وفوط بسعر المصنع، وشحن لجميع المحافظات. تواصل على 01132877010",
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "ar_EG", siteName: "مصنع الصفا للمفروشات", url: "/", title: "مصنع الصفا للمفروشات | جملة في المحلة الكبرى", description: "مفروشات بسعر المصنع وشحن لكل المحافظات.", images: [{ url: "/photos/hero.jpg" }] },
  twitter: { card: "summary_large_image" },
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
            <FloatingContact />
          </CartProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
