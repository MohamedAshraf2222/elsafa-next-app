"use client";
import { useEffect, useState } from "react";
import AdminNavButtons from "./AdminNavButtons";

// الجلسة بتتقرأ من البراوزر بعد ما الصفحة تتحمّل، مش من السيرفر.
// السبب: getSession بتقرا كوكي وبتسأل الداتابيز، وأي قراءة كوكي جوه الـlayout
// بتخلّي كل صفحة في الموقع ديناميكية (no-store) وتمنع أي كاش على صفحات المنتج والقسم.
// كده الـHTML بيبقى واحد لكل الزوار — مفيش أي حاجة شخصية جوّه الرد، فمفيش خطر
// إن كاش مشترك يخدم بيانات مستخدم لمستخدم تاني.
export default function AdminNav() {
  const [role, setRole] = useState<"owner" | "editor" | null>(null);
  useEffect(() => {
    let alive = true;
    fetch("/api/admin/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { role?: string } | null) => {
        if (alive && (d?.role === "owner" || d?.role === "editor")) setRole(d.role);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  return role ? <AdminNavButtons role={role} /> : null;
}
