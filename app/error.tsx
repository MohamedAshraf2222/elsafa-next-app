"use client";

// بتظهر لو حصل خطأ في تحميل أي صفحة (مثلاً قاعدة البيانات مش بترد)
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="max-w-md mx-auto text-center py-20">
      <div className="bg-white border border-[color:var(--line)] rounded-2xl p-8">
        <h1 className="text-xl font-extrabold text-gray-900 mb-2">حصل خطأ في تحميل الصفحة</h1>
        <p className="text-gray-500 mb-6">تأكد من الاتصال بالإنترنت وحاول تاني.</p>
        <button onClick={reset} className="btn-primary px-6 py-3">إعادة المحاولة</button>
      </div>
    </div>
  );
}
