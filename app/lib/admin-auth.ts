import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";

export const ADMIN_COOKIE = "safa_admin";

export function adminToken() {
  return createHmac("sha256", process.env.ADMIN_PASSWORD ?? "").update("safa-admin-session-v1").digest("hex");
}

export function checkPassword(input: string) {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return false;
  const a = createHmac("sha256", "k").update(input).digest();
  const b = createHmac("sha256", "k").update(pw).digest();
  return timingSafeEqual(a, b);
}

export async function isAdmin() {
  if (!process.env.ADMIN_PASSWORD) return false;
  const v = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!v) return false;
  const exp = adminToken();
  return v.length === exp.length && timingSafeEqual(Buffer.from(v), Buffer.from(exp));
}
