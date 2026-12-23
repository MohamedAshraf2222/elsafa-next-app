import { cacheLife, cacheTag } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { adminClient, publicClient, serviceConfigured, supabaseConfigured } from "./supabase-server";
import type { Bundle } from "./types";

type Row = {
  id: number; title: string; description: string | null; price: number | string; old_price: number | null;
  images: string[] | null; items: string[] | null; active: boolean; offer_ends_at?: string | null; created_at: string | null;
  product_items?: { id: number | string; qty: number | string; gift?: boolean }[] | null;
};

// الهدية بتتخزن جوّا نفس العمود: عنصر واحد في product_items معاه gift:true،
// فمفيش أي تغيير في شكل الجدول، والقراءة القديمة بتتجاهلها.
export function mapBundle(r: Row): Bundle {
  const raw = Array.isArray(r.product_items) ? r.product_items : [];
  const paid = raw.filter((x) => !x.gift);
  const giftRow = raw.find((x) => x.gift);
  return {
    id: r.id, title: r.title, description: r.description ?? "", price: String(r.price), old_price: r.old_price ?? null,
    images: r.images ?? [], items: r.items ?? [], active: r.active, offer_ends_at: r.offer_ends_at ?? null, created_at: r.created_at,
    product_items: paid.map((x) => ({ id: Number(x.id), qty: Math.max(1, Number(x.qty) || 1) })),
    gift_id: giftRow ? Number(giftRow.id) : null,
  };
}

// للأدمن: كل العروض (حتى المخفية)
export async function fetchAllBundles(client: SupabaseClient): Promise<Bundle[]> {
  const { data, error } = await client.from("bundles").select("*").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as Row[]).map(mapBundle);
}

// للزوار: العروض الشغالة بس. لو الجدول لسه مش موجود بترجّع قائمة فاضية وبيفضل الموقع شغال
export async function getBundles(): Promise<Bundle[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("bundles");
  if (!supabaseConfigured && !serviceConfigured) return [];
  try {
    // القراءة بمفتاح السيرفر (آمن: بنرجّع العروض الشغالة بس) عشان ماتعتمدش على صلاحيات الزوار
    const client = serviceConfigured ? adminClient() : publicClient();
    const { data, error } = await client.from("bundles").select("*").eq("active", true).order("created_at", { ascending: false });
    if (error) return [];
    return (data as Row[]).map(mapBundle);
  } catch {
    return [];
  }
}
