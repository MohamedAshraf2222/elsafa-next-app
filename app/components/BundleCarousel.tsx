"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { imgSrc } from "../lib/utils";
import SmartImg from "./SmartImg";

export type BundleSlide = {
  id: number;
  title: string;
  description: string;
  price: number;
  compare: number; // السعر قبل (مجموع المنتجات منفصلة أو السعر القديم)
  disc: number;    // نسبة الخصم
  covers: string[];
  names: string[]; // أسماء أول منتجات العرض (لوصف تلقائي)
  pieces: number;
};

// بانر عروض العروسة: بيلف لوحده كل 5 ثواني، وبيقف لما تحط الماوس عليه
export default function BundleCarousel({ slides }: { slides: BundleSlide[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const n = slides.length;

  useEffect(() => {
    if (n < 2 || paused) return;
    const t = setTimeout(() => setI((x) => (x + 1) % n), 5000);
    return () => clearTimeout(t);
  }, [i, n, paused]);

  if (n === 0) return null;
  const go = (d: number) => setI((x) => (x + d + n) % n);

  return (
    <section
      className="rise relative mb-8 rounded-2xl border overflow-hidden"
      style={{ background: "#FFEFD6", borderColor: "var(--line)" }}
      aria-roledescription="carousel"
      aria-label="عروض العروسة"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; setPaused(true); }}
      onTouchEnd={(e) => {
        if (touchX.current !== null) {
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
        }
        touchX.current = null;
        setPaused(false);
      }}
    >
      {/* الشرائح فوق بعض في نفس الخانة، والظاهرة بس اللي opacity بتاعتها 1 */}
      <div className="grid">
        {slides.map((s, idx) => {
          const active = idx === i;
          const desc = s.description || (s.names.length ? `باقة متكاملة تشمل ${s.names.join("، ")}.` : `${s.pieces} قطعة من منتجات مصنع الصفا.`);
          return (
            <Link
              key={s.id}
              href="/bride"
              tabIndex={active ? 0 : -1}
              aria-hidden={!active}
              className={`col-start-1 row-start-1 grid grid-cols-1 md:grid-cols-12 gap-6 items-center p-6 ${n > 1 ? "pb-10" : ""} transition-opacity duration-500 ${active ? "opacity-100" : "opacity-0 pointer-events-none"}`}
            >
              {/* الصورة (يمين في العربي) */}
              <div className="relative md:col-span-5 h-44 md:h-52 rounded-xl overflow-hidden bg-white/50">
                {s.covers[0] ? (
                  <SmartImg src={imgSrc(s.covers[0])} alt={s.title} priority={idx === 0} sizes="(min-width: 1536px) 592px, (min-width: 768px) 38vw, 79vw" quality={90} className="object-cover" />
                ) : (
                  <div className="w-full h-44 md:h-52" />
                )}
              </div>

              <div className="md:col-span-7 flex flex-col gap-3">
                <span className="inline-flex items-center gap-1.5 self-start bg-white rounded-full px-3 py-1 text-[13px] font-bold" style={{ color: "#5D4200" }}>
                  <Sparkles size={14} /> عروض العروسة المجمعة
                </span>
                <h2 className="text-2xl md:text-[28px] font-extrabold leading-snug" style={{ color: "#5D4200" }}>{s.title}</h2>
                <p className="text-sm text-gray-800 leading-relaxed max-w-prose line-clamp-2">{desc}</p>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <div className="flex items-baseline gap-3 flex-wrap">
                    {s.price > 0 && <span className="text-[22px] font-extrabold tabular-nums" style={{ color: "var(--forest)" }}>{s.price.toLocaleString("en-US")} ج.م</span>}
                    {s.disc > 0 && (
                      <>
                        <span className="text-sm text-gray-500 line-through tabular-nums">{s.compare.toLocaleString("en-US")} ج.م</span>
                        <span className="rounded-full px-2.5 py-0.5 text-[13px] font-bold tabular-nums" style={{ background: "#FFDAD6", color: "#93000A" }}>وفر {s.disc}%</span>
                      </>
                    )}
                  </div>
                  <span className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm">
                    شاهد تفاصيل العرض <ArrowLeft size={18} />
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {n > 1 && (
        <div className="absolute bottom-2.5 inset-x-0 flex items-center justify-center gap-3">
          <button onClick={() => go(-1)} aria-label="السابق" className="relative after:content-[''] after:absolute after:left-1/2 after:top-1/2 after:-translate-x-1/2 after:-translate-y-1/2 after:h-11 after:w-11 w-6 h-6 rounded-full bg-white/80 hover:bg-white flex items-center justify-center text-gray-700"><ChevronRight size={16} /></button>
          <div className="flex gap-1.5">
            {slides.map((s, idx) => (
              <button key={s.id} onClick={() => setI(idx)} aria-label={`عرض ${idx + 1}`} className="relative h-1.5 rounded-full transition-all after:content-[''] after:absolute after:left-0 after:right-0 after:top-1/2 after:-translate-y-1/2 after:h-11"
                style={{ width: idx === i ? 22 : 7, background: idx === i ? "var(--brass)" : "#d9c9a6" }} />
            ))}
          </div>
          <button onClick={() => go(1)} aria-label="التالي" className="relative after:content-[''] after:absolute after:left-1/2 after:top-1/2 after:-translate-x-1/2 after:-translate-y-1/2 after:h-11 after:w-11 w-6 h-6 rounded-full bg-white/80 hover:bg-white flex items-center justify-center text-gray-700"><ChevronLeft size={16} /></button>
        </div>
      )}
    </section>
  );
}
