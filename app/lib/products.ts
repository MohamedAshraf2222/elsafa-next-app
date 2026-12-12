import { cacheLife, cacheTag } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import localProducts from "../../public/data/all-products.json"; // احتياطي لحد ما تضبط Supabase، وتقدر تمسحه بعدها
import { publicClient, supabaseConfigured } from "./supabase-server";
import type { Product } from "./types";

type Row = { id: number; category: string; description: string; price: number | string; images: string[] | null; created_at: string | null; old_price?: number | null; tags?: string[] | null };

export function mapRow(r: Row): Product {
  return {
    id: r.id,
    category: (r.category || "غير مصنف").trim(),
    description: r.description,
    price: String(r.price),
    images: r.images ?? [],
    created_at: r.created_at,
    old_price: r.old_price ?? null,
    tags: r.tags ?? [],
  };
}

// Supabase بيرجّع 1000 صف بس في الطلب الواحد، فبنجيب على دفعات
export async function fetchAllRows(client: SupabaseClient): Promise<Product[]> {
  const rows: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await client
      .from("products")
      .select("*")
      .order("created_at", { ascending: false, nullsFirst: false }) // الأحدث الأول، والقديم بترتيبه الأصلي
      .order("id", { ascending: true })
      .range(from, from + 999);
    if (error) throw new Error(error.message);
    rows.push(...(data as Row[]));
    if (!data || data.length < 1000) break;
  }
  return rows.map(mapRow);
}

// مخزّنة (cache) وبتتحدث فوراً لما الأدمن يضيف أو يعدّل أو يحذف (tag: products)
export async function getProducts(): Promise<Product[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");
  if (!supabaseConfigured) return (localProducts as unknown as Product[]).map((p) => ({ ...p, created_at: null }));
  return fetchAllRows(publicClient());
}
