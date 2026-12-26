"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ExternalLink } from "lucide-react";
import { deleteOrder, setOrderSent, setOrderStatus } from "./actions";
import { useToast } from "../../components/Toast";
import { Badge, type Tone } from "../ui";
import { sourceLabel } from "../../lib/source";

export type OrderRow = {
  id: number; number: string; created_at: string; customer_name: string; customer_phone: string; governorate: string | null; address: string | null;
  notes: string | null; items: { id: number; name: string; qty: number; price: number }[]; subtotal: number; shipping: number; shipping_pending: boolean;
  total: number; payment_method: string; status: string; whatsapp_sent_at: string | null;
  utm_source?: string | null; utm_medium?: string | null; utm_campaign?: string | null; referrer?: string | null;
};

const STATUS: Record<string, string> = { new: "جديد", confirmed: "متأكد", shipped: "اتشحن", delivered: "اتسلّم", cancelled: "ملغي" };
const TONE: Record<string, Tone> = { new: "warn", confirmed: "brand", shipped: "neutral", delivered: "positive", cancelled: "danger" };
const PAY: Record<string, string> = { cod: "كاش عند الاستلام", instapay: "إنستاباي", vodafone: "فودافون كاش" };
const fmtDate = (d: string) => new Date(d).toLocaleString("ar-EG-u-nu-latn", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" });
const waPhone = (p: string) => { const d = p.replace(/\D/g, ""); return d.startsWith("0") ? "2" + d : d; };

// قوالب الرسايل: نفس الزرار القديم موجود زي ما هو (الرسالة القديمة) + 4 قوالب جاهزة
const TEMPLATES: { key: string; label: string; text: (o: OrderRow) => string }[] = [
  { key: "legacy", label: "الرسالة القديمة", text: (o) => `أهلاً ${o.customer_name}، بخصوص طلبك رقم ${o.number} من مصنع الصفا. تحب نأكد الطلب؟` },
  { key: "confirm", label: "تأكيد الطلب", text: (o) => `أهلاً ${o.customer_name}، بخصوص طلبك رقم ${o.number} من مصنع الصفا بإجمالي ${o.total.toLocaleString("en-US")} ج.م. تحب نأكد الطلب ونبدأ التجهيز؟` },
  { key: "deposit", label: "عربون", text: (o) => `أهلاً ${o.customer_name}، لتأكيد طلبك رقم ${o.number} (${o.total.toLocaleString("en-US")} ج.م) محتاجين عربون. ابعتلنا التحويل على إنستاباي أو فودافون كاش وابعت صورة التحويل، ونبدأ التجهيز.` },
  { key: "shipping", label: "الشحن", text: (o) => `أهلاً ${o.customer_name}، طلبك رقم ${o.number} اتجهّز واتشحن وهيوصلك قريب إن شاء الله. لو محتاج أي حاجة أنا معاك.` },
  { key: "followup", label: "متابعة (ما بعتش الطلب)", text: (o) => `أهلاً ${o.customer_name}، لاحظنا إنك عملت طلب رقم ${o.number} بإجمالي ${o.total.toLocaleString("en-US")} ج.م على موقعنا وما بعتّهوش. لسه محتاجه؟ قولّي وأنا أظبطه.` },
];

function WaTemplates({ o, defaultKey }: { o: OrderRow; defaultKey: string }) {
  const [key, setKey] = useState(defaultKey);
  const t = TEMPLATES.find((x) => x.key === key) ?? TEMPLATES[0];
  return (
    <span className="flex flex-wrap items-center gap-2">
      <select className="adm-field adm-field-sm adm-field-role" value={key} onChange={(e) => setKey(e.target.value)} aria-label="نص الرسالة">
        {TEMPLATES.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
      </select>
      <a className="adm-btn adm-btn-ghost adm-btn-sm" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${waPhone(o.customer_phone)}?text=${encodeURIComponent(t.text(o))}`}>
        <ExternalLink size={15} /> افتح واتساب
      </a>
    </span>
  );
}

export default function OrdersTable({ orders }: { orders: OrderRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [tab, setTab] = useState<"all" | "unsent" | "sent" | "new">("all");
  const [busy, setBusy] = useState(false);

  const list = useMemo(() => orders.filter((o) => tab === "all" ? true : tab === "sent" ? !!o.whatsapp_sent_at : tab === "unsent" ? !o.whatsapp_sent_at && o.status !== "cancelled" : o.status === "new"), [orders, tab]);
  const counts = { all: orders.length, unsent: orders.filter((o) => !o.whatsapp_sent_at && o.status !== "cancelled").length, sent: orders.filter((o) => o.whatsapp_sent_at).length, new: orders.filter((o) => o.status === "new").length };

  const run = async (p: Promise<{ ok: boolean; error?: string }>) => {
    setBusy(true);
    const r = await p;
    setBusy(false);
    if (r.ok) router.refresh(); else toast(r.error ?? "حصل خطأ", "error");
  };

  const tabs: [typeof tab, string][] = [["all", "كل الفواتير"], ["unsent", "متابعة: عملوا طلب وما بعتوهوش"], ["sent", "اتبعتت واتساب"], ["new", "جديدة"]];
  return (
    <div>
      {tab === "unsent" && (
        <div className="adm-note mb-3">
          دول عملاء سجّلوا طلب على الموقع وما بعتّوهوش على واتساب. الرسالة الافتراضية هنا "متابعة" — ضغطة واحدة على "افتح واتساب".
        </div>
      )}
      <div className="mb-3 flex flex-wrap gap-2">
        {tabs.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`adm-chip ${tab === k ? "adm-chip-on" : ""}`}>{l} ({counts[k]})</button>
        ))}
      </div>

      <div className="adm-card adm-card-clip">
        <div className="flex items-center justify-between border-b border-[color:var(--line)] px-5 py-3">
          <p className="text-xs font-semibold text-gray-500">{list.length} فاتورة</p>
          <p className="text-xs text-gray-400">آخر 200 فاتورة</p>
        </div>

        <div className="divide-y divide-[color:var(--line)]">
          {list.map((o) => (
            <div key={o.id} className="px-5 py-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[13.5px] font-extrabold text-gray-800" dir="ltr">{o.number}</span>
                  <Badge tone={TONE[o.status] ?? "neutral"}>{STATUS[o.status] ?? o.status}</Badge>
                  {!o.whatsapp_sent_at && o.status !== "cancelled" && <Badge tone="warn">ما اتبعتتش</Badge>}
                  <span className="text-xs text-gray-500">{fmtDate(o.created_at)}</span>
                </div>
                <span className="text-[15px] font-extrabold" style={{ color: "var(--forest)" }}>
                  {o.total.toLocaleString("en-US")} <span className="text-[11.5px] font-semibold text-gray-400">ج.م</span>
                  {o.shipping_pending ? <span className="text-xs font-normal text-gray-500"> (بدون الشحن)</span> : null}
                </span>
              </div>

              <div className="mt-1.5 text-[13px] text-gray-700">
                <b>{o.customer_name}</b> · <a className="underline" dir="ltr" href={`tel:${o.customer_phone}`}>{o.customer_phone}</a> · {o.governorate} {o.address ? `— ${o.address}` : ""}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500">
                <span>{PAY[o.payment_method] ?? o.payment_method} · {o.items.reduce((s, i) => s + i.qty, 0)} قطعة</span>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-600" title={o.referrer ?? ""}>المصدر: {sourceLabel(o)}</span>
              </div>

              <details className="mt-1 text-[13px]">
                <summary className="cursor-pointer text-gray-600">المنتجات</summary>
                <ul className="mt-1 space-y-0.5 text-gray-700">{o.items.map((i) => <li key={i.id}>• {i.name} × {i.qty} = {(i.price * i.qty).toLocaleString("en-US")}</li>)}</ul>
                {o.notes && <p className="mt-1 text-gray-500">ملاحظات: {o.notes}</p>}
              </details>

              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <select disabled={busy} className="adm-field adm-field-sm adm-field-role" value={o.status} onChange={(e) => run(setOrderStatus(o.id, e.target.value))} aria-label="حالة الطلب">
                  {Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
                {o.whatsapp_sent_at ? (
                  <button disabled={busy} className="adm-btn adm-btn-ghost adm-btn-sm !text-emerald-700" title="اضغط لإلغاء العلامة" onClick={() => run(setOrderSent(o.id, false))}>
                    <Check size={15} /> اتبعتت ({fmtDate(o.whatsapp_sent_at)})
                  </button>
                ) : (
                  <>
                    <button disabled={busy} className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => run(setOrderSent(o.id, true))}>علّم إنها اتبعتت</button>
                    <WaTemplates key={tab} o={o} defaultKey={tab === "unsent" ? "followup" : "legacy"} />
                  </>
                )}
                <button disabled={busy} className="adm-btn adm-btn-danger adm-btn-sm mr-auto" onClick={() => { if (window.confirm(`حذف الفاتورة ${o.number}؟`)) run(deleteOrder(o.id)); }}>حذف</button>
              </div>
            </div>
          ))}

          {list.length === 0 && <p className="px-5 py-10 text-center text-[13px] text-gray-500">مفيش فواتير هنا.</p>}
        </div>
      </div>
    </div>
  );
}
