/** @type {import('next').NextConfig} */

// هوست Supabase اللي next/image مسموح له يصغّر منه الصور.
// بناخده من المتغير، وبنضيف المشروع الحالي كاحتياط لو المتغير مش متاح وقت قراءة الإعدادات.
const SUPABASE_HOSTS = Array.from(
  new Set(
    [
      (() => {
        try { return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname; } catch { return ""; }
      })(),
      "cbupsiwbtahvqsjmvcfu.supabase.co",
    ].filter(Boolean)
  )
);

// هيدرز أمان على كل الردود. مفيش script-src هنا عن قصد:
// مع cacheComponents والتحميل الثابت، أي CSP للسيناريو بيحتاج nonce وده بيحوّل الصفحات لديناميكية.
// اللي تحت بيقفل النقر فوق الصفحة (clickjacking) واختطاف الفورمز من غير ما يأثر على التحميل.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'" },
];

const nextConfig = {
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: { agentFeedback: true },
  images: {
    // محسّن الصور بتاع Next شغّال تاني. كان متقفل بـ unoptimized: true، وده اللي كان بيخلي
    // كل صورة تتنزّل بالحجم الأصلي 750×1000 مهما كان حجمها على الشاشة.
    // التصغير والتحويل (AVIF الأول وبعده WebP) بيحصلوا مرة واحدة لكل (رابط + عرض + جودة)،
    // والنتيجة بتتكاش على السيرفر ٣١ يوم، فمفيش شغل متكرر على المعالج.
    qualities: [75, 90, 95],
    remotePatterns: SUPABASE_HOSTS.map((hostname) => ({ protocol: "https", hostname, pathname: "/storage/v1/**" })),
    // WebP بس: أودي طلبها بعد ما حس إن AVIF باهت. شيلنا avif من القايمة عشان المتصفح مايطلبهاش.
    formats: ["image/webp"],
    minimumCacheTTL: 2678400, // 31 يوم
  },
  // www → الدومين الأساسي، 301 دائم، من طبقة الـrouting بتاعة Next نفسها.
  // مكانه هنا مش في proxy.ts عن قصد: البروكسي بيمشي على كل طلب وبيتضاف على TTFB،
  // والتحويل ده بيحصل قبل ما أي صفحة تشتغل، ومن غير أي كود زيادة على الريكوستات.
  // الـpath والـquery بيتنقلوا زي ما هما: الوجهة فيها :path*، والكويري بيتحافظ عليها لوحده.
  // 301 بالكود الصريح مش permanent:true — لأن Next بيحوّل permanent لـ308، والمطلوب 301.
  async redirects() {
    return [
      // /search كان بيرجّع 404؛ البحث الحقيقي /products?q= — التحويل بيمرّر ?q= لوحده.
      {
        source: "/search",
        destination: "/products",
        statusCode: 301,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.elsafafactory.com" }],
        destination: "https://elsafafactory.com/:path*",
        statusCode: 301,
      },
    ];
  },
  async headers() {
    // هيدرز الأمان على كل حاجة، من غير أي لمسة للكاش.
    // (قبل كده كان فيه قاعدة /:path* بتحط no-store على كل الردود، ودي كانت بتغطي
    //  كمان /_next/static و/img، فالمتصفح والـCDN كانوا بيعيدوا تحميل كل حاجة كل مرة.)
    return [
      { source: "/:path*", headers: securityHeaders },

      // صور المنتجات اللي بتتحمل من دومين الموقع: كاش سنة كاملة immutable.
      // اسم الصورة فيه التاريخ ومبيتغيرش، فتغيير الصورة = اسم جديد.
      {
        source: "/img/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable, stale-while-revalidate=86400" }],
      },

      // ملفات البيلد (_next/static) أصول ثابتة أسماؤها فيها هاش: Next بيديها immutable أصلاً،
      // والقاعدة دي بتضمن إن محدش بيحطها في no-store تاني.
      {
        source: "/_next/static/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },

      // كل الباقي زي ما كان: صفحات وAPI بـno-store (السلة والدفع والأدمن كلهم داخلين هنا).
      {
        source: "/((?!_next/static|_next/image|img/|photos/|favicon).*)",
        headers: [{ key: "Cache-Control", value: "private, no-cache, no-store, max-age=0, must-revalidate" }],
      },

      // كاش ٦٠ ثانية (الحد الأقصى) لصفحات المنتج والقسم بس.
      // max-age=0: المتصفح مايخزّنش نسخة، فمفيش زائر بيشوف صفحة قديمة من جهازه.
      // s-maxage=60: أي كاش مشترك (CDN/بروكسي قدام السيرفر) يخزّن ٦٠ ثانية بالكتير.
      { source: "/product/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=0, s-maxage=60" }] },
      { source: "/category/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=0, s-maxage=60" }] },
    ];
  },
};
export default nextConfig;
