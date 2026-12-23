"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

// ١) شبكة أمان للسكرول: لو قفلة سكرول الداشبورد (adm-lock أو overflow:hidden على body) فضلت موجودة
// بعد ما نخرج من /admin، بنشيلها أول ما الصفحة تتغير. من غير كده الصفحة بتفضل مش بتتحرك.
//
// ٢) «صفحة المنتج بتفتح في النص عند منتجات قد تعجبك»: موضع السكرول ملك المتصفح مش ملك الموقع،
// لأن history.scrollRestoration فاضل "auto" (Next مبيغيّرهوش). Next بينده scrollTo(0,0) وقت
// التنقل قبل ما شجرة الصفحة الجديدة تتركّب، وبعد ما تتركّب المتصفح بيرجّع موضع الصفحة القديمة
// على الـentry الجديد — فالصفحة الجديدة بتفتح عند الموضع القديم، اللي على صفحة منتج طويلة
// بيطلع بالظبط عند «منتجات قد تعجبك» في الآخر.
// الحل: الموقع يصفّر السكرول بنفسه بعد التركيب وبعد أول paint.
//
// ٣) الرجوع بالزرار: المتصفح بيرجّع الموضع قبل ما الصور تتحمّل، فالصفحة لسه قصيرة والموضع
// بيتقصّر (رجع ٢٧٩٦ بدل ٤٢٤٨ في القياس). بنحتفظ بآخر موضع لكل صفحة عندنا، وبنرجّعه بعد
// ما الصور تظبط الطول — وبنسيبه فوراً لو العميل لمس الشاشة.
export default function ScrollGuard() {
  const pathname = usePathname() ?? "";
  const popped = useRef(false);
  const positions = useRef<Map<string, number>>(new Map());

  // بنسجّل آخر موضع لكل صفحة
  useEffect(() => {
    const onScroll = () => {
      if (popped.current) return; // وقت الرجوع المتصفح بيعمل شغله، منسجّلش فوق الموضع الصح
      positions.current.set(pathname, window.scrollY);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  // أي رجوع أو تقدّم في الهيستوري
  useEffect(() => {
    const onPop = () => {
      popped.current = true;
      window.setTimeout(() => { popped.current = false; }, 900);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    if (pathname.startsWith("/admin")) return;
    if (html.classList.contains("adm-lock")) html.classList.remove("adm-lock");
    if (document.body.style.overflow === "hidden") document.body.style.overflow = "";

    // لو العميل لمس الشاشة أو لف بعجل بنفسه، بنبطّل التعديل فوراً ومبنخطفش منه الصفحة
    let cancelled = false;
    const cancel = () => { cancelled = true; };
    window.addEventListener("touchstart", cancel, { passive: true, once: true });
    window.addEventListener("wheel", cancel, { passive: true, once: true });

    const timers: number[] = [];
    const rafs: number[] = [];
    let stopped = false;

    const isBack = popped.current;
    const saved = positions.current.get(pathname) ?? 0;

    if (isBack && saved > 0) {
      // رجوع: بنكمّل الموضع اللي المتصفح قصّره لحد ما الصور تظبط الطول
      const restore = () => {
        if (cancelled || stopped) return;
        // بنقصر على طول الصفحة الحالي: الصور لسه بتتحمّل فالصفحة بتطول شوية بشوية
        const max = html.scrollHeight - window.innerHeight;
        const target = Math.min(saved, Math.max(max, 0));
        if (Math.abs(window.scrollY - target) > 4) window.scrollTo(0, target);
      };
      rafs.push(requestAnimationFrame(() => { restore(); rafs.push(requestAnimationFrame(restore)); }));
      [120, 300, 700, 1200].forEach((ms) => timers.push(window.setTimeout(restore, ms)));
    } else {
      // تنقل عادي: بنصفّر
      const toTop = () => {
        if (cancelled || popped.current) return;
        if (window.scrollY !== 0 || html.scrollTop !== 0) window.scrollTo(0, 0);
      };
      toTop();
      rafs.push(requestAnimationFrame(() => { toTop(); rafs.push(requestAnimationFrame(toTop)); }));
      [90, 260].forEach((ms) => timers.push(window.setTimeout(toTop, ms)));
    }

    return () => {
      window.removeEventListener("touchstart", cancel);
      window.removeEventListener("wheel", cancel);
      rafs.forEach(cancelAnimationFrame);
      timers.forEach(window.clearTimeout);
    };
  }, [pathname]);

  return null;
}
