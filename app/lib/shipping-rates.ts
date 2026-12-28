// أسعار شحن «إيرجنت للشحن» من المحلة لكل المحافظات — اعتبارًا من 2026-12-10.
// ده المصدر الوحيد للأرقام دي في الموقع كله: صفحة الشحن وصفحة الطلب والفاتورة ورسالة
// الواتساب وبيانات جوجل كلهم بيقروا من هنا. عدّل السعر هنا وبس.
// الجدول في الأصل بالمنطقة مش بالمحافظة، فالسعر هنا لكل منطقة، وسعر المحافظة
// بيتحسب من المناطق بتاعتها: لو كلها بسعر واحد يبقى هو سعرها، ولو فيها أكتر من سعر
// العميل بيختار منطقته في صفحة الطلب (مفيش سعر بنخترعه في النص).

export const RATE_CARD_CARRIER = "إيرجنت للشحن";
export const RATE_CARD_EFFECTIVE = "2026-12-10";

export type ShippingArea = { area: string; fee: number };
export type ShippingRate = { gov: string; areas: ShippingArea[] };

// ترتيب المناطق زي ما هو في جدول الشركة. أول منطقة في كل محافظة هي المدينة الأساسية.
export const SHIPPING_RATES: ShippingRate[] = [
  { gov: "القاهرة", areas: [
    { area: "القاهرة", fee: 140 },
    { area: "الشروق", fee: 150 },
    { area: "بدر", fee: 150 },
    { area: "العاصمة الإدارية", fee: 150 },
  ] },
  { gov: "الجيزة", areas: [
    { area: "الجيزة", fee: 140 },
    { area: "أكتوبر", fee: 140 },
  ] },
  { gov: "الإسكندرية", areas: [
    { area: "مناطق إسكندرية", fee: 140 },
    { area: "العجمي", fee: 140 },
    { area: "المنشية", fee: 140 },
    { area: "سموحة", fee: 140 },
    { area: "إدكو", fee: 140 },
    { area: "ميامي", fee: 140 },
    { area: "محرم بيك", fee: 140 },
    { area: "سيدي بشر", fee: 140 },
    { area: "الهانوفيل", fee: 140 },
    { area: "العامرية", fee: 140 },
    { area: "برج العرب", fee: 140 },
    { area: "الكيلو 21", fee: 140 },
    { area: "السيف", fee: 140 },
  ] },
  { gov: "القليوبية", areas: [
    { area: "مدينة بنها", fee: 140 },
    { area: "قرى بنها", fee: 140 },
  ] },
  { gov: "الغربية", areas: [
    { area: "مدينة المحلة", fee: 120 },
    { area: "سمنود", fee: 120 },
    { area: "قرى المحلة", fee: 120 },
    { area: "محلة روح", fee: 120 },
    { area: "مدينة طنطا", fee: 140 },
    { area: "كفر الزيات", fee: 140 },
    { area: "زفتى", fee: 140 },
    { area: "بسيون", fee: 140 },
    { area: "السنطة", fee: 140 },
    { area: "الحامول", fee: 140 },
    { area: "قلين", fee: 140 },
    { area: "قطور", fee: 140 },
    { area: "بلطيم", fee: 140 },
    { area: "مطوبس", fee: 140 },
    { area: "سيدي سالم", fee: 140 },
    { area: "قوة", fee: 140 },
    { area: "بيلا", fee: 140 },
  ] },
  { gov: "الدقهلية", areas: [
    { area: "مدينة المنصورة", fee: 140 },
    { area: "شربين", fee: 140 },
    { area: "بلقاس", fee: 140 },
    { area: "أجا", fee: 140 },
    { area: "نبروه", fee: 140 },
    { area: "طلخا", fee: 140 },
    { area: "السنبلاوين", fee: 140 },
    { area: "جمصة", fee: 140 },
    { area: "تمي الأمديد", fee: 140 },
    { area: "المنزلة", fee: 140 },
    { area: "منية النصر", fee: 140 },
    { area: "دكرنس", fee: 140 },
    { area: "المطرية", fee: 140 },
    { area: "طناح", fee: 140 },
    { area: "محلة دمنة", fee: 140 },
    { area: "قرى طنامل", fee: 140 },
    { area: "قرى صهرجت", fee: 140 },
    { area: "قرى خط امتيدة ودماص", fee: 140 },
  ] },
  { gov: "الشرقية", areas: [
    { area: "مدينة الزقازيق", fee: 140 },
    { area: "العاشر من رمضان", fee: 140 },
    { area: "مشتول السوق", fee: 140 },
    { area: "ديرب نجم", fee: 140 },
    { area: "أبو حماد", fee: 140 },
    { area: "أبو كبير", fee: 140 },
    { area: "بلبيس", fee: 140 },
    { area: "الحسينية", fee: 140 },
    { area: "فاقوس", fee: 140 },
    { area: "ههيا", fee: 140 },
    { area: "أولاد صقر", fee: 140 },
    { area: "كفر صقر", fee: 140 },
    { area: "صان الحجر", fee: 140 },
    { area: "الصالحية", fee: 140 },
    { area: "الإبراهيمية", fee: 140 },
    { area: "منيا القمح", fee: 140 },
    { area: "كفر نجم", fee: 140 },
    { area: "أنشاص", fee: 140 },
    { area: "القنيات", fee: 140 },
  ] },
  { gov: "المنوفية", areas: [
    { area: "مدينة شبين الكوم", fee: 140 },
    { area: "أشمون", fee: 140 },
    { area: "منوف", fee: 140 },
    { area: "الباجور", fee: 140 },
    { area: "تلا", fee: 140 },
    { area: "الشهداء", fee: 140 },
    { area: "بركة السبع", fee: 140 },
    { area: "قرى شبين الكوم", fee: 140 },
    { area: "السادات", fee: 140 },
    { area: "قويسنا", fee: 140 },
    { area: "وادي النطرون", fee: 140 },
    { area: "كفر داود", fee: 140 },
    { area: "البريجات", fee: 140 },
  ] },
  { gov: "كفر الشيخ", areas: [
    { area: "مدينة كفر الشيخ", fee: 140 },
    { area: "مدينة دسوق", fee: 140 },
  ] },
  { gov: "البحيرة", areas: [
    { area: "مدينة دمنهور", fee: 140 },
    { area: "كفر الدوار", fee: 140 },
    { area: "كوم حمادة", fee: 140 },
    { area: "شبراخيت", fee: 140 },
    { area: "حوش عيسى", fee: 140 },
    { area: "الدلنجات", fee: 140 },
    { area: "أبو المطامير", fee: 140 },
    { area: "النوبارية", fee: 140 },
    { area: "المحمودية", fee: 140 },
    { area: "أبو حمص", fee: 140 },
    { area: "الرحمانية", fee: 140 },
    { area: "إيتاي البارود", fee: 140 },
    { area: "التوفيقية", fee: 140 },
    { area: "مركز بدر", fee: 140 },
  ] },
  { gov: "دمياط", areas: [
    { area: "مدينة دمياط الجديدة", fee: 140 },
    { area: "مدينة دمياط القديمة", fee: 140 },
    { area: "كفر البطيخ", fee: 140 },
    { area: "فارسكور", fee: 140 },
    { area: "الزرقا", fee: 140 },
    { area: "رأس البر", fee: 140 },
    { area: "السنانية", fee: 140 },
    { area: "كفر سعد", fee: 140 },
    { area: "المنطقة الصناعية", fee: 140 },
    { area: "عزبة البرج", fee: 140 },
  ] },
  { gov: "بورسعيد", areas: [
    { area: "مدينة بورسعيد", fee: 150 },
    { area: "القنطرة غرب", fee: 150 },
    { area: "بورفؤاد", fee: 150 },
  ] },
  { gov: "الإسماعيلية", areas: [
    { area: "مدينة الإسماعيلية", fee: 150 },
    { area: "فايد", fee: 150 },
    { area: "أبو سلطان", fee: 150 },
    { area: "أبو عطوة", fee: 150 },
    { area: "التل الكبير", fee: 150 },
    { area: "القصاصين", fee: 150 },
    { area: "أبو صوير", fee: 150 },
    { area: "المستقبل", fee: 150 },
    { area: "المنطقة الصناعية", fee: 150 },
    { area: "الشيخ زايد", fee: 150 },
  ] },
  { gov: "السويس", areas: [
    { area: "مدينة السويس", fee: 150 },
    { area: "العين السخنة", fee: 205 },
  ] },
  { gov: "جنوب سيناء", areas: [
    { area: "مدينة شرم الشيخ", fee: 260 },
    { area: "الطور", fee: 260 },
    { area: "رأس سدر", fee: 260 },
    { area: "أبو زنيمة", fee: 260 },
    { area: "أبو رديس", fee: 260 },
    { area: "المنشية", fee: 260 },
    { area: "دهب", fee: 350 },
    { area: "نويبع", fee: 350 },
  ] },
  { gov: "الفيوم", areas: [
    { area: "مدينة الفيوم", fee: 170 },
    { area: "سنورس", fee: 170 },
    { area: "طامية", fee: 170 },
    { area: "أبشواي", fee: 170 },
    { area: "الشواشنة", fee: 170 },
    { area: "أطسا", fee: 170 },
    { area: "سنهور", fee: 170 },
  ] },
  { gov: "بني سويف", areas: [
    { area: "مدينة بني سويف", fee: 170 },
    { area: "الواسطي", fee: 170 },
    { area: "ناصر", fee: 170 },
    { area: "ببا", fee: 170 },
    { area: "أهناسيا", fee: 170 },
    { area: "سمسطا", fee: 170 },
    { area: "الفشن", fee: 170 },
  ] },
  { gov: "المنيا", areas: [
    { area: "مدينة المنيا", fee: 170 },
    { area: "مغاغة", fee: 170 },
    { area: "بني مزار", fee: 170 },
    { area: "مطاي", fee: 170 },
    { area: "سمالوط", fee: 170 },
    { area: "المنيا الجديدة", fee: 170 },
    { area: "أبو قرقاص", fee: 170 },
    { area: "ملوي", fee: 170 },
    { area: "ديرمواس", fee: 170 },
    { area: "العدوة", fee: 170 },
  ] },
  { gov: "أسيوط", areas: [
    { area: "مدينة أسيوط", fee: 180 },
    { area: "ديروط", fee: 180 },
    { area: "القوصية", fee: 180 },
    { area: "منفلوط", fee: 180 },
    { area: "صدفا", fee: 180 },
    { area: "أبو تيج", fee: 180 },
  ] },
  { gov: "سوهاج", areas: [
    { area: "مدينة سوهاج", fee: 180 },
    { area: "طما", fee: 190 },
    { area: "البلينا", fee: 190 },
    { area: "جرجا", fee: 190 },
    { area: "أخميم", fee: 190 },
    { area: "ساقلته", fee: 190 },
    { area: "المنشاه", fee: 190 },
    { area: "دار السلام", fee: 190 },
    { area: "المراغة", fee: 190 },
    { area: "طهطا", fee: 190 },
    { area: "جهينة", fee: 190 },
  ] },
  { gov: "قنا", areas: [
    { area: "مدينة قنا", fee: 200 },
    { area: "فرشوط", fee: 200 },
    { area: "نجع حمادي", fee: 200 },
    { area: "أبو تشت", fee: 200 },
    { area: "الألومنيوم", fee: 200 },
    { area: "قوص", fee: 200 },
    { area: "قفط", fee: 200 },
    { area: "دشنا", fee: 200 },
    { area: "نقادة", fee: 200 },
    { area: "قرى حجازة", fee: 200 },
  ] },
  { gov: "الأقصر", areas: [
    { area: "مدينة الأقصر", fee: 245 },
    { area: "إسنا", fee: 245 },
    { area: "أرمنت", fee: 245 },
  ] },
  { gov: "أسوان", areas: [
    { area: "مدينة أسوان", fee: 265 },
    { area: "كوم أمبو", fee: 265 },
    { area: "إدفو", fee: 265 },
    { area: "صحاري", fee: 265 },
  ] },
  { gov: "البحر الأحمر", areas: [
    { area: "مدينة الغردقة", fee: 260 },
    { area: "سفاجا", fee: 300 },
    { area: "الجونة", fee: 300 },
    { area: "رأس غارب", fee: 300 },
    { area: "القصير", fee: 300 },
    { area: "مرسى علم", fee: 300 },
  ] },
  { gov: "الوادي الجديد", areas: [
    { area: "الداخلة", fee: 320 },
    { area: "الخارجة", fee: 320 },
  ] },
  { gov: "مطروح", areas: [
    { area: "مدينة مرسى مطروح", fee: 250 },
    { area: "الساحل الشمالي", fee: 300 },
  ] },
];

