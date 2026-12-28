// سكلتون لصفحة المنتج: بيظهر في التحميل البارد (رابط مشترك أو أول زيارة) بدل شاشة فاضية
export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse">
      <div className="mb-4 h-4 w-40 rounded bg-gray-200" />
      <div className="shop-card mb-10 flex flex-col gap-2.5 p-2.5 md:flex-row md:gap-8 md:p-6">
        <div className="flex w-full flex-col gap-2.5 md:w-1/2">
          <div className="h-[37vh] min-h-[205px] w-full rounded-2xl bg-gray-200 md:aspect-square md:h-auto" />
          <div className="hidden gap-2 md:flex">
            {[0, 1, 2, 3].map((i) => <div key={i} className="h-16 w-16 rounded-xl bg-gray-200" />)}
          </div>
        </div>
        <div className="flex w-full flex-col gap-3 md:w-1/2">
          <div className="h-7 w-3/4 rounded bg-gray-200" />
          <div className="h-4 w-32 rounded bg-gray-200" />
          <div className="mt-2 h-10 w-40 rounded bg-gray-200" />
          <div className="h-12 w-full rounded-xl bg-gray-200" />
          <div className="h-12 w-full rounded-xl bg-gray-200" />
          <div className="mt-3 h-24 w-full rounded-xl bg-gray-200" />
        </div>
      </div>
    </div>
  );
}
