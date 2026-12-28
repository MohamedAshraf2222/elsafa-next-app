import { LOGO_SRC, SITE, imgSrc } from "../lib/utils";
import { SHIPPING_PENDING_NOTE } from "../lib/shop-config";

// ألوان الفاتورة: غيّرهم هنا لو عايزها حمرا زي القديمة (ACCENT = "#c40000")
const ACCENT = "#14352e";
const SOFT = "#f2f3f0";
const GOLD = "#8a6222"; // أغمق شوية: النص الذهبي على أبيض كان واطي التباين

export type InvoiceItem = { id: number; name: string; code: string; qty: number; price: number; image: string; color?: string };
export type InvoiceData = {
  number: string;
  dateLabel: string;
  customer: { name: string; phone: string; gov: string; area?: string; address: string };
  items: InvoiceItem[];
  subtotal?: number;
  discount?: number;        // الخصم بكود الكوبون (لو فيه)
  couponCode?: string | null;
  shipping?: number | null; // null = بيتحسب بعد التأكيد
  paymentLabel?: string;
  paymentNote?: string;
  total: number;
};

const money = (n: number) => `${n.toLocaleString("en-US")} جنيه`;
// عرض الأعمدة: الصورة / الصنف (باقي المساحة) / الكمية / السعر / الإجمالي
const COLS = "40px minmax(0,1fr) 34px 52px 62px";
const NUM = { fontVariantNumeric: "tabular-nums", direction: "ltr" } as const;

// سطر المكان: بيجمع المحافظة والعنوان ويشيل الفواصل الفاضية (كان بيطلع "--" لو العنوان فاضي)
const placeLine = (gov: string, area: string | undefined, address: string) =>
  [gov, area, address].map((s) => (s ?? "").trim()).filter(Boolean).join(" · ");

