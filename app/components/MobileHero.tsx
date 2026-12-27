"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { MapPin, MessageCircle, ArrowLeft } from "lucide-react";
import { SITE, waLink } from "../lib/utils";

// الهيرو بتاع الموبايل: صورة منتج حقيقية بعرض الشاشة، فوقها كلام قصير وزرار واحد.
// صورتين بتتبدلوا كل ٦ ثوان بالشفافية بس (opacity) — مفيش أي تغيير في المقاس، فالصفحة
// مش بتتحركش وهو بيتحمّل. لو الجهاز طالب تقليل الحركة، بنقف على أول صورة ومفيش تبديل.
const SWAP_MS = 6000;

export default function MobileHero({ images, total }: { images: string[]; total: number }) {
  const [i, setI] = useState(0);
  const [calm, setCalm] = useState(false); // prefers-reduced-motion

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setCalm(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (calm || images.length < 2) return;
    const id = setInterval(() => setI((v) => (v + 1) % images.length), SWAP_MS);
    return () => clearInterval(id);
  }, [calm, images.length]);

  return (
    // -mx-4 و -mt-8 بيلغوا حشو main (px-4 py-8) عشان الصورة تبقى بعرض الشاشة وتلزق في الهيدر
    <section className="lg:hidden relative -mx-4 -mt-8 mb-5 h-[212px] overflow-hidden">
      {images.map((src, idx) => (
        <img
          key={src}
          src={src}
          alt={idx === 0 ? "تشكيلة مفروشات مصنع الصفا" : ""}
          width={1200}
          height={800}
          loading={idx === 0 ? "eager" : "lazy"}
          fetchPriority={idx === 0 ? "high" : "low"}
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover transition-opacity duration-[1200ms] ease-out"
          style={{ opacity: idx === i ? 1 : 0 }}
        />
      ))}
      <div
        className="absolute inset-0"
        style={{ background: "linear-gradient(to top,#06120e 2%,rgba(6,18,14,.94) 26%,rgba(6,18,14,.66) 50%,rgba(6,18,14,.22) 76%,rgba(6,18,14,.34) 100%)" }}
      />

      <div className="absolute inset-0 flex flex-col justify-between pt-3 pb-3 px-4 text-white">
        <span
          className="self-end inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white"
          style={{ background: "rgba(8,22,17,.42)", border: "1px solid rgba(255,255,255,.28)" }}
        >
          <MapPin size={11} /> {SITE.address}
        </span>

        <div>
          <p className="text-[10px] font-semibold tracking-[.18em]" style={{ color: "#e5cfa4" }}>
            من المصنع للتاجر مباشرة
          </p>
          <p className="mt-1.5 text-[21px] font-extrabold leading-[1.28]" role="heading" aria-level={1}>
            مفروشات جملة
            <br />
            بسعر المصنع
          </p>
          <p className="mt-1 text-[11.5px] text-white/70 tabular-nums">{total} منتج · شحن لكل المحافظات</p>

          <div className="mt-2.5 flex items-center gap-2.5">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white font-bold text-[13px]"
              style={{ color: "var(--forest)" }}
            >
              تصفح المنتجات <ArrowLeft size={15} />
            </Link>
            <a
              href={waLink("مرحباً، أريد الاستفسار عن أسعار الجملة")}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="اطلب عبر واتساب"
              className="w-11 h-11 rounded-full grid place-items-center"
              style={{ background: "rgba(255,255,255,.14)", border: "1px solid rgba(255,255,255,.38)" }}
            >
              <MessageCircle size={18} />
            </a>
            {images.length > 1 && !calm && (
              <span className="ms-auto flex items-center gap-1.5" aria-hidden="true">
                {images.map((src, idx) => (
                  <i
                    key={src}
                    className="block h-1.5 rounded-full transition-all duration-500"
                    style={{ width: idx === i ? 14 : 6, background: idx === i ? "#fff" : "rgba(255,255,255,.45)" }}
                  />
                ))}
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
