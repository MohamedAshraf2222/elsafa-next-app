import { PAYMENT_METHODS, SHIPPING_PENDING_NOTE, type PaymentKey } from "./shop-config";
import type { PlacedOrder } from "./order";

// نص الطلب اللي بيتبعت على واتساب. مكان واحد بس عشان الفاتورة والرسالة مايختلفوش:
// كل سطر في الأصناف + إجمالي المنتجات + الخصم (لو فيه) + الشحن = الإجمالي اللي العميل شايفه.
const shippingLabel = (n: number | null) => (n === null ? SHIPPING_PENDING_NOTE : n === 0 ? "مجاني" : `${n.toLocaleString("en-US")} ج.م`);

export function orderMessage(o: PlacedOrder, notes?: string): string {
  const discount = Number(o.discount) || 0;
  return (
    `طلب جديد من الموقع\nرقم الفاتورة: ${o.number}\nالاسم: ${o.customer.name}\nالتليفون: ${o.customer.phone}\nالمحافظة: ${o.customer.gov}${o.customer.area ? ` — ${o.customer.area}` : ""}\nالعنوان: ${o.customer.address}\n\nالمنتجات:\n` +
    o.items.map((i) => `• ${i.name}${i.color ? ` — اللون: ${i.color}` : ""} × ${i.qty} = ${(i.price * i.qty).toLocaleString("en-US")} ج.م`).join("\n") +
    `\n\nإجمالي المنتجات: ${o.subtotal.toLocaleString("en-US")} ج.م` +
    (discount > 0 ? `\nخصم${o.couponCode ? ` (${o.couponCode})` : ""}: -${discount.toLocaleString("en-US")} ج.م` : "") +
    `\nالشحن: ${shippingLabel(o.shipping)}` +
    `\nالإجمالي: ${o.total.toLocaleString("en-US")} ج.م` +
    `\nطريقة الدفع: ${PAYMENT_METHODS[o.payment as PaymentKey]}` +
    (notes ? `\n\nملاحظات: ${notes}` : "")
  );
}
