import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";
import { CartProvider } from "./context/CartContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import FloatingContact from "./components/floatingContact";

const cairo = Cairo({ subsets: ["arabic"], display: "swap" });

export const metadata: Metadata = {
  title: "مصنع الصفا للمفروشات | جملة في المحلة الكبرى",
  description: "مصنع الصفا للمفروشات وتجارة الجملة في المحلة الكبرى. شحن لجميع المحافظات. تواصل على 01132877010",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className={`${cairo.className} min-h-screen antialiased`}>
        <CartProvider>
          <Navbar />
          <main className="container mx-auto px-4 py-8">{children}</main>
          <Footer />
          <FloatingContact />
        </CartProvider>
      </body>
    </html>
  );
}