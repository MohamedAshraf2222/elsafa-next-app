import { createClient } from "@supabase/supabase-js";

export const BUCKET = "product-images";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const supabaseConfigured = Boolean(url && anon);
export const serviceConfigured = Boolean(url && service);
export const adminConfigured = Boolean(url && service && process.env.ADMIN_PASSWORD);

// للقراءة العامة (محمي بـ RLS: قراءة فقط)
export const publicClient = () => createClient(url!, anon!, { auth: { persistSession: false } });
// للكتابة (السيرفر فقط، المفتاح ده سري ومينفعش يوصل للمتصفح)
export const adminClient = () => createClient(url!, service!, { auth: { persistSession: false } });
