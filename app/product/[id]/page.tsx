import { Suspense } from "react";
import { getProducts } from "../../lib/products";
import ProductClient from "./ProductClient";

export async function generateStaticParams() {
  const products = await getProducts();
  const ids = products.map((p) => ({ id: String(p.id) }));
  return ids.length ? ids : [{ id: "0" }];
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const products = await getProducts();
  const product = products.find((p) => p.id === Number(id)) ?? null;
  const suggested = product ? products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4) : [];
  return <ProductClient product={product} suggested={suggested} />;
}

export default function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="animate-pulse max-w-6xl mx-auto h-96 rounded-2xl bg-gray-200" />}>
      <Content params={params} />
    </Suspense>
  );
}
