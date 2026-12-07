import { Suspense } from "react";
import productsData from "../../../public/data/all-products.json";
import ProductClient from "./ProductClient";

// بيجهّز صفحات المنتجات وقت الـ build، وده المطلوب مع Cache Components
export function generateStaticParams() {
  return (productsData as unknown as { id: number }[]).map((p) => ({ id: String(p.id) }));
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductClient id={Number(id)} />;
}

export default function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={null}>
      <Content params={params} />
    </Suspense>
  );
}