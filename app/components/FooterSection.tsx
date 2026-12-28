"use client";
import { useState } from "react";

/* قسم في الفوتر.
   على الموبايل بيتقفل/يتفتح (accordion) عشان الفوتر يبقى قصير بدل 1500px،
   ومن 768px وطالع المحتوى ظاهر دايماً والعنوان مش زرار. */
export default function FooterSection({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <h4 className="font-bold mb-3" style={{ color: "#d9c9a6" }}>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex w-full items-center justify-between gap-2 min-h-11 text-right md:min-h-0 md:pointer-events-none md:cursor-default"
        >
          <span>{title}</span>
          <span aria-hidden="true" className="md:hidden text-lg leading-none">{open ? "−" : "+"}</span>
        </button>
      </h4>
      <div className={`${open ? "block" : "hidden"} md:block`}>{children}</div>
    </div>
  );
}
