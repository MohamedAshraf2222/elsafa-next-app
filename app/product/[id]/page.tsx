"use client";
import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useCart } from "../../context/CartContext";
import { ShoppingBag, Check, ArrowRight, ShieldCheck, Truck, MessageCircle } from "lucide-react";
import { parsePrice, waLink } from "../../lib/utils";
import Link from "next/link";
import productsData from "../../../public/data/all-products.json";

type Product = {
  id: number;
  category: string;
  description: string;
  price: string;
  images: string[];
};

export default function ProductPage() {
  const params = useParams();
  const router = useRouter();
  const { addToCart } = useCart();

  const productId = Number(params.id);
  const product = (productsData as Product[]).find((p) => p.id === productId);

  const [mainImage, setMainImage] = useState(product?.images[0] || "");
  const [added, setAdded] = useState(false);

  // لما تنتقل من منتج لمنتج مقترح، الصورة الرئيسية لازم تتحدث
  useEffect(() => {
    setMainImage(product?.images[0] || "");
    setAdded(false);
  }, [productId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!product) {
    return (
      <div className="text-center py-20">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">عذراً، هذا المنتج غير موجود!</h1>
        <button onClick={() => router.back()} className="font-semibold hover:underline" style={{ color: "var(--forest)" }}>
          العودة للصفحة السابقة
        </button>
      </div>
    );
  }

  const suggestedProducts = (productsData as Product[])
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4);

  const handleAdd = () => {
    addToCart({
      id: product.id,
      description: product.description,
      price: parsePrice(product.price) || 0,
      image: product.images[0] || "",
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  return (
    <div className="max-w-6xl mx-auto">
      <Link href="/" className="inline-flex items-center gap-2 text-gray-500 hover:text-[color:var(--forest)] mb-6 transition-colors">
        <ArrowRight size={20} />
        العودة للكتالوج
      </Link>

      <div className="rise card p-4 md:p-8 flex flex-col md:flex-row gap-8 mb-12">
        {/* المعرض */}
        <div className="w-full md:w-1/2 flex flex-col gap-4">
          <div className="w-full aspect-square bg-gray-50 rounded-xl overflow-hidden border border-[color:var(--line)]">
            {/* key بيعمل fade بسيط لما الصورة تتغير */}
            <img
              key={mainImage}
              src={`/${mainImage}`}
              alt={product.description}
              decoding="async"
              className="rise w-full h-full object-contain"
            />
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
              {product.images.map((img, index) => (
                <button
                  key={index}
                  onClick={() => setMainImage(img)}
                  className={`w-20 h-20 flex-shrink-0 rounded-lg overflow-hidden border-2 transition-all ${
                    mainImage === img ? "border-[color:var(--forest)]" : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  <img src={`/${img}`} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* التفاصيل */}
        <div className="w-full md:w-1/2 flex flex-col justify-center">
          <span className="w-fit px-3 py-1 rounded-full text-sm font-semibold mb-4 text-white" style={{ background: "var(--forest)" }}>
            {product.category}
          </span>

          <h1 className="text-2xl md:text-3xl font-extrabold text-gray-800 mb-4 leading-relaxed">
            {product.description.split("|")[0]}
          </h1>

          <div className="text-3xl font-extrabold price mb-6 flex items-end gap-2">
            {product.price} <span className="text-lg text-gray-500 font-normal mb-1">جنيه مصري</span>
          </div>

          <div className="flex flex-col gap-3 mb-8 text-gray-600 bg-[color:var(--stone)] p-4 rounded-xl">
            <div className="flex items-center gap-3">
              <ShieldCheck style={{ color: "var(--forest)" }} size={20} />
              <span>جودة عالية وضمان أفضل الأسعار</span>
            </div>
            <div className="flex items-center gap-3">
              <Truck style={{ color: "var(--brass)" }} size={20} />
              <span>شحن سريع لجميع المحافظات</span>
            </div>
          </div>

          <button
            onClick={handleAdd}
            className={`${added ? "btn-accent" : "btn-primary"} w-full py-4 text-lg flex items-center justify-center gap-3`}
          >
            {added ? <Check size={24} /> : <ShoppingBag size={24} />}
            {added ? "تمت الإضافة" : "أضف إلى السلة"}
          </button>
          <a
            href={waLink(`أريد الاستفسار عن: ${product.description.split("|")[0]} - السعر ${product.price} ج.م`)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-accent mt-3 w-full py-3.5 flex items-center justify-center gap-2"
          >
            <MessageCircle size={20} /> اسأل أو اطلب عبر واتساب
          </a>
        </div>
      </div>

      {suggestedProducts.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-800">منتجات قد تعجبك</h2>
            <span className="text-sm text-gray-500">من قسم {product.category}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {suggestedProducts.map((p, i) => (
              <Link
                href={`/product/${p.id}`}
                key={p.id}
                className="rise group"
                style={{ "--i": i } as React.CSSProperties}
              >
                <div className="card flex flex-col h-full">
                  <div className="card-img h-48 bg-gray-100 overflow-hidden">
                    <img src={`/${p.images[0]}`} alt={p.description} loading="lazy" decoding="async" className="w-full h-full object-cover" />
               
                  </div>
                  <div className="p-4 flex flex-col flex-grow">
                    <h3 className="text-gray-800 font-semibold mb-2 line-clamp-2 text-sm">{p.description.split("|")[0]}</h3>
                    <div className="mt-auto pt-3">
                      <span className="text-lg font-bold price">{p.price} ج.م</span>
                    </div>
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