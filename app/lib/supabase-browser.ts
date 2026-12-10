"use client";
import { createClient } from "@supabase/supabase-js";

// بيستخدم المفتاح العام بس، لرفع الصور بتصريح مؤقت من السيرفر
export const browserClient = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
