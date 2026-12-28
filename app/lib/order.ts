// إعدادات الطلب: عدّلها من هنا بس
import type { PaymentKey } from "./shop-config";

export const SHIPPING_NOTE = "يُحسب بعد التأكيد";
// الطلب اللي بيتسجل من غير محافظة: مفيش سعر شحن، وبنقولها صريحة بدل ما نخترع رقم
export const SHIPPING_AGREED = "يتفق عليه على واتساب";

// صنف داخل الطلب. ده بالظبط الشكل اللي بيتخزن في orders.items
export type OrderItem = { id: number; name: string; qty: number; price: number; color?: string };

// الطلب زي ما اتسجل في قاعدة البيانات (الأرقام والأسعار كلها من السيرفر، مش من المتصفح)
export type PlacedOrder = {
  id: number;
  number: string;
  createdAt: string;
  customer: { name: string; phone: string; gov: string; area?: string; address: string; email?: string }; // email اختياري، وarea للمحافظات اللي فيها أكتر من سعر
  items: OrderItem[];
  subtotal: number;
  shipping: number | null; // null = لسه بيتحسب بعد التأكيد
  discount: number;
  couponCode: string | null;
  total: number;
  payment: PaymentKey;
  notes?: string; // ملاحظات العميل (اختياري) — بتظهر في إشعار المالك
};

// اللي المتصفح بيبعته للسيرفر: الكميات بس، والأسعار السيرفر بيقراها بنفسه
export type CreateOrderInput = {
  customer: { name: string; phone: string; gov: string; area?: string; address: string; email?: string };
  notes: string;
  payment: string;
  items: { id: number; qty: number; color?: string }[];
  expectedSubtotal: number; // إجمالي المنتجات اللي العميل شايفه، عشان نرفض لو الأسعار اتغيرت
  coupon?: string; // كود الخصم لو العميل كتبه
};

export type CreateOrderResult =
  | { ok: true; order: PlacedOrder }
  | { ok: false; error: string; code?: "total_changed" | "unavailable" | "coupon" };
