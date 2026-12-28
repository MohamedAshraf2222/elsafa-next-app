"use client";
import Image from "next/image";
import { useEffect, useRef, useState, type ImgHTMLAttributes } from "react";

// صورة بتظهر مكانها لمعة رمادية هادية لحد ما تتحمّل، وبعدين تظهر بنعومة.
// لو الصورة فشلت بتحاول مرة تانية، ولو فشلت برضه بتظهر أيقونة رمادية بدل المربع الأبيض/الصورة المكسورة.
//
// لو اتبعتلها sizes، بترسم بـ next/image: بيتصغّر على المقاس اللي محتاجه فعلاً (WebP/AVIF)
// وبيتكاش على حدود Vercel. في الحالة دي الأب لازم يكون position: relative وعنده ارتفاع.
// من غير sizes، بترسم <img> عادي زي الأول بالظبط.
const FALLBACK =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#eceee9"/><path d="M28 68l14-17 10 12 8-9 12 14z" fill="#c9cdc5"/><circle cx="62" cy="36" r="6" fill="#c9cdc5"/></svg>'
  );

type State = "ld" | "ok" | "done" | "err";

type Props = ImgHTMLAttributes<HTMLImageElement> & {
  sizes?: string;
  priority?: boolean;
  quality?: number;
};

export default function SmartImg({ src, alt = "", className = "", sizes, priority, quality, ...rest }: Props) {
  const ref = useRef<HTMLImageElement>(null);
  const [st, setSt] = useState<State>("ld");
  const [tries, setTries] = useState(0);

  // الصورة ممكن تكون خلصت تحميل قبل ما React يشتغل خالص: كاش المتصفح، أو رجوع بالزرار
  // لصفحة اتفتحت قبل كده. في الحالة دي onLoad مبيتنادىش أبداً، وكانت الصورة تفضل مخفية
  // للأبد. هنا بنسأل العنصر نفسه: لو complete وعنده عرض حقيقي، نعرضها فوراً.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.complete) setSt(el.naturalWidth > 0 ? "done" : "err");
  }, [src, tries]);

  // لو الـsrc اتغيّر بعد ما الصورة فشلت (مثلاً سلة قديمة من غير صورة، وبعدين عرفنا صورة المنتج)،
  // بنرجّع الحالة للتحميل من الأول — غير كده البديل الرمادي بيفضل ثابت للأبد.
  useEffect(() => {
    setSt("ld");
    setTries(0);
  }, [src]);

  // حزام أمان أخير: لو فضلت «بتحمّل» ١٠ ثواني، بنعرضها زي ما هي بدل ما تفضل مستخبية
  useEffect(() => {
    if (st !== "ld") return;
    const t = setTimeout(() => setSt((s) => (s === "ld" ? "done" : s)), 10000);
    return () => clearTimeout(t);
  }, [st, src]);

  const url = tries && typeof src === "string" ? `${src}${src.includes("?") ? "&" : "?"}r=${tries}` : src;
  const onLoad = () => setSt("ok");
  const onError = () => {
    // مفيش صورة تفضل مخفية: أول فشل بيظهر البديل فوراً، وبعدها محاولة تانية في الخلفية
    if (tries < 1) {
      setSt("err");
      setTimeout(() => { setSt("ld"); setTries(1); }, 1200);
    } else setSt("err");
  };

  if (st === "err") return <img {...rest} src={FALLBACK} alt={alt} className={className} />;
  const cls = `${className} ${st === "ld" ? "img-ld" : st === "ok" ? "img-in" : ""}`.trim();
  const shown = st !== "ld";

  // next/image: بياخد المقاس من الأب (fill)، والـ className فيه object-cover/contain زي ما هو.
  // الصورة نفسها مش بتترسم غير لما تتحمّل خلاص: بليس هولدر ناعم في نفس المساحة المحجوزة،
  // وبعدين فيد ٢٠٠ مللي. كده مفيش «نص صورة» بيبان والصندوق مايتحركش.
  if (sizes && typeof url === "string" && url) {
    return (
      <>
        {!shown && <span aria-hidden="true" className="img-ld absolute inset-0" />}
        {/* الصورة مش مستخبية ورا حالة JS: لما تكون في كاش المتصفح بترسم في أول باينت،
            من غير ما نستنى onLoad. اللمعة اللي تحتها بتفضل باينة بس لو الصورة لسه بتتحمل
            (أول زيارة أو نت بطيء)، والرجوع للرئيسية بعد صفحة منتج بقى فوري. */}
        <Image
          ref={ref}
          src={url}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          quality={quality}
          className={className}
          onLoad={onLoad}
          onError={onError}
        />
      </>
    );
  }

  return <img {...rest} ref={ref} src={url} alt={alt} className={cls} onLoad={onLoad} onError={onError} />;
}
