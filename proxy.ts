import { NextResponse, type NextRequest } from "next/server";

// حارس للوحة التحكم: من غير كوكي جلسة، مفيش صفحة أدمن بتتفتح أصلاً.
// التحقق الحقيقي من الجلسة (التوقيع + قاعدة البيانات) لسه في كل صفحة عن طريق getSession،
// ده بس طبقة زيادة عشان أي صفحة جديدة تنسى الفحص متبقاش مكشوفة.
// اسم الكوكي مكتوب هنا بالإيد مش مستورد من lib/admin-auth، عشان البروكسي بيتحزّم لوحده
// ومش عايزين نسحب معاه crypto بتاع Node.
const ADMIN_COOKIE = "safa_session";

// عدد المنتجات في الصفحة: مصدره الوحيد app/lib/pagination.ts (نفس اللي الكتالوج بيستخدمه)
import { PAGE_SIZE as PER_PAGE } from "./app/lib/pagination";

// عدد منتجات كل قسم. بنجيب قايمة الأقسام مرة واحدة كل شوية ونحسبها هنا،
// لأن اسم القسم في الداتابيز ممكن يكون فيه مسافة والرابط فيه شرطة (طقم سرير ↔ طقم-سرير).
const slugify = (name: string) => name.trim().replace(/\s+/g, "-");
// المسار ممكن ييجي مشفّر (%D8%B7...)؛ ولو التشفير نفسه غلط بنستخدمه زي ما هو
// (نفس فكرة safeDecode في app/lib/categories.ts)
const safeSlug = (s?: string) => {
  const raw = s ?? "";
  try { return decodeURIComponent(raw); } catch { return raw; }
};
let catCache: { map: Map<string, number>; at: number } | null = null;
const COUNT_TTL = 5 * 60_000;
// نفس سقف قراءة المنتجات في البروكسي (تحت). لو الرد وصل للسقف بنعتبره مقطوع.
const SCAN_LIMIT = 2000;

// صف واحد من قراءة المنتجات في البروكسي: القسم وحالته بس
// (نوع مسمّى، مش typeof على متغير لسه متضيّق لـnull)
type CategoryRow = { category: string | null; available?: boolean | null };

async function categoryCounts(): Promise<Map<string, number> | null> {
  if (catCache && Date.now() - catCache.at < COUNT_TTL) return catCache.map;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  const headers = { apikey: key, Authorization: `Bearer ${key}` };
  try {
    // بنقرا category وavailable مع بعض: الأقسام في الموقع بتتحسب من المنتجات المتاحة بس
    // (lib/products بيشيل غير المتاح)، فالفحص لازم يشوف نفس المجموعة اللي الصفحة بتشوفها.
    let rows: CategoryRow[] | null = null;
    const res = await fetch(`${url}/rest/v1/products?select=category,available&limit=${SCAN_LIMIT}`, { headers });
    if (res.ok) rows = (await res.json()) as CategoryRow[];
    else {
      // عمود available مش موجود (قاعدة بيانات قديمة): بنكمل من غيره بدل ما نلغي الفحص
      const fb = await fetch(`${url}/rest/v1/products?select=category&limit=${SCAN_LIMIT}`, { headers });
      if (!fb.ok) return null;
      rows = (await fb.json()) as CategoryRow[];
    }
    // الرد وصل للسقف: ممكن يكون ناقص، ومينفعش نبني 404 على قايمة ناقصة (قسم حقيقي يغيب)
    if (!rows || rows.length >= SCAN_LIMIT) return null;
    const map = new Map<string, number>();
    for (const r of rows) {
      if (r.available === false) continue;
      // نفس قاعدة mapRow: القسم الفاضي بيتعرض «غير مصنف»
      const name = (r.category ?? "").trim() || "غير مصنف";
      const slug = slugify(name);
      map.set(slug, (map.get(slug) ?? 0) + 1);
    }
    catCache = { map, at: Date.now() };
    return map;
  } catch {
    return null;
  }
}

