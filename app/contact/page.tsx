"use client";
import { useState } from "react";
import { Phone, MessageCircle, MapPin, Truck, Clock } from "lucide-react";
import Link from "next/link";
import { SITE, telLink, waLink, mapsLink } from "../lib/utils";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  // الرسالة بتتفتح في واتساب جاهزة للإرسال (مفيش سيرفر محتاجينه)
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    window.open(waLink(`مرحباً، أنا ${name}\n${message}`), "_blank");
  };

  const cards = [
    { icon: Phone, title: "اتصل بنا", text: SITE.phoneLocal, href: telLink, ltr: true },
    { icon: MessageCircle, title: "واتساب", text: "ابعتلنا رسالة", href: waLink(), external: true },
    { icon: MapPin, title: "العنوان", text: SITE.addressFull, href: mapsLink, external: true },
  ];

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="page-h1 rise text-3xl md:text-4xl font-extrabold text-gray-800 mb-2">تواصل معنا</h1>
      <p className="rise text-gray-600 mb-8">للاستفسار عن الأسعار أو الكميات أو الشحن، اختار الطريقة اللي تريحك.</p>

      <div className="grid md:grid-cols-3 gap-5 mb-10">
        {cards.map((c, i) => (
          <a
            key={c.title}
            href={c.href}
            {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="rise shop-card p-6 block"
            style={{ "--i": i } as React.CSSProperties}
          >
            <span className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 text-white" style={{ background: "var(--forest)" }}>
              <c.icon size={24} />
            </span>
            <h2 className="font-bold text-gray-800 mb-1">{c.title}</h2>
            <p className="text-gray-600" dir={c.ltr ? "ltr" : undefined} style={c.ltr ? { textAlign: "right" } : undefined}>{c.text}</p>
          </a>
        ))}
      </div>

      <div className="shop-card p-6 mb-10">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <h2 className="font-bold text-gray-800 mb-1 flex items-center gap-2"><Clock size={18} /> مواعيد العمل</h2>
            <p className="text-gray-600">{SITE.hours}</p>
          </div>
        </div>
      </div>

      <div className="mb-10">
        <Link href="/mahalla" className="btn-primary btn-md inline-flex items-center gap-2">مفروشات المحلة</Link>
      </div>

      <div className="grid md:grid-cols-5 gap-6 items-start">
        <form onSubmit={send} className="shop-card p-6 md:col-span-3 space-y-4">
          <h2 className="font-bold text-lg text-gray-800">ابعتلنا رسالة</h2>
          <input className="field" required value={name} onChange={(e) => setName(e.target.value)} placeholder="الاسم" />
          <textarea className="field min-h-32" required value={message} onChange={(e) => setMessage(e.target.value)} placeholder="اكتب استفسارك هنا" />
          <button type="submit" className="btn-accent btn-md w-full flex items-center justify-center gap-2">
            <MessageCircle size={20} /> إرسال عبر واتساب
          </button>
        </form>

        <div className="shop-card p-6 md:col-span-2">
          <span className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 text-white" style={{ background: "var(--brass)" }}>
            <Truck size={24} />
          </span>
          <h2 className="font-bold text-lg text-gray-800 mb-2">الشحن</h2>
          <p className="text-gray-600 leading-relaxed">بنشحن لجميع المحافظات. ابعتلنا محافظتك والكميات ونحدد معاك تكلفة الشحن وميعاد التسليم.</p>
        </div>
      </div>
    </div>
  );
}
