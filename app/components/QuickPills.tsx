"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type Pill = { key: string; label: string; active?: boolean; onClick?: () => void; href?: string };

// شريط تصفح سريع: بيتحرك بالسحب وبالأسهم، والقسم المختار بيتوسّط تلقائياً
export default function QuickPills({ label, pills }: { label: string; pills: Pill[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false); // فيه أقسام ناحية الشمال
  const [back, setBack] = useState(false); // فيه أقسام ناحية اليمين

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
  }, [update, pills.length]);

  // نحرّك الشريط أفقياً بس (من غير ما الصفحة تتحرك لفوق أو لتحت)
  const activeKey = pills.find((p) => p.active)?.key;
  useEffect(() => {
    const box = ref.current;
    const item = box?.querySelector<HTMLElement>('[data-active="true"]');
    if (!box || !item) return;
    const b = box.getBoundingClientRect();
    const r = item.getBoundingClientRect();
    box.scrollBy({ left: r.left + r.width / 2 - (b.left + b.width / 2), behavior: "smooth" });
  }, [activeKey]);

  const slide = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.7, behavior: "smooth" });

  // ارتفاع 44px على الأقل للشريحة، وفاصل 12px عشان الصباع ميجيبش شريحتين
  const base = "shrink-0 inline-flex items-center min-h-11 px-4 py-2.5 rounded-full text-[13px] font-semibold border transition-colors active:scale-[0.98]";
  const btn = "absolute top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white shadow-md border border-[color:var(--line)] flex items-center justify-center text-gray-700 hover:bg-gray-50 relative after:content-[''] after:absolute after:left-1/2 after:top-1/2 after:-translate-x-1/2 after:-translate-y-1/2 after:h-11 after:w-11";

  return (
    <nav aria-label={label} className="relative bg-white border border-[color:var(--line)] rounded-2xl mb-8">
      <div ref={ref} onScroll={update} className="overflow-x-auto scroll-smooth scrollbar-hide rounded-2xl">
        {/* w-max + mx-auto: لو الأقسام قليلة بتتوسّط، ولو كتير بتتحرك من الجهتين */}
        <div className="flex items-center gap-3 w-max mx-auto px-4 py-3">
          <span className="text-[13px] font-semibold text-gray-500 shrink-0 ml-1">{label}</span>
          {pills.map((p) => {
            const cls = `${base} ${p.active ? "text-white border-transparent" : "bg-[color:var(--stone)] text-gray-800 border-[color:var(--line)] hover:bg-gray-100"}`;
            return p.href ? (
              <a key={p.key} href={p.href} className={cls}>{p.label}</a>
            ) : (
              <button key={p.key} onClick={p.onClick} data-active={p.active ? "true" : undefined} className={cls} style={p.active ? { background: "var(--forest)" } : undefined}>
                {p.label}
              </button>
            );
          })}
        </div>
      </div>
      {more && <button onClick={() => slide(-1)} aria-label="عرض باقي الأقسام" className={`${btn} left-2`}><ChevronLeft size={18} /></button>}
      {back && <button onClick={() => slide(1)} aria-label="الأقسام السابقة" className={`${btn} right-2`}><ChevronRight size={18} /></button>}
    </nav>
  );
}
