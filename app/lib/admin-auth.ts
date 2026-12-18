import { cookies } from "next/headers";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { adminClient, serviceConfigured } from "./supabase-server";
import { connection } from "next/server"; 

export const ADMIN_COOKIE = "safa_session";
export type Role = "owner" | "editor";
export type Perm = "owner" | "products" | "offers"; // owner = كل حاجة، products = تعديل المنتجات، offers = تعديل العروض
export type Session = { uid: string; role: Role; name: string; exp: number };

// مفتاح توقيع الكوكي: لازم ADMIN_SESSION_SECRET في متغيرات البيئة (32 حرف على الأقل).
// مبنستخدمش الباسورد أو مفتاح Supabase كمفتاح توقيع، ومبنوقعش بأي حاجة تانية:
// لو المتغير مش موجود، كل الجلسات بترجع null (يعني محدش يدخل) بدل ما نوقع بمفتاح أي حد يقدر يعرفه.
const secret = (): string | null => {
  const s = process.env.ADMIN_SESSION_SECRET ?? "";
  return s.length >= 32 ? s : null;
};
export const sessionConfigured = () => secret() !== null;

const sign = (p: string) => createHmac("sha256", secret() ?? "").update(p).digest("base64url");
const safeEq = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export function makeSessionValue(s: Omit<Session, "exp">, days = 7) {
  if (!sessionConfigured()) throw new Error("ADMIN_SESSION_SECRET مش متظبط");
  const payload = Buffer.from(JSON.stringify({ ...s, exp: Date.now() + days * 864e5 })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export async function getSession(): Promise<Session | null> {
  await connection();
  if (!sessionConfigured()) return null;
  const raw = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig || !safeEq(sig, sign(payload))) return null;
  let s: Session;
  try { s = JSON.parse(Buffer.from(payload, "base64url").toString()); } catch { return null; }
  if (!s.exp || s.exp < Date.now()) return null;
  if (!serviceConfigured) return null;
  // المشرف بيتتحقق منه من قاعدة البيانات كل مرة: لو اتوقّف أو اتغيّرت صلاحيته بيسري فوراً.
  // مفيش أي حساب بيعدّي من غير صف في admin_users.
  const { data } = await adminClient().from("admin_users").select("role, active, name").eq("id", s.uid).maybeSingle();
  if (!data || !data.active) return null;
  return { ...s, role: data.role as Role, name: data.name as string };
}

// صلاحيات كل دور في مكان واحد: المالك كل حاجة، والمحرر المنتجات والعروض
const ROLE_PERMS: Record<Role, Perm[]> = { owner: ["owner", "products", "offers"], editor: ["products", "offers"] };
export const can = (s: Session | null, perm: Perm) => !!s && (ROLE_PERMS[s.role] ?? []).includes(perm);
export async function requirePerm(perm: Perm) {
  const s = await getSession();
  return can(s, perm) ? s : null;
}

/* ---- كلمات السر (تشفير scrypt) ---- */
export function hashPassword(pw: string) {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${scryptSync(pw, salt, 64).toString("hex")}`;
}
export function verifyPassword(pw: string, stored: string) {
  const [alg, salt, hash] = (stored ?? "").split("$");
  if (alg !== "scrypt" || !salt || !hash) return false;
  return safeEq(scryptSync(pw, salt, 64).toString("hex"), hash);
}

// توحيد البريد/الرقم: إيميل بحروف صغيرة، ورقم تليفون أرقام لاتينية بس بصيغة 01xxxxxxxxx
export function normId(s: string) {
  const t = (s ?? "").trim();
  if (t.includes("@")) return t.toLowerCase();
  let d = t.replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).replace(/\D/g, "");
  if (d.startsWith("20") && d.length === 12) d = "0" + d.slice(2);
  return d;
}

/* ---- باسورد المالك اللي في متغيرات البيئة ---- */
export function checkPassword(input: string) {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return false;
  const a = createHmac("sha256", "k").update(input).digest();
  const b = createHmac("sha256", "k").update(pw).digest();
  return timingSafeEqual(a, b);
}
export async function isAdmin() {
  return (await getSession()) !== null;
}
