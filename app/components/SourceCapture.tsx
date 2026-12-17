"use client";
import { useEffect } from "react";
import { SOURCE_COOKIE, SOURCE_DAYS } from "../lib/source";

// بيحفظ مصدر الزيارة أول مرة في كوكي على نفس الدومين (30 يوم): وسوم utm لو موجودة،
// والإحالة (الموقع اللي جاله منه) والصفحة اللي دخل منها. مفيش أي طلب شبكة هنا.
export default function SourceCapture() {
  useEffect(() => {
    try {
      const has = document.cookie.split("; ").some((c) => c.startsWith(SOURCE_COOKIE + "="));
      if (has) return;
      const q = new URLSearchParams(window.location.search);
      const pick = (k: string) => {
        const v = (q.get(k) ?? "").trim();
        return v ? v.slice(0, 120) : undefined;
      };
      const utm_source = pick("utm_source");
      const utm_medium = pick("utm_medium");
      const utm_campaign = pick("utm_campaign");
      const ref = document.referrer && !document.referrer.startsWith(window.location.origin) ? document.referrer.slice(0, 400) : undefined;
      // الزيارة المباشرة من غير أي وسم أو إحالة مش بنسجلها
      if (!utm_source && !utm_campaign && !ref) return;
      const data = { utm_source, utm_medium, utm_campaign, referrer: ref, landing_path: window.location.pathname.slice(0, 200), at: new Date().toISOString() };
      document.cookie = SOURCE_COOKIE + "=" + encodeURIComponent(JSON.stringify(data)) + "; path=/; max-age=" + SOURCE_DAYS * 86400 + "; samesite=lax";
    } catch {
      // لو الكوكيز مقفولة في المتصفح، بنكمل عادي
    }
  }, []);
  return null;
}
