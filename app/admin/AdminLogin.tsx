"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { login } from "../actions/actions";
import { useToast } from "../components/Toast";

export default function AdminLogin() {
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const toast = useToast();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await login(pw);
    setBusy(false);
    if (res.ok) router.refresh();
    else toast("الباسورد غلط", "error");
  };

  return (
    <form onSubmit={submit} className="rise card p-8 max-w-sm mx-auto space-y-4 text-center">
      <span className="w-14 h-14 rounded-full mx-auto flex items-center justify-center text-white" style={{ background: "var(--forest)" }}><Lock size={24} /></span>
      <h1 className="text-xl font-extrabold text-gray-800">لوحة التحكم</h1>
      <input type="password" className="field" required autoFocus value={pw} onChange={(e) => setPw(e.target.value)} placeholder="الباسورد" />
      <button disabled={busy} className="btn-primary w-full py-3 disabled:opacity-60">{busy ? "جاري الدخول..." : "دخول"}</button>
    </form>
  );
}