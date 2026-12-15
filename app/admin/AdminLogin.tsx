"use client";
import { useState } from "react";
import { Lock } from "lucide-react";
import { login } from "./actions";
import { useToast } from "../components/Toast";

export default function AdminLogin() {
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await login(id, pw);
    setBusy(false);
    if (res.ok) {
      // المالك بيدخل على لوحة المؤشرات، والمحرر على المنتجات (هو اللي مسموح له بيه).
      // تنقّل كامل مش router عشان الجلسة الجديدة تتقرا من السيرفر من غير كاش قديم.
      window.location.replace(res.role === "owner" ? "/admin/dashboard" : "/admin");
      return;
    }
    toast(res.error, "error");
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-sm items-center">
      <form onSubmit={submit} className="rise adm-card w-full space-y-4 p-7 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full text-white" style={{ background: "var(--forest)" }}><Lock size={24} /></span>
        <div>
          <h1 className="text-[19px] font-extrabold text-gray-800">لوحة التحكم</h1>
          <p className="mt-1 text-[13px] leading-6 text-gray-500">ادخل ببريدك أو رقمك، أو سيب الخانة فاضية لو أنت المالك.</p>
        </div>
        <input className="adm-field" dir="ltr" autoComplete="username" value={id} onChange={(e) => setId(e.target.value)} placeholder="البريد أو رقم التليفون" aria-label="البريد أو رقم التليفون" />
        <input type="password" className="adm-field" required autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="الباسورد" aria-label="الباسورد" />
        <button disabled={busy} className="adm-btn adm-btn-primary adm-btn-lg w-full disabled:opacity-60">{busy ? "جاري الدخول..." : "دخول"}</button>
      </form>
    </div>
  );
}