export default function Invoice({ data, ref }: { data: InvoiceData; ref?: React.Ref<HTMLDivElement> }) {
  const pieces = data.items.reduce((s, i) => s + i.qty, 0);
  return (
    // flexShrink: 0 — من غيرها الفاتورة كانت بتتضغط جوه نافذة الموبايل (328px بدل 344) وعمود الصنف كان بيفضل 42px
    <div ref={ref} dir="rtl" style={{ width: 344, boxSizing: "border-box", flexShrink: 0, background: "#fff", color: "#1c1f1d", padding: 14, borderRadius: 14, borderTop: `4px solid ${ACCENT}`, fontSize: 12 }}>
      {/* الهيدر */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, paddingBottom: 10, borderBottom: "1px solid #e2e5df" }}>
        <img src={LOGO_SRC} alt="" width={48} height={48} style={{ width: 48, height: 48, borderRadius: 8, objectFit: "contain", background: "#fff" }} />
        <div style={{ flex: 1, minWidth: 0, lineHeight: 1.5 }}>
          <div style={{ fontSize: 16, fontWeight: 800, color: ACCENT }}>{SITE.name} للمفروشات</div>
          <div style={{ color: "#6b7571", fontSize: 10.5 }}>{SITE.address} · جملة للتجار</div>
          <div style={{ color: GOLD, fontWeight: 700, fontSize: 11 }} dir="ltr" >واتساب / اتصال: {SITE.phoneLocal}</div>
        </div>
        <div style={{ fontWeight: 800, fontSize: 12, flexShrink: 0, whiteSpace: "nowrap" }}>فاتورة طلب</div>
      </div>

      <div style={{ padding: "8px 0", lineHeight: 1.7, color: "#3d4a45" }}>
        <div>رقم الفاتورة: <span dir="ltr" style={{ fontWeight: 700 }}>{data.number}</span></div>
        <div>التاريخ: {data.dateLabel}</div>
        {data.customer.name && (
          <div style={{ marginTop: 4, padding: "6px 8px", background: SOFT, borderRadius: 8 }}>
            العميل: <b>{data.customer.name}</b> · <span dir="ltr">{data.customer.phone}</span>
            {placeLine(data.customer.gov, data.customer.area, data.customer.address) && <><br />{placeLine(data.customer.gov, data.customer.area, data.customer.address)}</>}
          </div>
        )}
      </div>

      {/* الجدول */}
      <div style={{ display: "grid", gridTemplateColumns: COLS, gap: 5, background: ACCENT, color: "#fff", padding: "8px 4px", borderRadius: "8px 8px 0 0", fontWeight: 700, fontSize: 9.5, textAlign: "center" }}>
        <span>الصورة</span><span style={{ textAlign: "right" }}>الصنف</span><span style={{ textAlign: "right" }}>الكمية</span><span style={{ textAlign: "right" }}>السعر</span><span style={{ textAlign: "right" }}>الإجمالي</span>
      </div>
      {data.items.map((it, i) => (
        <div key={it.id} style={{ display: "grid", gridTemplateColumns: COLS, gap: 5, alignItems: "center", padding: "7px 4px", background: i % 2 ? SOFT : "#fff", borderBottom: "1px solid #eee", textAlign: "center" }}>
          {it.image ? <img src={imgSrc(it.image)} alt="" crossOrigin="anonymous" style={{ width: 42, height: 42, objectFit: "cover", borderRadius: 6 }} /> : <span />}
          <span style={{ textAlign: "right", lineHeight: 1.35, minWidth: 0 }}>
            <span style={{ display: "block" }}>{it.name}</span>
            {it.color && <span style={{ display: "block", color: "#6b7280", fontSize: 9.5, fontWeight: 700, marginTop: 1 }}>اللون: {it.color}</span>}
            {/* الكود بخط لاتيني ثابت: نفس علاج .ltr-code اللي في الصفحات، بس inline عشان الفاتورة بتتصوّر كصورة */}
            <span dir="ltr" style={{ display: "block", color: GOLD, fontSize: 10, fontWeight: 700, marginTop: 1, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace', fontVariantLigatures: "none", letterSpacing: 0, whiteSpace: "nowrap", unicodeBidi: "isolate" }}>{it.code}</span>
          </span>
          <b style={{ color: ACCENT, ...NUM, textAlign: "right" }}>{it.qty}</b>
          <span style={{ ...NUM, textAlign: "right" }}>{it.price.toLocaleString("en-US")}</span>
          <b style={{ color: ACCENT, ...NUM, textAlign: "right" }}>{(it.price * it.qty).toLocaleString("en-US")}</b>
        </div>
      ))}

      <div style={{ marginTop: 10, padding: "8px 10px", background: SOFT, borderRadius: 8, lineHeight: 1.9 }}>
        {data.subtotal !== undefined && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span>إجمالي المنتجات</span><b>{money(data.subtotal)}</b></div>
            {!!data.discount && data.discount > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between", color: "#0f7a5a" }}>
                <span>خصم{data.couponCode ? ` (${data.couponCode})` : ""}</span>
                <b>- {money(data.discount)}</b>
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>الشحن</span>
              <b>{data.shipping == null ? SHIPPING_PENDING_NOTE : data.shipping === 0 ? "مجاني" : money(data.shipping)}</b>
            </div>
          </>
        )}
        {data.paymentLabel && (
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><span>طريقة الدفع</span><b style={{ textAlign: "left" }}>{data.paymentLabel}</b></div>
        )}
        <div style={{ marginTop: 4, paddingTop: 6, borderTop: "1px dashed #c9cec8" }}>
          <b style={{ fontSize: 15, color: ACCENT }}>{data.shipping == null && data.subtotal !== undefined ? "الإجمالي (غير شامل الشحن)" : "الإجمالي"}: {money(data.total)}</b>
          <div style={{ color: "#6b7571", fontSize: 11, marginTop: 1, textAlign: "left" }}>الأصناف: {data.items.length} · القطع: {pieces}</div>
        </div>
        {data.paymentNote && <div style={{ color: "#6b7571", fontSize: 11, marginTop: 2 }}>{data.paymentNote}</div>}
      </div>

      <div style={{ textAlign: "center", marginTop: 12, paddingTop: 10, borderTop: "1px solid #e2e5df", lineHeight: 1.7 }}>
        <div style={{ fontWeight: 700 }}>أرسل صورة الفاتورة على واتساب <span dir="ltr">{SITE.phoneLocal}</span> لتأكيد الطلب</div>
        <div style={{ color: "#8a938f", fontSize: 10 }}>{SITE.name} للمفروشات</div>
      </div>
    </div>
  );
}
