// إعدادات الشحن والدفع. غيّر القيم هنا وهتظهر في الفاتورة ورسالة الواتساب.
// المفاتيح (cod / instapay / vodafone) هي اللي بتتخزن في جدول orders، واللافتات العربية بتظهر للعميل بس.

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

// مصاريف الشحن لكل محافظة بالجنيه. المحافظة اللي مش مكتوبة هنا بيظهر لها "الشحن يُحسب بعد تأكيد الطلب".
// مثال: { "الغربية": 50, "القاهرة": 70 }
// سيبها فاضية زي ما هي لحد ما تحدد الأسعار، والسلوك هيفضل زي دلوقتي بالظبط.
export const SHIPPING_FEES: Record<string, number> = {};

export const SHIPPING_PENDING_NOTE = "الشحن يُحسب بعد تأكيد الطلب";

// بيرجّع مصاريف الشحن، أو null لو المحافظة لسه مش متسعّرة
export const shippingFor = (gov: string): number | null => (gov in SHIPPING_FEES ? SHIPPING_FEES[gov] : null);

export function paymentNote(p: PaymentKey): string {
  if (p === "instapay") return INSTAPAY_ADDRESS ? `حوّل على إنستاباي: ${INSTAPAY_ADDRESS}` : "هنبعتلك بيانات التحويل بعد تأكيد الطلب";
  if (p === "vodafone") return VODAFONE_CASH_NUMBER ? `حوّل على فودافون كاش: ${VODAFONE_CASH_NUMBER}` : "هنبعتلك رقم التحويل بعد تأكيد الطلب";
  return "الدفع عند استلام الطلب";
}

// بيانات تظهر في نتائج جوجل (Structured data). سيبهما فاضيين لحد ما تكون عندك القيم الحقيقية،
// وبعدين املاها وهتظهر لوحدها: ساعات العمل ولينكات صفحاتك (فيسبوك/انستجرام...).
export const STORE_HOURS: { days: string[]; opens: string; closes: string }[] = [
  // مفتوح ٢٤ ساعة طول الأسبوع (زي ما صاحب المصنع قال). بيتحوّل لـopeningHoursSpecification في بيانات المتجر.
  { days: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "00:00", closes: "23:59" },
];
// صفحة فيسبوك الرسمية. لو الاسم اتحوّل لـ facebook.com/elsafa بعدين، غيّر السطر ده بس
// (الفوتر والـ structured data بياخدوا منها كلهم).
export const FACEBOOK_PAGE = "https://www.facebook.com/elsafafactory/";

export const SOCIAL_LINKS: string[] = [FACEBOOK_PAGE];
