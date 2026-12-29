// إعدادات الشحن والدفع. غيّر القيم هنا وهتظهر في الفاتورة ورسالة الواتساب.
// المفاتيح (cod / instapay / vodafone) هي اللي بتتخزن في جدول orders، واللافتات العربية بتظهر للعميل بس.
import { feeFor } from "./shipping-rates";

export type PaymentKey = "cod" | "instapay" | "vodafone";

export const PAYMENT_METHODS: Record<PaymentKey, string> = {
  cod: "كاش عند الاستلام",
  instapay: "إنستاباي",
  vodafone: "فودافون كاش",
};

// اكتب عنوان إنستاباي ورقم فودافون كاش بتوعك (لو فاضيين بنقول للعميل إننا هنبعتلهم بيانات التحويل بعد التأكيد)
export const INSTAPAY_ADDRESS = "";
export const VODAFONE_CASH_NUMBER = "";

// المحافظات اللي بتظهر في صفحة إتمام الطلب (نفس الترتيب)
export const GOVERNORATES = [
  "القاهرة", "الجيزة", "الإسكندرية", "القليوبية", "الغربية", "الدقهلية", "الشرقية", "المنوفية", "كفر الشيخ", "البحيرة",
  "دمياط", "بورسعيد", "الإسماعيلية", "السويس", "شمال سيناء", "جنوب سيناء", "الفيوم", "بني سويف", "المنيا", "أسيوط",
  "سوهاج", "قنا", "الأقصر", "أسوان", "البحر الأحمر", "الوادي الجديد", "مطروح",
] as const;

// المحافظة اللي بتظهر محددة أول ما الصفحة تفتح
export const DEFAULT_GOVERNORATE = "الغربية";

// أسعار الشحن نفسها مش في الملف ده: مكانها الوحيد app/lib/shipping-rates.ts (جدول الشركة بالمنطقة).
// الملف ده بيعيد تصديرها، فأي صفحة بتستورد من هنا بتقرا نفس الأرقام بالظبط.
export {
  RATE_CARD_CARRIER,
  RATE_CARD_EFFECTIVE,
  SHIPPING_RATES,
  SHIPPING_ON_REQUEST,
  SHIPPING_FROM,
  SHIPPING_TO,
  areasOf,
  needsArea,
  type ShippingArea,
} from "./shipping-rates";

export const SHIPPING_DAYS_NOTE = "التوصيل خلال يومين";
// 14 يوم للاسترجاع العادي (تغيير رأي)، و30 يوم لو المنتج فيه عيب — الرقم ده بيظهر للعميل وفي بيانات جوجل
export const RETURNS_DAYS = 14;
export const RETURNS_NOTE = "استبدال واسترجاع خلال 14 يوم";

export const SHIPPING_PENDING_NOTE = "الشحن يُحسب بعد تأكيد الطلب";

// بيرجّع مصاريف الشحن بالظبط، أو null لو المحافظة لسه مش متسعّرة أو المنطقة لسه ما اتاختارتش
export const shippingFor = (gov: string, area?: string): number | null => feeFor(gov, area);

export function paymentNote(p: PaymentKey): string {
  if (p === "instapay") return INSTAPAY_ADDRESS ? `حوّل على إنستاباي: ${INSTAPAY_ADDRESS}` : "هنبعتلك بيانات التحويل بعد تأكيد الطلب";
  if (p === "vodafone") return VODAFONE_CASH_NUMBER ? `حوّل على فودافون كاش: ${VODAFONE_CASH_NUMBER}` : "هنبعتلك رقم التحويل بعد تأكيد الطلب";
  return "الدفع عند استلام الطلب";
}

// بيانات تظهر في نتائج جوجل (Structured data). سيبهما فاضيين لحد ما تكون عندك القيم الحقيقية،
// وبعدين املاها وهتظهر لوحدها: ساعات العمل ولينكات صفحاتك (فيسبوك/انستجرام...).
export const STORE_HOURS: { days: string[]; opens: string; closes: string }[] = [
  // نفس الساعات المعروضة للعميل في SITE.hours والفوتر: السبت–الخميس، والجمعة مغلق.
  { days: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"], opens: "09:00", closes: "21:00" },
];
// صفحة فيسبوك الرسمية. لو الاسم اتحوّل لـ facebook.com/elsafa بعدين، غيّر السطر ده بس
// (الفوتر والـ structured data بياخدوا منها كلهم).
export const FACEBOOK_PAGE = "https://www.facebook.com/elsafafactory/";

export const SOCIAL_LINKS: string[] = [FACEBOOK_PAGE];
