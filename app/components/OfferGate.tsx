"use client";
import { useEffect, useState } from "react";

// بيخفي العرض كله أول ما وقته يخلص (من غير ما نلمس السيرفر).
// كده العرض بيشيل نفسه لوحده حتى لو الصفحة متخزنة.
export default function OfferGate({ endsAt, children }: { endsAt: string | null; children: React.ReactNode }) {
  const target = endsAt ? new Date(endsAt).getTime() : 0;
  const [ended, setEnded] = useState(false);

  useEffect(() => {
    if (!target || Number.isNaN(target)) return;
    const check = () => setEnded(Date.now() >= target);
    check();
    const id = window.setInterval(check, 1000);
    return () => window.clearInterval(id);
  }, [target]);

  if (ended) return null;
  return <>{children}</>;
}