// عدد المنتجات الكلي (للترقيم في /products). طلب HEAD واحد وبنقرا الإجمالي من Content-Range،
// وبيتكاش ٥ دقايق زي عدد كل قسم.
let prodCache: { n: number; at: number } | null = null;
async function productCount(): Promise<number | null> {
  if (prodCache && Date.now() - prodCache.at < COUNT_TTL) return prodCache.n;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  try {
    const res = await fetch(`${url}/rest/v1/products?select=id`, {
      method: "HEAD",
      headers: { apikey: key, Authorization: `Bearer ${key}`, Prefer: "count=exact" },
    });
    if (!res.ok) return null;
    const n = Number((res.headers.get("content-range") ?? "").split("/")[1]);
    if (!Number.isFinite(n)) return null;
    prodCache = { n, at: Date.now() };
    return n;
  } catch {
    return null;
  }
}

// كودات المنتجات الموجودة فعلاً (بما فيها غير المتاح، لأن صفحته بتقول «غير متاح» مش 404).
// نفس كاش الـ٥ دقايق، عشان أي كود مش موجود يرجّع 404 حقيقي قبل ما الصفحة تتبني.
let idCache: { set: Set<string>; at: number } | null = null;

async function productIds(): Promise<Set<string> | null> {
  if (idCache && Date.now() - idCache.at < COUNT_TTL) return idCache.set;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  try {
    const res = await fetch(`${url}/rest/v1/products?select=id&limit=2000`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as { id: number | string }[];
    const set = new Set(rows.map((r) => String(r.id)));
    idCache = { set, at: Date.now() };
    return set;
  } catch {
    return null;
  }
}

// 404 حقيقي من البروكسي: الستاتس بيتحدد قبل ما الصفحة تتبني، فالترقيم اللي بره المدى
// مابيرجعش 200 بصفحة فاضية زي ما كان بيحصل.
const notFoundPage = (base: string) => new NextResponse(
  `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">` +
  `<meta name="robots" content="noindex, follow"><title>الصفحة غير موجودة | مصنع الصفا للمفروشات</title>` +
  `<style>body{margin:0;font-family:system-ui,"Segoe UI",Tahoma,sans-serif;background:#f7f5f1;color:#1f2937;display:flex;min-height:100vh;align-items:center;justify-content:center}` +
  `.box{background:#fff;border:1px solid #e5e0d8;border-radius:16px;padding:40px 28px;max-width:520px;text-align:center;box-shadow:0 1px 2px rgba(0,0,0,.04)}` +
  `h1{font-size:22px;margin:0 0 10px}p{color:#4b5563;line-height:1.9;margin:0 0 22px}` +
  `a{display:inline-block;background:#14352e;color:#fff;text-decoration:none;padding:11px 22px;border-radius:999px;font-weight:700}</style></head>` +
  `<body><div class="box"><h1>الصفحة غير موجودة</h1><p>الصفحة اللي بتدور عليها مش موجودة أو رقم الصفحة أكبر من عدد صفحات القسم.</p>` +
  `<a href="${base}">رجوع للقسم</a></div></body></html>`,
  { status: 404, headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex, follow" } }
);

export async function proxy(req: NextRequest) {
  // لينك قديم فيه pieces وsize مع بعض: المقاس هو اللي بيفضل وعدد القطع بيتشال،
  // وبنعمل 301 للينك النضيف عشان الشريط والـcanonical يبقوا مطابقين والزائر مايشوفش حالة مزدوجة.
  if (req.method === "GET" && req.nextUrl.pathname.startsWith("/category/")) {
    const pieces = req.nextUrl.searchParams.get("pieces");
    const size = req.nextUrl.searchParams.get("size");
    if (pieces && size) {
      const clean = req.nextUrl.clone();
      clean.searchParams.delete("pieces");
      return NextResponse.redirect(clean, 301);
    }

    // قسم مش موجود = 404 حقيقي من أول طلب.
    // الصفحة بتعمل notFound() جوه Suspense، ومع cacheComponents الهيكل بيتبعت الأول بـ200
    // (x-nextjs-postponed) والستاتس مبيتغيرش بعد كده، والطلب التاني بيطلع 404 من الكاش —
    // يعني أول زيارة من جوجل بتشوف 200 بصفحة من غير H1 ولا canonical، وده الـsoft 404.
    // الفحص هنا بيحصل قبل ما الصفحة تتبني، فالحالة بتتحدد من أول طلب.
    const catSlug = safeSlug(req.nextUrl.pathname.split("/")[2]);
    if (!catSlug) return notFoundPage("/categories");
    const known = await categoryCounts();
    if (known && !known.has(catSlug)) return notFoundPage("/categories");

    // ترقيم غلط: مش رقم صحيح، أو أقل من ١، أو أكبر من عدد الصفحات الحقيقي → 404 حقيقي
    const rawPage = req.nextUrl.searchParams.get("page");
    if (rawPage !== null && rawPage.trim() !== "") {
      const n = Number(rawPage);
      const base = "/category/" + req.nextUrl.pathname.split("/")[2];
      if (!Number.isInteger(n) || n < 1) return notFoundPage(base);
      const filtered = ["q", "min", "max", "pieces", "size", "sort"].some((k) => (req.nextUrl.searchParams.get(k) ?? "") !== "");
      if (!filtered) {
        const counts = await categoryCounts();
        const slug = decodeURIComponent(req.nextUrl.pathname.split("/")[2] ?? "");
        const count = counts?.get(slug);
        if (typeof count === "number" && n > Math.max(1, Math.ceil(count / PER_PAGE))) return notFoundPage(base);
      }
    }
  }

  // نفس الحارس لصفحة الكتالوج: /products?page=N بره المدى = 404 حقيقي،
  // والروابط المفلترة أو المرتّبة بتفضل تفتح (وnoindex) لأن عدد نتائجها بيتحسب في الكلاينت.
  if (req.method === "GET" && req.nextUrl.pathname === "/products") {
    const rawPage = req.nextUrl.searchParams.get("page");
    if (rawPage !== null && rawPage.trim() !== "") {
      const n = Number(rawPage);
      if (!Number.isInteger(n) || n < 1) return notFoundPage("/products");
      const filtered = ["q", "cat", "collection", "min", "max", "sort", "pieces", "size"].some(
        (k) => (req.nextUrl.searchParams.get(k) ?? "") !== ""
      );
      if (!filtered) {
        const total = await productCount();
        if (typeof total === "number" && n > Math.max(1, Math.ceil(total / PER_PAGE))) return notFoundPage("/products");
      }
    }
  }

  // /product/<كود>: الكود مش رقم أو مش موجود في الكتالوج = 404 حقيقي.
  // من غير الحارس ده الصفحة بترجع 200 بـnoindex لأن notFound() بيحصل بعد ما الهيكل اتبعت.
  if (req.method === "GET" && req.nextUrl.pathname.startsWith("/product/")) {
    const id = decodeURIComponent(req.nextUrl.pathname.slice("/product/".length));
    if (!/^\d+$/.test(id)) return notFoundPage("/products");
    const ids = await productIds();
    if (ids && !ids.has(id)) return notFoundPage("/products");
  }

  // الحارس ده للأدمن بس — أي راوت تاني بيعدي زي ما هو
  const { pathname } = req.nextUrl;
  if (!pathname.startsWith("/admin")) return NextResponse.next();

  // طلبات السيرفر أكشن (تسجيل الدخول والخروج) لازم تعدي، هي POST
  if (req.method !== "GET") return NextResponse.next();

  if (pathname === "/admin") return NextResponse.next(); // صفحة الدخول نفسها
  if (req.cookies.get(ADMIN_COOKIE)?.value) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = "/admin";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  // /products داخل الماتشر عشان الترقيم اللي بره المدى يرجع 404 منه؛
  // أي ريكوست تاني على المسار ده بيعدي بـ NextResponse.next() من غير أي شغل زيادة.
  matcher: ["/admin/:path*", "/category/:path*", "/product/:path*", "/products"],
};
