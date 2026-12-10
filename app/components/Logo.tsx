"use client";
import { useState } from "react";
import { LOGO_SRC, SITE } from "../lib/utils";

// لو ملف اللوجو مش موجود أو فيه مشكلة، بيظهر حرف "ص" بدل ما تظهر صورة مكسورة
export default function Logo({ size = 44, className = "" }: { size?: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className={`rounded-full flex items-center justify-center font-extrabold ${className}`} style={{ width: size, height: size, background: "var(--forest)", color: "var(--brass)", fontSize: size * 0.5 }}>
        ص
      </span>
    );
  }
  return (
    <img
      src={LOGO_SRC}
      alt={SITE.name}
      width={size}
      height={size}
      onError={() => setFailed(true)}
      className={`rounded-full object-contain bg-white shrink-0 ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
