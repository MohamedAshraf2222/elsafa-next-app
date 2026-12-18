"use client";
import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Modal } from "../ui";
import { useToast } from "../../components/Toast";
import { resetCounters } from "./actions";

// زرار تصفير العدادات: بيطلب تأكيد صريح الأول، ومبيمسحش غير بيانات التتبع.
export default function ResetButton() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const router = useRouter();

  const run = async () => {
    setBusy(true);
    try {
      const res = await resetCounters();
      if (res.ok) {
        toast(`اتصفّرت العدادات: ${res.events.toLocaleString("en-US")} حدث و${res.stats.toLocaleString("en-US")} صف ملخص`);
        setOpen(false);
        router.refresh();
      } else {
        toast(res.error, "error");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" className="adm-btn adm-btn-danger adm-btn-sm" onClick={() => setOpen(true)}>
        <Trash2 size={15} /> تصفير العدادات
      </button>

      {open && (
        <Modal
          title="تصفير العدادات"
          sub="مش هينفع ترجع بعد كده"
          onClose={() => { if (!busy) setOpen(false); }}
          footer={
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => setOpen(false)} disabled={busy}>إلغاء</button>
              <button type="button" className="adm-btn adm-btn-danger adm-btn-sm" onClick={run} disabled={busy}>
                {busy ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />} امسح كل الأرقام
              </button>
            </div>
          }
        >
          <div className="space-y-3 text-[13.5px] leading-relaxed text-gray-700">
            <p className="font-semibold text-red-700">هيتحذف نهائياً ومالوش رجعة:</p>
            <ul className="list-inside list-disc space-y-1">
              <li>كل المشاهدات المسجلة</li>
              <li>كل الإضافات للسلة</li>
              <li>كل ضغطات واتساب</li>
              <li>الملخص اليومي للأرقام القديمة</li>
            </ul>
            <p className="font-semibold text-gray-800">ومش هيتأثر خالص:</p>
            <p>المنتجات، الطلبات، العملاء، العروض، الكوبونات، ولا أي بيانات تانية في الموقع.</p>
            <p className="text-gray-500">و«دلوقتي على الموقع» مش بيتأثر لأنه حالة لحظية مش عدّاد — بيعرض مين فاتح الموقع دلوقتي.</p>
          </div>
        </Modal>
      )}
    </>
  );
}
