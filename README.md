# مصنع الصفا - متجر المفروشات

موقع المصنع (Next.js 16 + App Router + Supabase + Tailwind).

## التشغيل محلياً

```bash
npm install
npm run dev
```

بيحتاج ملف `.env.local` فيه:

| المتغير | إيه فايدته |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | رابط مشروع Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | المفتاح العام (قراءة بس، محمي بـ RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | المفتاح السري (السيرفر بس: كتابة المنتجات والطلبات والمشرفين) |
| `ADMIN_PASSWORD` | باسورد المالك (اختياري بعد ما تعمل حساب في `/admin/users`) |
| `ADMIN_SESSION_SECRET` | **مطلوب** - مفتاح توقيع كوكي الجلسة، 32 حرف على الأقل |
| `TELEGRAM_BOT_TOKEN` | توكن البوت |
| `TELEGRAM_WEBHOOK_SECRET` | نفس الـ secret_token اللي بتبعته لـ setWebhook |
| `TELEGRAM_ALLOWED_CHATS` | رقم القناة المسموحة (مثال `-1005655448730`) |
| `NEXT_PUBLIC_SITE_URL` | رابط الموقع (بيدخل في canonical والـ sitemap) |

## قاعدة البيانات

شغّل ملفات الـ SQL دي مرة واحدة في Supabase > SQL Editor بالترتيب:

1. `supabase-setup.sql` - جدول المنتجات والبكت
2. `supabase-offers.sql` - صفحة العروض
3. `supabase-prices.sql` - تعديل الأسعار بالنسبة والتراجع
4. `supabase-collections.sql` - التخفيضات وأقسام الرئيسية وعروض العروسة
5. `supabase-telegram.sql` - منشورات تليجرام المستنية للموافقة
6. `supabase-login.sql` - حد محاولات الدخول
7. `supabase-orders.sql` - الطلبات وحسابات المشرفين

كلها آمنة لو اتنفّذت أكتر من مرة.

## الأوامر

```bash
npm run dev     # سيرفر التطوير
npm run build   # بناء للإنتاج
npm run start   # تشغيل البناء
npm run lint    # eslint
```

## السكربتات (مرة واحدة، من التيرمنال)

```bash
node --env-file=.env.local scripts/optimize-images.mjs          # معاينة ضغط الصور
node --env-file=.env.local scripts/optimize-images.mjs --apply  # تنفيذ (بياخد نسخة في image-backup/)
node --env-file=.env.local scripts/upload-photos.mjs            # رفع صور من فولدر محلي لـ Supabase
```

## ملاحظات

- صور المنتجات في Supabase Storage (بكت `product-images` العام)، والتعديل من `/admin`.
- تسجيل الطلب بيتم على السيرفر: الأسعار والإجمالي بيتحسبوا من الكتالوج مش من المتصفح.
- لوحة التحكم على `/admin`، ومحمية بكوكي موقع بـ `ADMIN_SESSION_SECRET` + صف مفعّل في `admin_users`.
