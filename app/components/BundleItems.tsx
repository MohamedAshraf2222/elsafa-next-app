"use client";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Gift, X, ZoomIn } from "lucide-react";
import { imgSrc } from "../lib/utils";
import SmartImg from "./SmartImg";

// عدد القطع بالعربي: قطعة واحدة / قطعتين / 3 قطع ...
const qtyLabel = (n: number) => (n === 1 ? "قطعة واحدة" : n === 2 ? "قطعتين" : n <= 10 ? `${n} قطع` : `${n} قطعة`);

export type BundleItem = { id: number; name: string; category: string; qty: number; unit: number; images: string[] };

// محتويات العرض: كل منتج في كارت بصورة كبيرة، وتحتها صور الألوان الأخرى، وبالضغط على الصورة تتفتح بحجم كبير
export default function BundleItems({ items, gift }: { items: BundleItem[]; gift?: BundleItem | null }) {
  const [picked, setPicked] = useState<Record<number, number>>({}); // الصورة المعروضة لكل منتج
  const [box, setBox] = useState<{ item: number; img: number } | null>(null); // الصورة المفتوحة بحجم كبير

  const step = useCallback((d: number) => {
    setBox((b) => {
      if (!b) return b;
      const n = items[b.item].images.length;
      return { ...b, img: (b.img + d + n) % n };
    });
  }, [items]);

  useEffect(() => {
    if (!box) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBox(null);
      if (e.key === "ArrowLeft") step(1); // في الاتجاه العربي: اليسار = التالي
      if (e.key === "ArrowRight") step(-1);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [box, step]);

  const [touchX, setTouchX] = useState<number | null>(null);
  const cur = box ? items[box.item] : null;

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
        {/* هدية العرض: أول كارت في المحتويات، بإطار نحاسي وشارة «هدية» وسعر 0 */}
        {gift && (
          <div className="relative rounded-2xl overflow-hidden flex flex-col" style={{ border: "2px solid var(--brass)", background: "#fffdf8" }}>
            <div className="relative aspect-square bg-gray-100 overflow-hidden">
              {gift.images?.[0] && <SmartImg src={imgSrc(gift.images[0])} alt={gift.name} sizes="(min-width: 1536px) 185px, (min-width: 1024px) 12vw, (min-width: 640px) 31vw, 46vw" quality={90} loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover" />}
              <span className="pointer-events-none absolute top-2 right-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-extrabold text-white shadow" style={{ background: "var(--brass)" }}>
                <Gift size={14} /> هدية
              </span>
            </div>
            <div className="p-3 flex-1 flex flex-col">
              <p className="text-xs text-gray-500 mt-0.5">{gift.category}</p>
              <p className="font-bold text-gray-800 text-sm leading-snug line-clamp-2">{gift.name}</p>
              <div className="mt-auto pt-2 flex items-center justify-between gap-2 text-xs">
                <span className="font-extrabold text-[15px]" style={{ color: "var(--forest)" }}>0 <span className="cur">ج.م</span></span>
                <span className="font-semibold" style={{ color: "var(--forest)" }}>هدية مجانية</span>
              </div>
            </div>
          </div>
        )}
        {items.map((it, idx) => {
          const sel = Math.min(picked[it.id] ?? 0, Math.max(it.images.length - 1, 0));
          const main = it.images[sel];
          return (
            <div key={it.id} className="relative rounded-2xl border border-[color:var(--line)] bg-white overflow-hidden flex flex-col transition-colors">
              {/* الكارت كله بيفتح المنتج: اللينك ده غطا شفاف فوق الكارت، ولما الصباع تدوس عليه بيغمق شوية (حالة الضغط) */}
              <Link href={`/product/${it.id}`} aria-label={`${it.name} — التفاصيل`}
                className="absolute inset-0 z-10 rounded-2xl transition-colors hover:bg-black/[0.02] active:bg-black/[0.07]" />
              {/* الصورة: مربع ثابت، والصورة بتملاه بالكامل (من غير ما تكبّر الكارت) */}
              <div className="relative aspect-square bg-gray-100 overflow-hidden">
                {main && <SmartImg src={imgSrc(main)} alt={it.name} sizes="(min-width: 1536px) 185px, (min-width: 1024px) 12vw, (min-width: 640px) 31vw, 46vw" quality={90} loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover" />}
                {main && (
                  <button type="button" onClick={() => setBox({ item: idx, img: sel })} className="absolute bottom-2 left-2 z-20 h-11 w-11 flex items-center justify-center rounded-full bg-white/90 text-gray-700 shadow cursor-zoom-in transition-colors hover:bg-white active:scale-95" aria-label={`تكبير صورة ${it.name}`}>
                    <ZoomIn size={18} />
                  </button>
                )}
                {/* عدد القطع في العرض: ظاهر على كل منتج، والأكتر من قطعة بلون مميز */}
                <span className={`pointer-events-none absolute top-2 right-2 rounded-full px-3 py-1 text-sm font-extrabold shadow ${it.qty > 1 ? "text-white" : "bg-white/95 text-gray-700"}`} style={it.qty > 1 ? { background: "#c2410c" } : undefined}>
                  {qtyLabel(it.qty)}
                </span>
              </div>

              {it.images.length > 1 && (
                <div className="relative z-20 flex gap-1.5 px-2 pt-2 overflow-x-auto" aria-label="ألوان المنتج">
                  {it.images.slice(0, 8).map((im, k) => (
                    <button key={k} type="button" onClick={() => setPicked((p) => ({ ...p, [it.id]: k }))} aria-label={`اللون ${k + 1}`}
                      className={`relative shrink-0 w-11 h-11 rounded-lg overflow-hidden border-2 ${k === sel ? "border-[color:var(--brass)]" : "border-transparent opacity-70 hover:opacity-100"}`}>
                      <SmartImg src={imgSrc(im)} alt={`${it.name} — صورة اللون ${k + 1}`} sizes="44px" quality={90} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              <div className="p-3 flex-1 flex flex-col">
                <p className="text-xs text-gray-500 mt-0.5">{it.category}</p>
                <p className="font-bold text-gray-800 text-sm leading-snug line-clamp-2">{it.name}</p>
                <div className="mt-auto pt-2 flex items-center justify-between gap-2 text-xs">
                  {it.unit > 0 ? (
                    <span className="text-gray-600">
                      {it.unit.toLocaleString("en-US")} ج.م للقطعة
                      {it.qty > 1 && <b className="block text-gray-800">{(it.unit * it.qty).toLocaleString("en-US")} ج.م للـ{qtyLabel(it.qty)}</b>}
                    </span>
                  ) : <span />}
                  <Link href={`/product/${it.id}`} className="relative z-20 font-semibold hover:underline inline-flex items-center min-h-11" style={{ color: "var(--forest)" }}>التفاصيل</Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {box && cur && createPortal(
        <div className="fixed inset-0 z-[1000] bg-black/90 flex items-center justify-center p-3 md:p-8" role="dialog" aria-modal="true" onClick={() => setBox(null)}
          onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
          onTouchEnd={(e) => { if (touchX !== null && cur.images.length > 1) { const dx = e.changedTouches[0].clientX - touchX; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); } setTouchX(null); }}>
          <button type="button" onClick={() => setBox(null)} className="absolute top-3 left-3 rounded-full bg-white/15 hover:bg-white/25 text-white p-2.5" aria-label="إغلاق"><X size={24} /></button>
          {cur.images.length > 1 && (
            <>
              <button type="button" onClick={(e) => { e.stopPropagation(); step(1); }} className="absolute left-2 md:left-6 top-1/2 -translate-y-1/2 rounded-full bg-white/15 hover:bg-white/25 text-white p-3" aria-label="التالي"><ChevronLeft size={28} /></button>
              <button type="button" onClick={(e) => { e.stopPropagation(); step(-1); }} className="absolute right-2 md:right-6 top-1/2 -translate-y-1/2 rounded-full bg-white/15 hover:bg-white/25 text-white p-3" aria-label="السابق"><ChevronRight size={28} /></button>
            </>
          )}
          <figure className="max-w-full max-h-full flex flex-col items-center" onClick={(e) => e.stopPropagation()}>
            <img src={imgSrc(cur.images[box.img])} alt={cur.name} className="max-w-full max-h-[80vh] object-contain rounded-xl" />
            <figcaption className="text-white text-center mt-3">
              <p className="font-bold">{cur.name} <span className="font-normal text-white/80">— {qtyLabel(cur.qty)} في العرض</span></p>
              {cur.images.length > 1 && <p className="text-white/70 text-sm">{box.img + 1} / {cur.images.length}</p>}
            </figcaption>
          </figure>
        </div>,
        document.body
      )}
    </>
  );
}
