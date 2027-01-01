"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";

/* قسم في الفوتر: على الموبايل عنوان بيتفتح ويتقفل (مقفول في الأول)،
   وعلى الديسكتوب عنوان عادي وكل حاجة مفتوحة زي ما هي.
   زر حقيقي بـ aria-expanded، والصف كله (44px على الأقل) هو مكان الضغط. */
export default function FooterSection({
  title,
  children,
  className = "",
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <div className={className}>
      {/* ديسكتوب: عنوان ثابت بدون فتح وقفل */}
      <h4 className="hidden md:block mb-2.5 font-bold" style={{ color: "#d9c9a6" }}>
        {title}
      </h4>

      {/* موبايل: زر الفتح والقفل */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={id}
        className="md:hidden flex w-full min-h-11 items-center justify-between gap-2 text-right"
      >
        <span className="font-bold" style={{ color: "#d9c9a6" }}>{title}</span>
        <ChevronDown
          size={18}
          className={`shrink-0 text-white/60 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      <div id={id} className={`${open ? "block" : "hidden"} md:block ${open ? "mt-1.5 md:mt-0" : ""}`}>
        {children}
      </div>
    </div>
  );
}
