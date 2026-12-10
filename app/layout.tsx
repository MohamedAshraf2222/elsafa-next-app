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

const cairo = Cairo({ subsets: ["arabic"], display: "swap" });

export const metadata: Metadata = {
  title: "مصنع الصفا للمفروشات | جملة في المحلة الكبرى",
  description: "مصنع الصفا للمفروشات وتجارة الجملة في المحلة الكبرى. شحن لجميع المحافظات. تواصل على 01132877010",
  icons: { icon: "/photos/logo.jpg", apple: "/photos/logo.jpg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className={`${cairo.className} min-h-screen antialiased`}>
        <ToastProvider>
          <CartProvider>
            <Navbar adminSlot={<Suspense fallback={null}><AdminNav /></Suspense>} />
            <main className="container mx-auto px-4 py-8">{children}</main>
            <Footer />
            <FloatingContact />
          </CartProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
