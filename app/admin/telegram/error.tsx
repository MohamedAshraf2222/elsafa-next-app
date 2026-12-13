"use client";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="card p-6 max-w-xl mx-auto text-center mt-10">
      <h2 className="text-red-600 font-bold text-lg mb-2">حدث خطأ غير متوقع في الصفحة!</h2>
      <p className="text-gray-600 mb-4">{error.message}</p>
      <button 
        onClick={() => reset()} 
        className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
      >
        حاول مرة أخرى
      </button>
    </div>
  );
}