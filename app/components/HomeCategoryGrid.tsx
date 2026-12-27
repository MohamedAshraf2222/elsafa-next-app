"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { imgSrc } from "../lib/utils";
import SmartImg from "./SmartImg";
import { categoryInfo, categorySlug } from "../lib/categories";

type Cat = { name: string; count: number; cover: string };

// أقسام الموبايل: كل الأقسام ظاهرة مرة واحدة، أربعة في السطر، صورة حقيقية واسم وعدد تحتها.
// مفيش سحب ولا أسهم ولا حاجة مخفية — الأقسام الـ١٣ كلها بتتقرا في نظرة واحدة.
export default function HomeCategoryGrid({
  items, total, onPick,
}: { items: Cat[]; total: number; onPick: (name: string | null) => void }) {
  return (
    <div className="lg:hidden grid grid-cols-4 gap-x-2.5 gap-y-2">
      {items.map((c) => (
        <Link key={c.name} href={`/category/${categorySlug(c.name)}`} className="flex flex-col items-center gap-1">
          <span
            className="relative block w-full overflow-hidden rounded-xl"
            style={{ aspectRatio: "1 / 0.84", background: "var(--stone)" }}
          >
            {c.cover && (
              <SmartImg
                src={imgSrc(c.cover)}
                alt=""
                sizes="88px"
                quality={75}
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
          </span>
          <span className="text-[10px] font-semibold leading-[1.15] text-center line-clamp-2 min-h-[23px]" style={{ color: "var(--ink)" }}>
            {categoryInfo(c.name).label}
          </span>
          <span className="text-[10px] leading-none text-gray-500 tabular-nums">{c.count}</span>
        </Link>
      ))}

      {/* كل المنتجات: بياخد آخر سطر فاضي عشان الشبكة تخلص على شكل مرتّب مش ناقص */}
      <button
        onClick={() => onPick(null)}
        className="col-span-3 self-start h-[78px] rounded-xl bg-white border border-[color:var(--line)] flex items-center justify-center gap-3 px-3.5"
      >
        <span className="text-center">
          <span className="block font-bold text-[12.5px]" style={{ color: "var(--ink)" }}>كل المنتجات</span>
          <span className="block text-[10px] text-gray-500 tabular-nums mt-0.5">{total} منتج في صفحة واحدة</span>
        </span>
        <span className="w-7 h-7 rounded-full grid place-items-center shrink-0" style={{ background: "var(--stone)" }}>
          <ArrowLeft size={13} style={{ color: "var(--brass)" }} />
        </span>
      </button>
    </div>
  );
}
