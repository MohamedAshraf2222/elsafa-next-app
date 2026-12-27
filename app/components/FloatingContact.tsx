"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { waLink } from "../lib/utils";
import { track } from "../lib/track";

// زرار واتساب واحد هادي (أسفل اليسار)، والتليفون موجود في الهيدر والفوتر.
// الزرار بيختفي لوحده لما يبقى فوق زرار أساسي في الصفحة (زي "أضف إلى السلة"
// أو "إنشاء الفاتورة") عشان ميبقاش بيلبس على أي أكشن مهم.
// صفحات فيها زر «أضف» أو شريط سفلي ثابت: الزرار العايم بيتشال منها خالص،
// وواتساب بيبقى أكشن عادي جوه الصفحة (زي صفحة المنتج).
const NO_FLOAT = [/^\/product\//, /^\/cart\/?$/, /^\/checkout\/?$/];

export default function FloatingContact() {
  const ref = useRef<HTMLAnchorElement>(null);
  const pathname = usePathname() ?? "";
  const hiddenHere = NO_FLOAT.some((re) => re.test(pathname));

  useEffect(() => {
    if (hiddenHere) return;
    const btn = ref.current;
    if (!btn) return;
    let raf = 0;

    const check = () => {
      raf = 0;
      // لو فيه طبقة بحث/قايمة مفتوحة فوق الصفحة، الزرار بيتشال خالص
      const overlay = document.querySelector('[class*="z-[70]"]');
      if (overlay) { btn.dataset.hidden = "1"; return; }
      const b = btn.getBoundingClientRect();
      const pad = 10;
      let hit = false;
      // أي زر أساسي أو سعر: الزرار ميقفش فوقهم
      const targets = document.querySelectorAll<HTMLElement>("[data-cta], [data-price], [data-float-avoid]");
      for (const el of Array.from(targets)) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.bottom < -pad || r.top > window.innerHeight + pad) continue;
        const apart = r.right < b.left - pad || r.left > b.right + pad || r.bottom < b.top - pad || r.top > b.bottom + pad;
        if (!apart) { hit = true; break; }
      }
      btn.dataset.hidden = hit ? "1" : "";
    };

    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check); };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const mo = new MutationObserver(onScroll);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      mo.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [hiddenHere]);

  if (hiddenHere) return null;

  return (
    <a
      ref={ref}
      href={waLink()}
      onClick={() => track({ product_id: 0, kind: "wa" })}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="تواصل معنا عبر واتساب"
      className="float-wa fixed z-40 inline-flex items-center gap-2 text-white px-4 py-3 rounded-full shadow-lg transition-colors hover:brightness-110"
      style={{ background: "#1B6B4A" }}
    >
      <MessageCircle size={22} />
      <span className="hidden sm:inline font-bold text-sm">واتساب</span>
    </a>
  );
}