// محافظات بتتسعّر عند الطلب (مش في جدول الشركة)
export const SHIPPING_ON_REQUEST: string[] = ["شمال سيناء"];

const BY_GOV = new Map(SHIPPING_RATES.map((r) => [r.gov, r]));

export const areasOf = (gov: string): ShippingArea[] => BY_GOV.get(gov)?.areas ?? [];

// فيه أكتر من سعر جوه المحافظة؟ يبقى لازم العميل يختار منطقته
export const needsArea = (gov: string): boolean => new Set(areasOf(gov).map((a) => a.fee)).size > 1;

// السعر بالظبط: null معناها «لسه مش معروف» (محافظة مش مسعّرة، أو منطقة لسه ما اتاختارتش)
export function feeFor(gov: string, area?: string): number | null {
  const areas = areasOf(gov);
  if (areas.length === 0) return null;
  if (!needsArea(gov)) return areas[0].fee;
  const picked = area ? areas.find((a) => a.area === area) : undefined;
  return picked ? picked.fee : null;
}

// أقل وأعلى سعر في الجدول (بيظهروا في صفحة الشحن والكارت)
const ALL_FEES = SHIPPING_RATES.reduce<number[]>((all, r) => all.concat(r.areas.map((a) => a.fee)), []);
export const SHIPPING_FROM = Math.min(...ALL_FEES);
export const SHIPPING_TO = Math.max(...ALL_FEES);

// سعر المدينة الأساسية لكل محافظة — لبيانات جوجل بس. الحساب الحقيقي بـ feeFor.
export const BASE_FEE_BY_GOV: Record<string, number> = Object.fromEntries(
  SHIPPING_RATES.map((r) => [r.gov, r.areas[0].fee]),
);
