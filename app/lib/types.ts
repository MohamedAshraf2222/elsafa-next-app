export type Product = {
  id: number;
  category: string;
  description: string;
  price: string;
  images: string[];
  created_at?: string | null; // تاريخ الإضافة (المنتجات القديمة ممكن تكون null)
  old_price?: number | null; // السعر قبل التخفيض
  tags?: string[]; // الأقسام اللي بيظهر فيها في الرئيسية: sale / bestseller / clearance / new
  available?: boolean; // false = مش متاح للبيع (بيتشال من الموقع)
  sort_order?: number | null; // ترتيب المنتج جوه قسمه (من صفحة ترتيب المنتجات في الأدمن). null = لسه مالهوش ترتيب
  home_order?: number | null; // ترتيبه في الصفحة الرئيسية (منفصل عن ترتيب القسم)
  model?: string | null; // كود/موديل المنتج — بيتحرر من لوحة التحكم بس، ومش بيظهر في واجهة العميل
};

// عرض العروسة (باقة منتجات بسعر واحد)
export type Bundle = {
  id: number;
  title: string;
  description: string;
  price: string;
  old_price: number | null;
  images: string[];
  items: string[]; // ملاحظات/إضافات نصية اختيارية
  product_items: { id: number; qty: number }[]; // منتجات العرض (من الكتالوج) والكمية
  gift_id?: number | null; // منتج الهدية اللي بيظهر جوه العرض بسعر 0 (اختياري)
  active: boolean;
  offer_ends_at: string | null; // لو موجود: العرض بيعدّ تنازلي وبيتشال لوحده بعد الوقت ده
  created_at: string | null;
};

// نسخة خفيفة من المنتج لقوائم الاختيار في الأدمن
export type SlimProduct = { id: number; category: string; description: string; price: string; image: string };
