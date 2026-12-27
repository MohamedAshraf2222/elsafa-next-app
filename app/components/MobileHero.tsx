"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { MapPin, MessageCircle, ArrowLeft } from "lucide-react";
import { SITE, waLink } from "../lib/utils";
import SmartImg from "./SmartImg";

// الهيرو بتاع الموبايل: صورة منتج حقيقية بعرض الشاشة، فوقها كلام قصير وزرارين واضحين.
//
// الصور: الأولى بتتحمّل بأولوية لأنها أول حاجة الزائر بيشوفها، والتانية مابتترسمش غير بعد
// ٣.٥ ثانية. قبل كده كانت التانية بتتنزّل مع أول رسم وتاخد حوالي ١٤٠ كيلو من الشبكة
// قبل ما الصفحة تخلص تحميل، وهي مش باينة أصلاً في أول ٦ ثوان. الصورتين بيمرّوا على
// next/image بمقاس الشاشة (sizes="100vw") فبتنزل WebP مصغّر بدل الملف الأصلي ١٢٠٠ بكسل.
// التبديل بينهم بالشفافية بس كل ٦ ثوان (مفيش أي تغيير في المقاس فالصفحة مش بتتحركش)،
// ولو الجهاز طالب تقليل الحركة بنقف على أول صورة ومفيش تبديل ولا نقط.
const SWAP_MS = 6000;
const SECOND_IMAGE_DELAY_MS = 3500;

export default function MobileHero({ images, total }: { images: string[]; total: number }) {
  const [i, setI] = useState(0);
  const [calm, setCalm] = useState(false); // prefers-reduced-motion
  const [withSecond, setWithSecond] = useState(false); // الصورة التانية نزلت ولا لسه

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setCalm(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // الصورة التانية بتتأجل شوية عشان ماتزاحمش أول رسم للصفحة
  useEffect(() => {
    if (images.length < 2) return;
    const t = setTimeout(() => setWithSecond(true), SECOND_IMAGE_DELAY_MS);
    return () => clearTimeout(t);
  }, [images.length]);

  useEffect(() => {
    if (calm || !withSecond || images.length < 2) return;
    const id = setInterval(() => setI((v) => (v + 1) % images.length), SWAP_MS);
    return () => clearInterval(id);
  }, [calm, withSecond, images.length]);

  const shots = withSecond ? images.slice(0, 2) : images.slice(0, 1);

  return (
    // -mx-4 و -mt-8 بيلغوا حشو main (px-4 py-8) عشان الصورة تبقى بعرض الشاشة وتلزق في الهيدر
    <section className="lg:hidden relative -mx-4 -mt-8 mb-5 h-[212px] overflow-hidden">
      {shots.map((src, idx) => (
        <span
          key={src}
          aria-hidden={idx !== i}
          className="absolute inset-0 block transition-opacity duration-[1200ms] ease-out"
          style={{ opacity: idx === i ? 1 : 0 }}
        >
          <SmartImg
            src={src}
            alt={idx === 0 ? "تشكيلة مفروشات مصنع الصفا" : ""}
            sizes="100vw"
            quality={75}
            priority={idx === 0}
            className="object-cover"
          />
        </span>
      ))}
      <div
        className="absolute inset-0"
        style={{ background: "linear-gradient(to top,#06120e 2%,rgba(6,18,14,.94) 26%,rgba(6,18,14,.66) 50%,rgba(6,18,14,.22) 76%,rgba(6,18,14,.34) 100%)" }}
      />

      <div className="absolute inset-0 flex flex-col justify-between pt-3 pb-3 px-4 text-white">
        <div className="flex items-center justify-between gap-2">
          {/* نقط الصور: في الصف اللي فوق عشان الزرارين تحت ياخدوا عرض الشاشة كلها */}
          {shots.length > 1 && !calm ? (
            <span className="flex items-center gap-1.5" aria-hidden="true">
              {shots.map((src, idx) => (
                <i
                  key={src}
                  className="block h-1.5 rounded-full transition-all duration-500"
                  style={{ width: idx === i ? 14 : 6, background: idx === i ? "#fff" : "rgba(255,255,255,.45)" }}
                />
              ))}
            </span>
          ) : (
            <span />
          )}
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white"
            style={{ background: "rgba(8,22,17,.42)", border: "1px solid rgba(255,255,255,.28)" }}
          >
            <MapPin size={11} /> {SITE.address}
          </span>
        </div>

        <div>
          <p className="text-[10px] font-semibold tracking-[.18em]" style={{ color: "#e5cfa4" }}>
            من المصنع للتاجر مباشرة
          </p>
          <p className="mt-1.5 text-[21px] font-extrabold leading-[1.24]" role="heading" aria-level={1}>
            مفروشات جملة
            <br />
            بسعر المصنع
          </p>
          <p className="mt-1 text-[11.5px] text-white/70 tabular-nums">{total} منتج · شحن لكل المحافظات</p>

          {/* زرارين بكلام: تصفح المنتجات (أساسي) واطلب عبر واتساب (بكلام زي الكمبيوتر، مش دايرة أيقونة بس) */}
          <div className="mt-2.5 flex items-stretch gap-2">
            <Link
              href="/products"
              className="flex-1 inline-flex items-center justify-center gap-1.5 h-11 rounded-full bg-white font-bold text-[13px] whitespace-nowrap"
              style={{ color: "var(--forest)" }}
            >
              تصفح المنتجات <ArrowLeft size={15} />
            </Link>
            <a
              href={waLink("مرحباً، أريد الاستفسار عن أسعار الجملة")}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-1.5 h-11 rounded-full font-bold text-[13px] whitespace-nowrap"
              style={{ background: "#FFEFD6", color: "#5D4200" }}
            >
              <MessageCircle size={15} /> اطلب عبر واتساب
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
