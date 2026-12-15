import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";

export const ADMIN_COOKIE = "safa_admin";
export const SESSION_SECONDS = 60 * 60 * 24 * 7;

// ADMIN_SESSION_SECRET اختياري بس مستحسن: لو غيرته كل الأجهزة اللي داخلة بتخرج
const sign = (exp: string) =>
  createHmac("sha256", `${process.env.ADMIN_SESSION_SECRET ?? ""}:${process.env.ADMIN_PASSWORD ?? ""}`).update(`safa-admin-v2:${exp}`).digest("hex");

// الجلسة = وقت الانتهاء + توقيع، فالكوكي المسروقة بتموت لوحدها
export function adminToken() {
  const exp = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  return `${exp}.${sign(exp)}`;
}

export function checkPassword(input: string) {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw || typeof input !== "string") return false;
  const a = createHmac("sha256", "k").update(input).digest();
  const b = createHmac("sha256", "k").update(pw).digest();
  return timingSafeEqual(a, b);
}

export async function isAdmin() {
  if (!process.env.ADMIN_PASSWORD) return false;
  const v = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!v) return false;
  const [exp, sig] = v.split(".");
  if (!exp || !sig || !(Number(exp) > Date.now() / 1000)) return false;
  const a = Buffer.from(sig), b = Buffer.from(sign(exp));
  return a.length === b.length && timingSafeEqual(a, b);
}
