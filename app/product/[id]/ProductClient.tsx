"use client";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useCart } from "../../context/CartContext";
import { ShoppingBag, Check, ArrowRight, ShieldCheck, Truck, MessageCircle, CalendarDays, Flame, ZoomIn } from "lucide-react";
import Link from "next/link";
import { parsePrice, waLink, imgSrc, formatDate } from "../../lib/utils";
import { badgeFor, discountPercent } from "../../lib/collections";
import type { Product } from "../../lib/types";
import SmartImg from "../../components/SmartImg";
import ImageLightbox from "../../components/ImageLightbox";

export default function ProductClient({ product, suggested }: { product: Product | null; suggested: Product[] }) {
  const router = useRouter();
  const { addToCart } = useCart();
  const [mainImage, setMainImage] = useState(product?.images[0] || "");
  const [added, setAdded] = useState(false);
  const [zoom, setZoom] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMainImage(product?.images[0] || "");
    setAdded(false);
    setZoom(false);
  }, [product?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!product) {
    return (
      <div className="text-center py-20">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">عذراً، هذا المنتج غير موجود!</h1>
        <button onClick={() => router.back()} className="font-semibold hover:underline" style={{ color: "var(--forest)" }}>العودة للصفحة السابقة</button>
      </div>
    );
  }

  const date = formatDate(product.created_at);
  const title = product.description.split("|")[0];
  // أي كلام بعد علامة | في الوصف بيظهر هنا كتفاصيل (مقاس | خامة | ألوان)
  const details = product.description.split("|").slice(1).map((s) => s.trim()).filter(Boolean);
  const badge = badgeFor(product);
  const oldPrice = Number(product.old_price) || 0;
  const disc = discountPercent(parsePrice(product.price), oldPrice);

  const handleAdd = () => {
    addToCart({ id: product.id, description: product.description, price: parsePrice(product.price) || 0, image: product.images[0] || "" });
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  return (
    <div className="max-w-6xl mx-auto">
      <Link href="/" className="inline-flex items-center gap-2 text-gray-500 hover:text-[color:var(--forest)] mb-6 transition-colors">
        <ArrowRight size={20} /> العودة للكتالوج
      </Link>

      <div className="rise card p-4 md:p-8 flex flex-col md:flex-row gap-8 mb-12">
        <div className="w-full md:w-1/2 flex flex-col gap-4">
          <div className="relative w-full aspect-square bg-gray-50 rounded-xl overflow-hidden border border-[color:var(--line)]">
            {mainImage ? (
              <>
                <SmartImg key={mainImage} src={imgSrc(mainImage)} alt={product.description} decoding="async" className="w-full h-full object-contain" />
                <button type="button" onClick={() => setZoom(true)} className="absolute inset-0 w-full h-full cursor-zoom-in group" aria-label="تكبير الصورة">
                  <span className="absolute bottom-3 left-3 rounded-full bg-white/90 p-2 text-gray-700 shadow group-hover:bg-white"><ZoomIn size={20} /></span>
                </button>
              </>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-400">لا توجد صورة</div>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
              {product.images.map((img, index) => (
                <button key={index} onClick={() => setMainImage(img)}
                  className={`w-20 h-20 flex-shrink-0 rounded-lg overflow-hidden border-2 transition-all ${mainImage === img ? "border-[color:var(--forest)]" : "border-transparent opacity-70 hover:opacity-100"}`}>
                  <SmartImg src={imgSrc(img)} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="w-full md:w-1/2 flex flex-col justify-center">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="w-fit px-3 py-1 rounded-full text-sm font-semibold text-white" style={{ background: "var(--forest)" }}>{product.category}</span>
            {badge && (
              <span className="flex items-center gap-1 rounded-full px-3 py-1 text-sm font-extrabold text-white shadow" style={{ background: badge.color }}>
                <Flame size={14} /> {badge.label}
              </span>
            )}
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-gray-800 mb-3 leading-relaxed">{title}</h1>
          <p className="text-sm text-gray-500 mb-2">كود المنتج: <span dir="ltr">elsafa-{product.id}</span></p>
          {date && <p className="flex items-center gap-2 text-sm text-gray-500 mb-4"><CalendarDays size={16} /> تاريخ الإضافة: {date}</p>}

          <div className="mb-6">
            {disc > 0 && (
              <p className="flex items-center gap-3 mb-1">
                <span className="text-lg text-gray-400 line-through">{oldPrice.toLocaleString()} ج.م</span>
                <span className="text-sm font-bold text-white rounded-full px-2.5 py-0.5" style={{ background: "#c2410c" }}>وفّر {(oldPrice - parsePrice(product.price)).toLocaleString()} ج.م ({disc}%)</span>
              </p>
            )}
            <div className="text-3xl font-extrabold price flex items-end gap-2">
              {product.price} <span className="text-lg text-gray-500 font-normal mb-1">جنيه مصري</span>
            </div>
          </div>

          {details.length > 0 && (
            <div className="mb-6">
              <h2 className="font-bold text-gray-800 mb-2">تفاصيل المنتج</h2>
              <ul className="list-disc pr-5 space-y-1 text-gray-700 leading-relaxed">
                {details.map((d, i) => <li key={i}>{d}</li>)}
              </ul>
            </div>
          )}

          <div className="flex flex-col gap-3 mb-8 text-gray-600 bg-[color:var(--stone)] p-4 rounded-xl">
            <div className="flex items-center gap-3"><ShieldCheck style={{ color: "var(--forest)" }} size={20} /><span>جودة عالية وضمان أفضل الأسعار</span></div>
            <div className="flex items-center gap-3"><Truck style={{ color: "var(--brass)" }} size={20} /><span>شحن لجميع المحافظات</span></div>
            <p className="text-sm"><Link href="/shipping" className="underline">تفاصيل الشحن</Link> · <Link href="/returns" className="underline">الاستبدال والاسترجاع</Link></p>
          </div>

          <button onClick={handleAdd} className={`${added ? "btn-accent" : "btn-primary"} w-full py-4 text-lg flex items-center justify-center gap-3`}>
            {added ? <Check size={24} /> : <ShoppingBag size={24} />}
            {added ? "تمت الإضافة" : "أضف إلى السلة"}
          </button>
          <a href={waLink(`أريد الاستفسار عن: ${title} - السعر ${product.price} ج.م`)} target="_blank" rel="noopener noreferrer"
            className="btn-accent mt-3 w-full py-3.5 flex items-center justify-center gap-2">
            <MessageCircle size={20} /> اسأل أو اطلب عبر واتساب
          </a>
        </div>
      </div>

      {zoom && mainImage && (
        <ImageLightbox images={product.images} start={Math.max(product.images.indexOf(mainImage), 0)} alt={title} onClose={() => setZoom(false)} />
      )}

      {suggested.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-800">منتجات قد تعجبك</h2>
            <span className="text-sm text-gray-500">من قسم {product.category}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {suggested.map((p, i) => (
              <Link href={`/product/${p.id}`} key={p.id} className="rise group" style={{ "--i": i } as React.CSSProperties}>
                <div className="card flex flex-col h-full">
                  <div className="card-img h-48 bg-gray-100 overflow-hidden">
                    {p.images[0] && <SmartImg src={imgSrc(p.images[0])} alt={p.description} loading="lazy" decoding="async" className="w-full h-full object-cover" />}
                  </div>
                  <div className="p-4 flex flex-col flex-grow">
                    <h3 className="text-gray-800 font-semibold mb-2 line-clamp-2 text-sm">{p.description.split("|")[0]}</h3>
                    <div className="mt-auto pt-3"><span className="text-lg font-bold price">{p.price} ج.م</span></div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
