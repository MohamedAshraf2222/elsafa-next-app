// حد لمحاولات الدخول: 5 محاولات لكل IP كل ربع ساعة.
// بيتسجل في Supabase (شغّل supabase-login.sql)، ولو الجدول مش موجود بيشتغل من الذاكرة (أضعف على Vercel).
import { headers } from "next/headers";
import { adminClient, serviceConfigured } from "./supabase-server";

const MAX = 5;
const WINDOW_MS = 15 * 60 * 1000;
const TABLE = "admin_login_attempts";
const memory = new Map<string, number[]>();

export async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}

// بنسجّل المحاولة الأول وبعدين نعدّ، عشان المحاولات المتوازية متعدّيش
export async function allowAttempt(ip: string) {
  const now = Date.now();
  const recent = [...(memory.get(ip) ?? []).filter((t) => now - t < WINDOW_MS), now];
  memory.set(ip, recent);
  if (recent.length > MAX) return false;
  if (!serviceConfigured) return true;

  const sb = adminClient();
  const { error } = await sb.from(TABLE).insert({ ip });
  if (error) return true;
  const { count } = await sb.from(TABLE).select("*", { count: "exact", head: true }).eq("ip", ip).gte("at", new Date(now - WINDOW_MS).toISOString());
  return (count ?? 0) <= MAX;
}

export async function clearAttempts(ip: string) {
  memory.delete(ip);
  if (serviceConfigured) await adminClient().from(TABLE).delete().eq("ip", ip);
}
