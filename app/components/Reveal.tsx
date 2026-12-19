"use client";
import { createElement, useEffect, useRef } from "react";

// ظهور تدريجي (fade + طلوع خفيف) أول ما العنصر يدخل الشاشة.
// الصفحة بتتعرض كاملة من غير JavaScript؛ بعد التحميل بس بنخفي اللي تحت الشاشة وبنظهره وقت السكرول (فمفيش وميض ولا محتوى مخفي).
// بيستخدم الكلاسات .rv / .rv-in الموجودة في globals.css، وبيشيلهم بعد ما الحركة تخلص.
//
// mode:
//   "each" = كل عنصر لوحده بتأخير بسيط (للصفوف الصغيرة زي كروت المميزات)
//   "row"  = تأخير حسب ترتيب العمود جوه الصف: الأعمدة الفردية (1، 3) بتبدأ فوراً، والزوجية (2، 4) بعدها بـ 150ms.
//            الصف نفسه مش بيفرق، فكل الصفوف بتبدأ في نفس اللحظة.
//            عدد الأعمدة بيتقرا من grid-template-columns وقت التشغيل، فبيتظبط لوحده على الموبايل والديسكتوب
const ODD_COL_DELAY_MS = 70; // العمود التاني والرابع بيبدأوا بعد الأول والتالت بـ 70ms
const EACH_STEP_MS = 70;
const EACH_MAX = 8;

// شبكة أمان عامة: أي عنصر متخفي مستني السكرول، لو السكرول عدّى عليه (قفزة سريعة للآخر) بنكشفه فوراً.
// واحدة لكل صفحة، وبتخدم كل عناصر .rv (الكروت والعناوين والشرائح).
function bindGlobalSweep() {
  if (typeof window === "undefined") return;
  const w = window as unknown as { __rvSweep?: boolean };
  if (w.__rvSweep) return;
  w.__rvSweep = true;
  let raf = 0;
  const sweep = () => {
    raf = 0;
    const limit = window.innerHeight * 0.92;
    document.querySelectorAll<HTMLElement>(".rv").forEach((node) => {
      if (node.classList.contains("rv-in")) return;
      if (node.getBoundingClientRect().top <= limit) {
        node.classList.add("rv-in");
        window.setTimeout(() => node.classList.remove("rv", "rv-in"), 1600);
      }
    });
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(sweep); };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
}


export function useReveal(ref: React.RefObject<HTMLElement | null>, mode: false | true | "each" | "row" = false) {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const rowMode = mode === "row";
    const eachMode = mode === true || mode === "each" || rowMode;
    const targets = eachMode ? (Array.from(el.children) as HTMLElement[]) : [el];
    const hidden = targets.filter((t) => t.getBoundingClientRect().top > window.innerHeight * 0.92); // اللي باين أصلاً مبنخفيهوش
    if (!hidden.length) return;

    // عدد الأعمدة الحالي من الـ grid نفسه
    const columns = () => {
      if (!rowMode) return 1;
      const tpl = getComputedStyle(el).gridTemplateColumns;
      const n = tpl.split(" ").filter((s) => s && s !== "none").length;
      return n > 0 ? n : 1;
    };

    const applyDelays = () => {
      const cols = columns();
      hidden.forEach((t, i) => {
        const col = rowMode ? i % cols : 0; // ترتيب الكارت جوه صفه (0 = أول عمود)
        const delay = rowMode
          ? (col % 2) * ODD_COL_DELAY_MS // الأعمدة 1 و3 = 0، والأعمدة 2 و4 = 150ms
          : eachMode ? Math.min(i, EACH_MAX) * EACH_STEP_MS : 0;
        t.style.setProperty("--d", `${delay}ms`);
      });
    };

    applyDelays();
    // مهم: العناصر دي غالباً شايلة كلاس .rise (أنيميشن الدخول القديم). الأنيميشن لما بيخلص بيفضل ماسك خاصية opacity،
    // والـ transition مش بيشتغل على خاصية ماسكها animation — فبنشيل .rise وقت الإخفاء (الأنيميشن خلص خلاص ومش مؤثر على الشكل).
    hidden.forEach((t) => { t.classList.remove("rise"); t.classList.add("rv"); });
    bindGlobalSweep();

    let timer = 0;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      hidden.forEach((t) => t.classList.add("rv-in"));
      timer = window.setTimeout(() => hidden.forEach((t) => t.classList.remove("rv", "rv-in")), 1600);
    }, { threshold: 0.06, rootMargin: "0px 0px -6% 0px" });
    io.observe(el);
    bindGlobalSweep();

    // لو الشاشة اتغير حجمها قبل ما الحركة تبدأ، بنعيد حساب الصفوف
    const onResize = () => { if (!hidden.some((t) => t.classList.contains("rv-in"))) applyDelays(); };
    window.addEventListener("resize", onResize);

    return () => {
      io.disconnect();
      window.clearTimeout(timer);
      window.removeEventListener("resize", onResize);
      hidden.forEach((t) => t.classList.remove("rv", "rv-in"));
    };
  }, [ref, mode]);
}

type Props = {
  as?: "div" | "section" | "ul" | "ol";
  stagger?: boolean;
  mode?: "each" | "row";
  className?: string;
  children: React.ReactNode;
};

export default function Reveal({ as = "div", stagger = false, mode, className, children }: Props) {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, mode ?? (stagger ? "each" : false));
  return createElement(as, { ref, className }, children);
}

// كارت لوحده: بيتخفي ويتعرض لوحده لما السكرول يوصله (مش مع الجدول كله).
// التأخير بيتحدد من ترتيب عموده في الصف: الأعمدة 1 و3 = 0، والأعمدة 2 و4 = 150ms.
export function useItemReveal(ref: React.RefObject<HTMLElement | null>, index = 0) {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    let io: IntersectionObserver | null = null;
    let timer = 0;
    let raf1 = 0, raf2 = 0, scrollRaf = 0;
    let done = false;

    const reveal = () => {
      if (done) return;
      done = true;
      io?.disconnect();
      el.classList.add("rv-in");
      timer = window.setTimeout(() => el.classList.remove("rv", "rv-in"), 1600);
    };

    const columns = () => {
      const parent = el.parentElement;
      const tpl = parent ? getComputedStyle(parent).gridTemplateColumns : "";
      const n = tpl.split(" ").filter((x) => x && x !== "none").length;
      return n > 0 ? n : 1;
    };
    const applyDelay = () => {
      const col = index % columns();
      el.style.setProperty("--d", `${(col % 2) * ODD_COL_DELAY_MS}ms`);
    };

    // شبكة أمان: لو المستخدم عمل سكرول سريع، الكارت ممكن يعدّي من غير ما الـ IO يشوفه، فبنكشفه من السكرول
    const onScroll = () => {
      if (scrollRaf || done) return;
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = 0;
        if (done) return;
        if (el.getBoundingClientRect().top <= window.innerHeight * 0.92) reveal();
      });
    };

    // بنستنى فريمين لحد ما الصفحة تستقر (الصور والخطوط بتغيّر الطول)
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        if (el.getBoundingClientRect().top <= window.innerHeight * 0.92) { done = true; return; } // باين أصلاً: مبنخفيهوش

        applyDelay();
        el.classList.remove("rise");
        el.classList.add("rv");

        io = new IntersectionObserver((entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          reveal();
        }, { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });
        io.observe(el);
        window.addEventListener("scroll", onScroll, { passive: true });
      });
    });

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      cancelAnimationFrame(scrollRaf);
      io?.disconnect();
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      el.classList.remove("rv", "rv-in");
    };
  }, [ref, index]);
}
