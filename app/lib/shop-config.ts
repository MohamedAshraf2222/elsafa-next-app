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
// مصاريف الشحن لكل محافظة بالجنيه — نفس أسعار نسخة التجار، والمصدر الوحيد للأرقام دي:
// صفحة الشحن وصفحة الطلب والفاتورة كلهم بيقروا من هنا. غيّر السعر هنا بس.
export const SHIPPING_FEES: Record<string, number> = {
  "الغربية": 135,
  "القاهرة": 145,
  "الجيزة": 135,
  "الإسكندرية": 135,
  "البحيرة": 135,
  "الشرقية": 135,
  "كفر الشيخ": 135,
  "المنوفية": 135,
  "دمياط": 135,
  "القليوبية": 135,
  "الدقهلية": 135,
  "الإسماعيلية": 145,
  "السويس": 200,
  "بورسعيد": 145,
  "الفيوم": 155,
  "بني سويف": 155,
  "المنيا": 155,
  "أسيوط": 155,
  "سوهاج": 165,
  "قنا": 185,
  "الأقصر": 205,
  "أسوان": 225,
  "الوادي الجديد": 280,
  "البحر الأحمر": 240,
  "جنوب سيناء": 290,
  "مطروح": 210,
};

// محافظات بتتسعّر عند الطلب (مش في الجدول)
export const SHIPPING_ON_REQUEST = ["شمال سيناء"];

export const SHIPPING_DAYS_NOTE = "التوصيل خلال يومين";
// 14 يوم للاسترجاع العادي (تغيير رأي)، و30 يوم لو المنتج فيه عيب — الرقم ده بيظهر للعميل وفي بيانات جوجل
export const RETURNS_DAYS = 14;
export const RETURNS_NOTE = "استبدال واسترجاع خلال 14 يوم";
export const SHIPPING_FROM = Math.min(...Object.values(SHIPPING_FEES));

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
  // { days: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"], opens: "09:00", closes: "21:00" },
];
// صفحة فيسبوك الرسمية. لو الاسم اتحوّل لـ facebook.com/elsafa بعدين، غيّر السطر ده بس
// (الفوتر والـ structured data بياخدوا منها كلهم).
export const FACEBOOK_PAGE = "https://www.facebook.com/elsafafactory/";

export const SOCIAL_LINKS: string[] = [FACEBOOK_PAGE];
