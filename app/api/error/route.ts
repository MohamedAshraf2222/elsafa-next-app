// المتصفح بيبعت هنا أي خطأ وقع في الصفحة (error boundary).
// بيرجع 200 دايماً: تنبيه فاشل مينفعش يعمل خطأ تاني.
import { NextRequest, NextResponse } from "next/server";
import { reportError } from "../../lib/error-report";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as { message?: string; path?: string; digest?: string } | null;
    if (body?.message) {
      await reportError(new Error(String(body.message).slice(0, 300)), {
        where: "client",
        path: String(body.path ?? "").slice(0, 160),
        digest: body.digest ? String(body.digest).slice(0, 60) : undefined,
      });
    }
  } catch {
    /* أي حاجة غلط في الطلب: بنتجاهلها */
  }
  return NextResponse.json({ ok: true });
}
