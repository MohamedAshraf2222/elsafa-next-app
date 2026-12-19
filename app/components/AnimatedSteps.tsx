"use client";
import { useEffect, useRef } from "react";

// خطوات «كيف تطلب» بشكل تايم لاين: دواير مرقّمة بتنبض، وخط متقطع بيترسم، وكل خطوة بتظهر لما توصلها في السكرول.
export default function AnimatedSteps({ steps }: { steps: string[] }) {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const ol = ref.current;
    if (!ol || typeof IntersectionObserver === "undefined") return;
    const items = Array.from(ol.children) as HTMLElement[];
    const pending = items.filter((li) => li.getBoundingClientRect().top > window.innerHeight * 0.9);
    items.forEach((li) => { if (!pending.includes(li)) li.dataset.in = "1"; }); // اللي باين أصلاً بيظهر على طول
    if (!pending.length) return;
    ol.dataset.armed = "1"; // قبل كده الخطوات ظاهرة بالكامل (من غير JS)
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { (e.target as HTMLElement).dataset.in = "1"; io.unobserve(e.target); } }), { threshold: 0.5 });
    pending.forEach((li) => io.observe(li));
    return () => io.disconnect();
  }, []);
  return (
    <ol ref={ref} className="tl-list">
      {steps.map((s, i) => (
        <li key={i} className="tl-step">
          <span className="tl-dot">{i + 1}</span>
          <div className="tl-body shop-card px-5 py-4 text-gray-700 leading-relaxed">{s}</div>
        </li>
      ))}
    </ol>
  );
}
