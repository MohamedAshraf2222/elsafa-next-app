"use client";
import Link from "next/link";
import { imgSrc } from "../lib/utils";
import SmartImg from "./SmartImg";
import { categoryInfo, categorySlug } from "../lib/categories";

type Cat = { name: string; count: number; cover: string };

/* شبكة الأقسام على الموبايل: أربعة في الصف، ثابتة، من غير سحب ولا أسهم.
   نفس شكل كروت الصف بالظبط (صورة + تدرج + اسم + عدد منتجات)، بس كل الأقسام ظاهرة مرة واحدة
   بدل ما تحتاج تسحب. الديسكتوب بيفضل على الصف القديم زي ما هو. */
export default function CategoryTiles({
  items, total, heroImage, onPick,
}: { items: Cat[]; total: number; heroImage: string; onPick: (name: string | null) => void }) {
  const tile = "group relative block aspect-[2/3] rounded-xl overflow-hidden text-right";
  const caption = "absolute bottom-1.5 inset-x-1.5 text-white";
  return (
    <div className="grid grid-cols-4 gap-2">
      <button type="button" onClick={() => onPick(null)} className={tile} style={{ background: "var(--forest)" }}>
        {heroImage && (
          <SmartImg src={heroImage} alt="" sizes="(max-width: 640px) 25vw, 220px" quality={90}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
        )}
        <span className="absolute inset-0 bg-gradient-to-t from-[#001E17]/95 via-[#001E17]/45 to-transparent" />
        <span className={caption}>
          <span className="block text-[12.5px] font-bold leading-tight">كل المنتجات</span>
          <span className="block text-[12px] text-white/75 tabular-nums">{total} منتج</span>
        </span>
      </button>

      {items.map((c) => (
        <Link key={c.name} href={`/category/${categorySlug(c.name)}`} className={tile} style={{ background: "var(--forest)" }}>
          {c.cover && (
            <SmartImg src={imgSrc(c.cover)} alt="" sizes="(max-width: 640px) 25vw, 220px" quality={90}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
          )}
          <span className="absolute inset-0 bg-gradient-to-t from-[#001E17]/95 via-[#001E17]/45 to-transparent" />
          <span className={caption}>
            <span className="block text-[12.5px] font-bold leading-tight line-clamp-2">{categoryInfo(c.name).label}</span>
            <span className="block text-[12px] text-white/75 tabular-nums">{c.count} منتج</span>
          </span>
        </Link>
      ))}
    </div>
  );
}
