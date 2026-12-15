import { LOGO_SRC, SITE, imgSrc } from "../lib/utils";
import { SHIPPING_PENDING_NOTE } from "../lib/shop-config";

// ألوان الفاتورة: غيّرهم هنا لو عايزها حمرا زي القديمة (ACCENT = "#c40000")
const ACCENT = "#14352e";
const SOFT = "#f2f3f0";
const GOLD = "#b8893b";

export type InvoiceItem = { id: number; name: string; code: string; qty: number; price: number; image: string };
export type InvoiceData = {
  number: string;
  dateLabel: string;
  customer: { name: string; phone: string; gov: string; address: string };
  items: InvoiceItem[];
  subtotal?: number;
  shipping?: number | null; // null = بيتحسب بعد التأكيد
  paymentLabel?: string;
  paymentNote?: string;
  total: number;
};

const money = (n: number) => `${n.toLocaleString("en-US")} جنيه`;
const COLS = "52px 1fr 34px 62px 70px";

export default function Invoice({ data, ref }: { data: InvoiceData; ref?: React.Ref<HTMLDivElement> }) {
  const pieces = data.items.reduce((s, i) => s + i.qty, 0);
  return (
    <div ref={ref} dir="rtl" style={{ width: 360, background: "#fff", color: "#1c1f1d", padding: 16, borderRadius: 14, borderTop: `4px solid ${ACCENT}`, fontSize: 12 }}>
      {/* الهيدر */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, paddingBottom: 10, borderBottom: "1px solid #e2e5df" }}>
        <img src={LOGO_SRC} alt="" width={48} height={48} style={{ width: 48, height: 48, borderRadius: 8, objectFit: "contain", background: "#fff" }} />
        <div style={{ flex: 1, lineHeight: 1.5 }}>
          <div style={{ fontSize: 17, fontWeight: 800, color: ACCENT }}>{SITE.name} للمفروشات</div>
          <div style={{ color: "#6b7571", fontSize: 11 }}>{SITE.address} · جملة للتجار</div>
          <div style={{ color: GOLD, fontWeight: 700, fontSize: 11 }} dir="ltr" >واتساب / اتصال: {SITE.phoneLocal}</div>
        </div>
        <div style={{ fontWeight: 800, fontSize: 13 }}>فاتورة طلب</div>
      </div>

      <div style={{ padding: "8px 0", lineHeight: 1.7, color: "#3d4a45" }}>
        <div>رقم الفاتورة: <span dir="ltr" style={{ fontWeight: 700 }}>{data.number}</span></div>
        <div>التاريخ: {data.dateLabel}</div>
        {data.customer.name && (
          <div style={{ marginTop: 4, padding: "6px 8px", background: SOFT, borderRadius: 8 }}>
            العميل: <b>{data.customer.name}</b> · <span dir="ltr">{data.customer.phone}</span><br />
            {data.customer.gov} — {data.customer.address}
          </div>
        )}
      </div>

      {/* الجدول */}
      <div style={{ display: "grid", gridTemplateColumns: COLS, gap: 6, background: ACCENT, color: "#fff", padding: "8px 6px", borderRadius: "8px 8px 0 0", fontWeight: 700, fontSize: 11, textAlign: "center" }}>
        <span>الصورة</span><span style={{ textAlign: "right" }}>الصنف</span><span>الكمية</span><span>السعر</span><span>الإجمالي</span>
      </div>
      {data.items.map((it, i) => (
        <div key={it.id} style={{ display: "grid", gridTemplateColumns: COLS, gap: 6, alignItems: "center", padding: "8px 6px", background: i % 2 ? SOFT : "#fff", borderBottom: "1px solid #eee", textAlign: "center" }}>
          {it.image ? <img src={imgSrc(it.image)} alt="" crossOrigin="anonymous" style={{ width: 48, height: 48, objectFit: "cover", borderRadius: 6 }} /> : <span />}
          <span style={{ textAlign: "right", lineHeight: 1.4 }}>
            {it.name}
            <br />
            <span dir="ltr" style={{ color: GOLD, fontSize: 10, fontWeight: 700 }}>{it.code}</span>
          </span>
          <b style={{ color: ACCENT }}>{it.qty}</b>
          <span>{it.price.toLocaleString("en-US")}</span>
          <b style={{ color: ACCENT }}>{(it.price * it.qty).toLocaleString("en-US")}</b>
        </div>
      ))}

      <div style={{ marginTop: 10, padding: "8px 10px", background: SOFT, borderRadius: 8, lineHeight: 1.9 }}>
        {data.subtotal !== undefined && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span>إجمالي المنتجات</span><b>{money(data.subtotal)}</b></div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>الشحن</span>
              <b>{data.shipping == null ? SHIPPING_PENDING_NOTE : data.shipping === 0 ? "مجاني" : money(data.shipping)}</b>
            </div>
          </>
        )}
        {data.paymentLabel && (
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><span>طريقة الدفع</span><b style={{ textAlign: "left" }}>{data.paymentLabel}</b></div>
        )}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 4, paddingTop: 6, borderTop: "1px dashed #c9cec8" }}>
          <b style={{ fontSize: 15, color: ACCENT }}>{data.shipping == null && data.subtotal !== undefined ? "الإجمالي (غير شامل الشحن)" : "الإجمالي"}: {money(data.total)}</b>
          <span style={{ color: "#6b7571", fontSize: 11 }}>الأصناف: {data.items.length} · القطع: {pieces}</span>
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
