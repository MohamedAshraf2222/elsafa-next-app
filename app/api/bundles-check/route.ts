// أداة تشخيص لأدمن بس: بتقول ليه صفحة عروض العروسة فاضية. بتقرا بس، ومبتغيّرش أي بيانات.
import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { isAdmin } from "../../lib/admin-auth";
import { adminClient, serviceConfigured, supabaseConfigured } from "../../lib/supabase-server";
import { getBundles } from "../../lib/bundles";

// export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return new NextResponse("سجّل دخول الأدمن من /admin الأول وبعدين افتح الرابط ده تاني", { status: 401 });

  const cachedCount = (await getBundles()).length; // اللي الموقع شايفه دلوقتي (من الكاش)
  const env = { supabaseConfigured, serviceConfigured };
  let rows: { id: number; title: string; active: boolean; items: number }[] = [];
  let dbError: string | null = null;
  if (serviceConfigured) {
    const { data, error } = await adminClient().from("bundles").select("id, title, active, product_items");
    if (error) dbError = error.message;
    else rows = (data ?? []).map((r: { id: number; title: string; active: boolean; product_items: unknown }) => ({ id: r.id, title: r.title, active: r.active, items: Array.isArray(r.product_items) ? r.product_items.length : 0 }));
  }
  const active = rows.filter((r) => r.active).length;

  let verdict: string;
  if (!serviceConfigured) verdict = "مفتاح SUPABASE_SERVICE_ROLE_KEY مش موجود في متغيرات البيئة، فالموقع بيقرا بالمفتاح العام والعروض بتتمنع. ضيفه وأعد تشغيل السيرفر.";
  else if (dbError) verdict = `Supabase رجّع خطأ: ${dbError}. غالباً جدول bundles ناقص أو بيشاور على مشروع Supabase تاني (شغّل supabase-collections.sql).`;
  else if (rows.length === 0) verdict = "جدول bundles فاضي: مفيش أي عرض متسجل. اعمل العرض من /admin/bride.";
  else if (active === 0) verdict = "العروض موجودة لكنها كلها مخفية (active = false). افتح العرض في /admin/bride وفعّل خيار الظهور واحفظ.";
  else if (cachedCount === 0) verdict = "فيه عرض ظاهر في قاعدة البيانات، لكن الموقع شايف صفر لأنه محتفظ بنتيجة قديمة فاضية (الكاش). الأداة دلوقتي مسحت الكاش: حدّث /bride بعد ثواني.";
  else verdict = "كل حاجة سليمة: العروض ظاهرة والكاش صح. جرّب Ctrl+F5 في المتصفح.";

  revalidateTag("bundles", "max"); // بيمسح كاش العروض عشان الموقع يقرا من جديد
  return NextResponse.json({ verdict, env, bundlesInDatabase: rows, activeInDatabase: active, siteSawBeforeRefresh: cachedCount });
}
