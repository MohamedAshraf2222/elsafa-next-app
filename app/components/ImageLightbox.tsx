"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { imgSrc } from "../lib/utils";

// عرض الصورة بحجم كبير فوق الصفحة: أسهم، سحب على الموبايل، Esc للإغلاق
export default function ImageLightbox({ images, start, alt, onClose }: { images: string[]; start: number; alt: string; onClose: () => void }) {
  const [i, setI] = useState(start);
  const [touchX, setTouchX] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const n = images.length;
  const closeFn = useRef(onClose);
  useEffect(() => { closeFn.current = onClose; });

  const step = useCallback((d: number) => setI((c) => (c + d + n) % n), [n]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeFn.current();
      if (e.key === "ArrowLeft") step(1); // في الاتجاه العربي: اليسار = التالي
      if (e.key === "ArrowRight") step(-1);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [step]);

  return createPortal(
    <div className="fixed inset-0 z-[1000] bg-black/90 flex items-center justify-center p-3 md:p-8" role="dialog" aria-modal="true" aria-label={alt} onClick={onClose}
      onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
      onTouchEnd={(e) => { if (touchX !== null && n > 1) { const dx = e.changedTouches[0].clientX - touchX; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); } setTouchX(null); }}>
      <button ref={closeRef} type="button" onClick={onClose} className="absolute top-3 left-3 rounded-full bg-white/15 hover:bg-white/25 text-white p-2.5" aria-label="إغلاق"><X size={24} /></button>
      {n > 1 && (
        <>
          <button type="button" onClick={(e) => { e.stopPropagation(); step(1); }} className="absolute left-2 md:left-6 top-1/2 -translate-y-1/2 rounded-full bg-white/15 hover:bg-white/25 text-white p-3" aria-label="التالي"><ChevronLeft size={28} /></button>
          <button type="button" onClick={(e) => { e.stopPropagation(); step(-1); }} className="absolute right-2 md:right-6 top-1/2 -translate-y-1/2 rounded-full bg-white/15 hover:bg-white/25 text-white p-3" aria-label="السابق"><ChevronRight size={28} /></button>
        </>
      )}
      <figure className="max-w-full max-h-full flex flex-col items-center" onClick={(e) => e.stopPropagation()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imgSrc(images[i])} alt={alt} className="max-w-full max-h-[80vh] object-contain rounded-xl" />
        {n > 1 && <figcaption className="text-white/70 text-sm mt-3">{i + 1} / {n}</figcaption>}
      </figure>
    </div>,
    document.body
  );
}
