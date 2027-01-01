"use client";
import Link from "next/link";
import { imgSrc } from "../lib/utils";
import SmartImg from "./SmartImg";
import { categoryInfo, categorySlug } from "../lib/categories";

type Cat = { name: string; count: number; cover: string };

/* الأقسام على الموبايل: ٥ دواير في صف واحد، من غير سحب.
   القايمة الكاملة (١٣ قسم) في الفوتر وفي منيو الهيدر وفي صفحة كل المنتجات،
   فالصف هنا مدخل سريع مش فهرس كامل — وده اللي بيقصّر أول شاشة.
   واقف على الموبايل بس (sm:hidden) سواء اللي بيستخدمه حاطه في wrapper ولا لأ:
   من 640px وطالع القسم بيستخدم CategoryRow (١٣ قسم في ٤ أعمدة) زي ما كان. */
export default function CategoryTiles({
  items, total, heroImage, onPick,
}: { items: Cat[]; total: number; heroImage: string; onPick: (name: string | null) => void }) {
  const shown = items.slice(0, 5);
  return (
    <div className="grid grid-cols-5 gap-1.5 sm:hidden">
      {shown.map((c) => (
        <Link key={c.name} href={`/category/${categorySlug(c.name)}`} className="group block text-center">
          <span className="relative block rounded-full overflow-hidden border border-[color:var(--line)] bg-white p-0.5 aspect-square">
            {c.cover && (
              <SmartImg src={imgSrc(c.cover)} alt="" sizes="(max-width: 640px) 18vw, 220px" quality={90}
                className="w-full h-full object-cover rounded-full transition-transform duration-300 group-hover:scale-105" />
            )}
          </span>
          <span className="mt-1 block text-[9.5px] font-bold leading-tight text-gray-900 truncate">{categoryInfo(c.name).label}</span>
          <span className="block text-[8.5px] text-gray-500 tabular-nums">{c.count}</span>
        </Link>
      ))}
    </div>
  );
}
