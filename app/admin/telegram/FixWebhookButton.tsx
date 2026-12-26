"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Wrench } from "lucide-react";
import { fixWebhook } from "./actions";

// زرار تصليح الويب هوك: بيسجّل الويب هوك من جديد على الدومين اللي الصفحة مفتوحة عليه.
export default function FixWebhookButton() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const router = useRouter();

  const run = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await fixWebhook();
      setMsg({ ok: r.ok, text: r.message });
      if (r.ok) router.refresh(); // الصفحة تعيد قراءة حالة الويب هوك من تليجرام
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col items-stretch gap-1.5 sm:items-end">
      <button type="button" onClick={run} disabled={busy}
        className="btn-primary btn-md inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap">
        {busy ? <Loader2 size={18} className="animate-spin" /> : <Wrench size={18} />}
        صلّح الويب هوك
      </button>
      {msg && (
        <span className={`text-[12.5px] font-semibold ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</span>
      )}
    </div>
  );
}
