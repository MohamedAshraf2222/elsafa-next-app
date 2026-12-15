1) اقفل npm run dev.
2) فك الضغط في جذر المشروع واستبدل package.json.
3) في app/globals.css استبدل السطر الأول @import "tailwindcss"; بـ:
   @tailwind base;
   @tailwind components;
   @tailwind utilities;
4) افتح next.config.mjs وامسح أي إعداد بيخص @tailwindcss/turbopack (غالباً جوه turbopack: { rules: ... }).
5) في PowerShell:
   Remove-Item -Recurse -Force node_modules, .next
   Remove-Item package-lock.json
   npm install
   npm run dev
6) لو شغال: npm run build ثم commit و push (مع package-lock.json).
