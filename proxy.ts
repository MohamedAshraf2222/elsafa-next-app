import { NextResponse, type NextRequest } from "next/server";

// حارس للوحة التحكم: من غير كوكي جلسة، مفيش صفحة أدمن بتتفتح أصلاً.
// التحقق الحقيقي من الجلسة (التوقيع + قاعدة البيانات) لسه في كل صفحة عن طريق getSession،
// ده بس طبقة زيادة عشان أي صفحة جديدة تنسى الفحص متبقاش مكشوفة.
// اسم الكوكي مكتوب هنا بالإيد مش مستورد من lib/admin-auth، عشان البروكسي بيتحزّم لوحده
// ومش عايزين نسحب معاه crypto بتاع Node.
const ADMIN_COOKIE = "safa_session";

export function proxy(req: NextRequest) {
  // طلبات السيرفر أكشن (تسجيل الدخول والخروج) لازم تعدي، هي POST
  if (req.method !== "GET") return NextResponse.next();

  const { pathname } = req.nextUrl;
  if (pathname === "/admin") return NextResponse.next(); // صفحة الدخول نفسها
  if (req.cookies.get(ADMIN_COOKIE)?.value) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = "/admin";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/admin/:path*"],
};
