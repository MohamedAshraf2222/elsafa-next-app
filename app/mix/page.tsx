// import { Suspense } from "react";
// import { getProducts } from "../lib/products";
// import { parsePrice } from "../lib/utils";
// import MixClient, { type MixProduct } from "./MixClient";

// // صفحة تجريبية: "اختار طقمك". للحذف: امسح مجلد app/mix بالكامل ومفيش أي حاجة تانية بتتأثر.
// export const metadata = { title: "اختار طقمك | مصنع الصفا", robots: { index: false, follow: false } };

// async function Builder() {
//   const products = await getProducts();
//   const slim: MixProduct[] = products.map((p) => ({
//     id: p.id,
//     category: p.category,
//     name: p.description.split("|")[0].trim(),
//     price: parsePrice(p.price) || 0,
//     image: p.images[0] ?? "",
//   }));
//   return <MixClient products={slim} />;
// }

// export default function MixPage() {
//   return (
//     <Suspense fallback={<div className="animate-pulse h-96 rounded-2xl bg-gray-200 max-w-6xl mx-auto" />}>
//       <Builder />
//     </Suspense>
//   );
// }