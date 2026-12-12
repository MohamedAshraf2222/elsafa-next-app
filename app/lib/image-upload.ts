"use client";
import { browserClient } from "./supabase-browser";
import { createUploadUrls } from "../admin/actions";

const BUCKET = "product-images";

// تصغير الصورة قبل الرفع (أقصى 1200px)
export async function compressImage(file: File, max = 1200, quality = 0.82): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("compress"))), "image/jpeg", quality));
}

// بيرفع الصور ويرجّع الروابط
export async function uploadImages(files: File[]): Promise<string[]> {
  if (!files.length) return [];
  const blobs = await Promise.all(files.map((f) => compressImage(f)));
  const targets = await createUploadUrls(blobs.length);
  const sb = browserClient();
  const urls: string[] = [];
  for (let i = 0; i < blobs.length; i++) {
    const { error } = await sb.storage.from(BUCKET).uploadToSignedUrl(targets[i].path, targets[i].token, blobs[i], { contentType: "image/jpeg", cacheControl: "31536000" });
    if (error) throw new Error(error.message);
    urls.push(targets[i].publicUrl);
  }
  return urls;
}
