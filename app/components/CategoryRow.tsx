"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { imgSrc } from "../lib/utils";
import SmartImg from "./SmartImg";
import { categoryInfo, categorySlug } from "../lib/categories";
import { useReveal } from "./Reveal";

type Cat = { name: string; count: number; cover: string };

// صف واحد من الأقسام: زرار على الشمال بيجيب باقي الأقسام، وزرار على اليمين للرجوع
export default function CategoryRow({
  items, total, heroImage, onPick,
}: { items: Cat[]; total: number; heroImage: string; onPick: (name: string | null) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false); // فيه أقسام ناحية الشمال
  const [back, setBack] = useState(false); // اتحركنا وفيه أقسام ناحية اليمين
  useReveal(ref, true); // كروت الأقسام بتظهر بالتتابع لما الصف يدخل الشاشة

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const pos = Math.abs(el.scrollLeft); // في RTL قيمة scrollLeft بتبقى سالبة
    setMore(pos < max - 4);
    setBack(pos > 4);
  }, []);

  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [update, items.length]);

  // dir = -1: باقي الأقسام (شمال) ، dir = 1: رجوع (يمين)
  const slide = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.85, behavior: "smooth" });

  const tile = "cat-tile-m group relative block h-44 shrink-0 grow-0 snap-start rounded-2xl overflow-hidden text-right basis-[calc((100%-2rem)/3)] sm:basis-[calc((100%-2rem)/3)] lg:basis-[calc((100%-5rem)/6)]";
  const btn = "absolute top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white shadow-md border border-[color:var(--line)] flex items-center justify-center text-gray-700 hover:bg-gray-50 relative after:content-[''] after:absolute after:left-1/2 after:top-1/2 after:-translate-x-1/2 after:-translate-y-1/2 after:h-11 after:w-11";

  return (
    <div className="relative">
      <div ref={ref} onScroll={update} className="flex gap-4 overflow-x-auto scroll-smooth snap-x scrollbar-hide">
        <button onClick={() => onPick(null)} className={tile} style={{ background: "var(--forest)" }}>
          {heroImage && <SmartImg src={heroImage} alt="كل منتجات مصنع الصفا" sizes="(min-width: 1536px) 237px, (min-width: 1024px) 15vw, (min-width: 640px) 30vw, 44vw" quality={90} className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />}
          <span className="absolute inset-0 bg-gradient-to-t from-[#001E17]/95 via-[#001E17]/45 to-transparent" />
          <span className="absolute bottom-3 inset-x-3 text-white">
            <span className="block font-bold">كل المنتجات</span>
            <span className="block text-[13px] text-white/75 tabular-nums">{total} منتج</span>
          </span>
        </button>

        {items.map((c) => (
          <Link key={c.name} href={`/category/${categorySlug(c.name)}`} className={tile} style={{ background: "var(--forest)" }}>
            {c.cover && <SmartImg src={imgSrc(c.cover)} alt={`قسم ${categoryInfo(c.name).label} في مصنع الصفا`} sizes="(min-width: 1536px) 237px, (min-width: 1024px) 15vw, (min-width: 640px) 30vw, 44vw" quality={90} className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />}
            <span className="absolute inset-0 bg-gradient-to-t from-[#001E17]/95 via-[#001E17]/45 to-transparent" />
            <span className="absolute bottom-3 inset-x-3 text-white">
              <span className="block font-bold leading-snug line-clamp-1">{categoryInfo(c.name).label}</span>
              <span className="block text-[13px] text-white/75 tabular-nums">{c.count} منتج</span>
            </span>
          </Link>
        ))}
      </div>

      {more && <button onClick={() => slide(-1)} aria-label="عرض باقي الأقسام" className={`${btn} left-2`}><ChevronLeft size={20} /></button>}
      {back && <button onClick={() => slide(1)} aria-label="الأقسام السابقة" className={`${btn} right-2`}><ChevronRight size={20} /></button>}
    </div>
  );
}
