"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

// شبكة أمان للسكرول: لو قفلة سكرول الداشبورد (adm-lock أو overflow:hidden على body) فضلت موجودة
// بعد ما نخرج من /admin، بنشيلها أول ما الصفحة تتغير. من غير كده الصفحة بتفضل مش بتتحرك.
export default function ScrollGuard() {
  const pathname = usePathname() ?? "";
  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    const html = document.documentElement;
    if (html.classList.contains("adm-lock")) html.classList.remove("adm-lock");
    if (document.body.style.overflow === "hidden") document.body.style.overflow = "";
  }, [pathname]);
  return null;
}
