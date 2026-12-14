"use client";
import { useEffect, useRef, useState, type ImgHTMLAttributes } from "react";

// صورة بتظهر مكانها لمعة رمادية هادية لحد ما تتحمّل، وبعدين تظهر بنعومة.
// لو الصورة فشلت بتحاول مرة تانية، ولو فشلت برضه بتظهر أيقونة رمادية بدل المربع الأبيض/الصورة المكسورة.
const FALLBACK =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#eceee9"/><path d="M28 68l14-17 10 12 8-9 12 14z" fill="#c9cdc5"/><circle cx="62" cy="36" r="6" fill="#c9cdc5"/></svg>'
  );

type State = "ld" | "ok" | "done" | "err";

export default function SmartImg({ src, alt = "", className = "", ...rest }: ImgHTMLAttributes<HTMLImageElement>) {
  const ref = useRef<HTMLImageElement>(null);
  const [st, setSt] = useState<State>("ld");
  const [tries, setTries] = useState(0);

  useEffect(() => {
    setSt("ld");
    setTries(0);
    const el = ref.current;
    if (el && el.complete) setSt(el.naturalWidth > 0 ? "done" : "err"); // اتحمّلت قبل ما الصفحة تشتغل (من الكاش)
  }, [src]);

  const url = tries && typeof src === "string" ? `${src}${src.includes("?") ? "&" : "?"}r=${tries}` : src;
  const onError = () => {
    if (tries < 1) setTimeout(() => setTries(1), 1200);
    else setSt("err");
  };

  if (st === "err") return <img {...rest} src={FALLBACK} alt={alt} className={className} />;
  const cls = `${className} ${st === "ld" ? "img-ld" : st === "ok" ? "img-in" : ""}`.trim();
  return <img {...rest} ref={ref} src={url} alt={alt} className={cls} onLoad={() => setSt((s) => (s === "ld" ? "ok" : s))} onError={onError} />;
}
