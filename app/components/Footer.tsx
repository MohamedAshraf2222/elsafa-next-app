// app/components/Footer.tsx
import Link from "next/link";
import { Phone, MapPin, MessageCircle } from "lucide-react";
import { SITE, telLink, waLink, mapsLink } from "../lib/utils";

// دالة منفصلة لحساب السنة وتخزينها مؤقتًا
async function getCopyrightYear() {
  "use cache";
  return new Date().getFullYear();
}

export default async function Footer() {
  const year = await getCopyrightYear();

  return (
    <footer className="hero-weave text-white mt-16 pb-6">
      <div className="container mx-auto px-4 pt-12 grid gap-10 md:grid-cols-3">
        <div>
          <h3 className="text-2xl font-extrabold mb-2">{SITE.name}</h3>
          <p className="text-white/70 leading-relaxed">
            مصنع مفروشات وتجارة جملة في المحلة الكبرى، بنشحن لكل محافظات مصر.
          </p>
        </div>

        <div>
          <h4 className="font-bold mb-3" style={{ color: "var(--brass)" }}>روابط سريعة</h4>
          <ul className="space-y-2 text-white/80">
            <li><Link href="/" className="hover:text-white">الكتالوج</Link></li>
            <li><Link href="/offers" className="hover:text-white">العروض</Link></li>
            <li><Link href="/about" className="hover:text-white">من نحن</Link></li>
            <li><Link href="/contact" className="hover:text-white">تواصل معنا</Link></li>
            <li><Link href="/cart" className="hover:text-white">السلة</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold mb-3" style={{ color: "var(--brass)" }}>تواصل معنا</h4>
          <ul className="space-y-3 text-white/80">
            <li>
              <a href={telLink} className="flex items-center gap-2 hover:text-white" dir="ltr" style={{ justifyContent: "flex-end" }}>
                {SITE.phoneLocal} <Phone size={16} />
              </a>
            </li>
            <li>
              <a href={waLink()} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-white">
                <MessageCircle size={16} /> واتساب
              </a>
            </li>
            <li>
              <a href={mapsLink} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-white">
                <MapPin size={16} /> {SITE.address}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <p className="container text-center mx-auto px-4 mt-10 pt-5 border-t border-white/10 text-sm text-white/50">
        © {year} {SITE.name}. جميع الحقوق محفوظة.
      </p>
    </footer>
  );
}