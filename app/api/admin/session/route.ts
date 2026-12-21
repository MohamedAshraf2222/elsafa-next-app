import { NextResponse } from "next/server";
import { getSession } from "../../../lib/admin-auth";

// مين مسجّل دخول؟ بيتسأل من البراوزر بعد تحميل الصفحة عشان الصفحات العامة تفضل قابلة للكاش.
// الرد نفسه ممنوع يتكاش لأنه بيختلف من مستخدم للتاني.
export async function GET() {
  const s = await getSession();
  return NextResponse.json(s ? { role: s.role, name: s.name } : null, {
    headers: { "cache-control": "private, no-store, max-age=0" },
  });
}
