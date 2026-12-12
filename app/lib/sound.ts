"use client";

const SRC = "/sounds/success.mp3";
let audio: HTMLAudioElement | null = null;

const get = () => {
  if (typeof window === "undefined") return null;
  if (!audio) {
    audio = new Audio(SRC);
    audio.preload = "auto";
    audio.volume = 0.7; // غيّر الرقم (من 0 لـ 1) لو الصوت عالي أو واطي
  }
  return audio;
};

// تحميل الملف مسبقاً عشان يشتغل فوراً أول ضغطة
export const preloadSound = () => { get()?.load(); };

export const playSuccess = () => {
  const a = get();
  if (!a) return;
  a.currentTime = 0; // لو ضغطت كذا مرة ورا بعض يبدأ من الأول
  a.play().catch(() => {}); // المتصفح ممكن يمنع الصوت لو مفيش ضغطة من المستخدم، فنتجاهل الخطأ
};
