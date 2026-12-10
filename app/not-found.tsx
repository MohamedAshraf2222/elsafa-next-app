import Link from "next/link";

export default function NotFound() {
  return (
    <div className="rise text-center py-24">
      <p className="text-7xl font-extrabold mb-4" style={{ color: "var(--brass)" }}>404</p>
      <h1 className="text-2xl font-bold text-gray-800 mb-2">الصفحة دي مش موجودة</h1>
      <p className="text-gray-500 mb-8">ممكن الرابط اتغير أو اتكتب غلط.</p>
      <Link href="/" className="btn-primary px-6 py-3 inline-block">الرجوع للكتالوج</Link>
    </div>
  );
}
