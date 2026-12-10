import { Suspense } from "react";
import { getProducts } from "./lib/products";
import HomeClient from "./components/HomeClient";

async function Catalog() {
  const products = await getProducts();
  return <HomeClient products={products} />;
}

function Skeleton() {
  return (
    <div className="animate-pulse">
      <div className="rounded-3xl bg-gray-200 h-72 mb-6" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => <div key={i} className="rounded-2xl bg-gray-200 h-44" />)}
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Catalog />
    </Suspense>
  );
}
