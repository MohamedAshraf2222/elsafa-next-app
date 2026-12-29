"use client";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { cartKey, useCart } from "../../context/CartContext";
import { ShoppingBag, Check, ArrowRight, ShieldCheck, Truck, Clock, MessageCircle, Flame, ZoomIn, PackageSearch, Plus, Minus } from "lucide-react";
import Link from "next/link";
import { fmtPrice, parsePrice, pricedOf, PRICE_ON_REQUEST, waLink, imgSrc, titleOf, colorsOf, isColorsLine, hexOf, norm } from "../../lib/utils";
import { SHIPPING_FROM, SHIPPING_DAYS_NOTE } from "../../lib/shop-config";
import { badgeFor, discountPercent } from "../../lib/collections";
import type { Product } from "../../lib/types";
import SmartImg from "../../components/SmartImg";
import ImageLightbox from "../../components/ImageLightbox";
import { track, trackView } from "../../lib/track";

export default function ProductClient({ product, suggested, imageColors = [] }: { product: Product | null; suggested: Product[]; imageColors?: string[] }) {
  const router = useRouter();
  const { addToCart, updateQuantity } = useCart();
  const [qty, setQty] = useState(1); // الكمية اللي العميل بيضيفها من صفحة المنتج
  const [mainImage, setMainImage] = useState(product?.images[0] || "");
  const [added, setAdded] = useState(false);
  const [color, setColor] = useState(""); // اللون اللي العميل اختاره (فاضي = أول لون في القائمة)
  const [zoom, setZoom] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMainImage(product?.images[0] || "");
    setQty(1);
    setAdded(false);
    setZoom(false);
    // عدّاد المشاهدة: مرة واحدة لكل جلسة لكل منتج
    if (product?.id) trackView(product.id, "/product/" + product.id);
  }, [product?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!product) {
    return (
      <div className="mx-auto max-w-6xl">
        <div className="shop-card px-6 py-16 text-center">
          <PackageSearch className="mx-auto mb-3 text-gray-300" size={34} />
          <h1 className="text-xl font-extrabold text-gray-800">عذراً، هذا المنتج غير موجود!</h1>
          <p className="mt-2 text-[13px] text-gray-500">ممكن الرابط اتغير أو المنتج اتشال من الكتالوج.</p>
          <button onClick={() => router.back()} className="btn-primary btn-md mt-6">العودة للصفحة السابقة</button>
        </div>
      </div>
    );
  }

  const title = titleOf(product.description);
  // أي كلام بعد علامة | في الوصف بيظهر هنا كتفاصيل (مقاس | خامة | ألوان)
  // الوصف: الاسم | نقطة | نقطة || فقرة شرح. الفقرة اللي بعد || تتحط تحت القايمة، مش كآخر نقطة فيها.
  const [bulletsPart, ...paraParts] = product.description.split("||");
  const paragraph = paraParts.join("||").trim();
  const details = bulletsPart.split("|").slice(1).map((s) => s.trim()).filter(Boolean).filter((d) => !isColorsLine(d));
  const colors = colorsOf(product.description);
  // أول ما الصفحة تفتح الصورة الأولى ظاهرة، فلو ليها لون متسجل نعرض نفس اللون في العنوان
  // عشان العنوان والصورة ما يتناقضوش. لو مفيش تسجيل، بنرجع لأول لون في القائمة زي الأول.
  const activeColor = color || imageColors[0] || colors[0] || "";
  // صورة كل لون بتيجي من الأدمن: كل صورة بيتحدد لها لون من ألوان المنتج نفسها (image_colors).
  // مفيش أي تخمين بالترتيب: لو اللون ده مش متحدد على أي صورة، الصورة ما بتتغيرش.
  const colorImage = (c: string) => {
    const key = norm(c);
    if (!key) return "";
    const i = imageColors.findIndex((v) => !!v && norm(v) === key);
    return i >= 0 ? product.images[i] ?? "" : "";
  };
  const badge = badgeFor(product);
  const oldPrice = Number(product.old_price) || 0;
  const hasPrice = pricedOf(product.price) !== null;
  const disc = discountPercent(parsePrice(product.price), oldPrice);

  const handleAdd = () => {
    // اللون اللي العميل اختاره (وصورته لو متسجلة) بيمشي مع السطر لحد الطلب
    const line = {
      id: product.id,
      description: product.description,
      price: parsePrice(product.price) || 0,
      image: colorImage(activeColor) || product.images[0] || "",
      color: activeColor || undefined,
    };
    addToCart(line);
    // الكمية المختارة: بنزود على الكمية اللي في السلة (لو المنتج موجود أصلاً بنفس اللون)
    if (qty > 1) updateQuantity(cartKey(line), qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  return (
    <div className="mx-auto -mt-5 max-w-6xl md:mt-0">
      <Link href="/" className="mb-0.5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-gray-500 transition-colors hover:text-[color:var(--forest)] md:mb-5 md:gap-2 md:text-[13px]">
        <ArrowRight size={18} /> العودة للكتالوج
      </Link>

      <div className="rise shop-card mb-10 flex flex-col gap-2.5 p-2.5 md:flex-row md:gap-8 md:p-6">
        <div className="flex w-full flex-col gap-2.5 md:w-1/2 md:gap-4">
          {/* الموبايل: الجاليري بارتفاع ~34% من الشاشة عشان الاسم والسعر واللون وزر الإضافة يبانوا في أول شاشة */}
          <div className="group shop-tile relative h-[37vh] min-h-[205px] w-full border border-[color:var(--line)] bg-gray-50 transition-shadow duration-200 hover:shadow-md md:aspect-square md:h-auto md:min-h-0">
            {mainImage ? (
              <>
                <SmartImg key={mainImage} src={imgSrc(mainImage)} alt={product.description} priority sizes="(min-width: 768px) 45vw, 92vw" quality={90} className="h-full w-full object-contain" />
                {/* الضغط على الصورة بيفتح المعرض زي ما هو. العدسة بتظهر عند المرور عشان تقول إن الصورة تتكبّر. */}
                <button type="button" onClick={() => setZoom(true)} className="absolute inset-0 flex cursor-zoom-in items-center justify-center" aria-label="تكبير الصورة">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-[color:var(--forest)] shadow-lg transition-opacity duration-200 lg:opacity-0 lg:group-hover:opacity-100">
                    <ZoomIn size={20} />
                  </span>
                </button>
              </>
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[13px] text-gray-600">لا توجد صورة</div>
            )}
            <div className="pointer-events-none absolute right-2 top-2 z-10 flex flex-wrap items-center justify-end gap-1.5">
              <span className="shop-badge text-white" style={{ background: "var(--forest)" }}>{product.category}</span>
              {badge && (
                <span className="shop-badge text-white" style={{ background: badge.color }}>
                  <Flame size={13} /> {badge.label}
                </span>
              )}
            </div>
          </div>
          {product.images.length > 1 && (
            <div className="scrollbar-hide flex gap-2.5 overflow-x-auto pb-1">
              {product.images.map((img, index) => (
                <button key={index} onClick={() => { setMainImage(img); const tag = imageColors[index]; if (tag) setColor(tag); }}
                  className={`shop-tile relative h-11 w-11 flex-shrink-0 border-2 transition-all md:h-20 md:w-20 ${mainImage === img ? "border-[color:var(--forest)]" : "border-transparent opacity-70 hover:opacity-100"}`}>
                  <SmartImg src={imgSrc(img)} alt="" sizes="(min-width: 768px) 80px, 48px" quality={90} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex w-full flex-col justify-center md:w-1/2">
          <h1 className="pdp-title mb-1.5 text-[19px] font-extrabold leading-snug text-gray-800 md:mb-2 md:text-[30px] md:leading-relaxed">{title}</h1>
          <p className="text-[13px] text-gray-500 md:text-[13px]">كود المنتج: <span className="ltr-code text-[13.5px] font-semibold text-gray-600" dir="ltr">{`elsafa-${product.id}`}</span></p>

          <div className="mt-2 border-y border-[color:var(--line)] py-2.5 md:mt-5 md:py-4">
            {disc > 0 && (
              <p className="mb-1.5 flex flex-wrap items-center gap-2.5">
                <span className="price-old">{oldPrice.toLocaleString("en-US")} ج.م</span>
                <span className="shop-badge text-white" style={{ background: "#c2410c" }}>وفّر {(oldPrice - parsePrice(product.price)).toLocaleString("en-US")} ج.م ({disc}%)</span>
              </p>
            )}
            <div className="price-main">
              {hasPrice ? <>{fmtPrice(product.price)} <span className="cur">جنيه مصري</span></> : PRICE_ON_REQUEST}
            </div>
          </div>

          {/* التوفر والشحن والاسترجاع جنب السعر، قبل أي حاجة تانية — العميل مايدوّرش عليهم */}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12.5px] font-semibold md:mt-3">
            <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1" style={{ background: "#E7F6EC", color: "#14532d" }}>
              <Check size={13} /> متوفر وجاهز للشحن
            </span>
            <span className="inline-flex items-center gap-1.5 text-gray-600">
              <Truck size={14} style={{ color: "var(--brass)" }} /> الشحن من {SHIPPING_FROM} ج.م لكل المحافظات
            </span>
            <Link href="/returns" className="inline-flex items-center gap-1.5 text-[color:var(--forest)] underline underline-offset-2">
              <Clock size={14} /> الاستبدال والاسترجاع
            </Link>
          </div>

          {colors.length > 0 && (
            <div className="mt-2 md:mt-5">
              <p className="mb-1.5 text-[13px] font-semibold text-gray-500 md:mb-2">اللون: <span className="text-gray-800">{activeColor}</span></p>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px" }}>
                {colors.map((c) => (
                  <button key={c} type="button" onClick={() => { setColor(c); const im = colorImage(c); if (im) setMainImage(im); }} aria-label={c} aria-pressed={activeColor === c} title={c}
                    style={{
                      width: "44px",
                      height: "44px",
                      borderRadius: "9999px",
                      background: "transparent",
                      border: "none",
                      padding: 0,
                      cursor: "pointer",
                      display: "grid",
                      placeItems: "center",
                    }}>
                    <span
                      aria-hidden="true"
                      style={{
                        width: "34px",
                        height: "34px",
                        borderRadius: "9999px",
                        background: hexOf(c),
                        border: "1px solid rgba(0,0,0,0.18)",
                        boxShadow: activeColor === c ? "0 0 0 2px #fff, 0 0 0 4px var(--forest)" : "none",
                      }}
                    />
                  </button>
                ))}
              </div>
              {/* الصدق بدل التضليل: لو اللون اللي العميل اختاره مالوش صورة متسجلة،
                  الصورة اللي على الشمال مش صورة اللون ده — بنقولها صريح بدل ما نسيبها تكدب */}
              {color && !colorImage(color) && (
                <p className="mt-1.5 text-[12px] font-semibold text-gray-500">
                  صورة اللون «{color}» لسه مش متاحة — اللي معروضة صورة المنتج بشكل عام.
                </p>
              )}
            </div>
          )}

          {hasPrice && (
          <div className="mt-3 flex items-stretch gap-2 md:mt-6">
            {/* الكمية: ٤٤×٤٤ مساحة لمس، والرقم في النص */}
            <div className="flex shrink-0 items-center gap-1 rounded-xl border border-[color:var(--line)] bg-[color:var(--stone)] p-1">
              <button onClick={() => setQty((q) => Math.min(99, q + 1))} className="flex h-11 w-11 items-center justify-center rounded-lg text-gray-700 transition-colors hover:bg-white" aria-label="زيادة الكمية">
                <Plus size={19} />
              </button>
              <span className="w-7 text-center font-bold tabular-nums">{qty}</span>
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} className="flex h-11 w-11 items-center justify-center rounded-lg text-gray-700 transition-colors hover:bg-white disabled:opacity-40" aria-label="تقليل الكمية">
                <Minus size={19} />
              </button>
            </div>
            <button data-cta onClick={handleAdd} className={`${added ? "btn-accent" : "btn-primary"} btn-lg flex flex-1 items-center justify-center gap-2.5`}>
              {added ? <Check size={20} /> : <ShoppingBag size={20} />}
              {added ? "تمت الإضافة" : "أضف إلى السلة"}
            </button>
          </div>
          )}
          <a href={waLink(`أريد الاستفسار عن: ${title}${hasPrice ? ` - السعر ${fmtPrice(product.price)} ج.م` : ""}${activeColor ? ` - اللون: ${activeColor}` : ""}`)} onClick={() => track({ product_id: product.id, kind: "wa" })} target="_blank" rel="noopener noreferrer"
            data-cta className="btn-accent btn-lg mt-3 flex w-full items-center justify-center gap-2">
            <MessageCircle size={19} /> اسأل أو اطلب عبر واتساب
          </a>
          {(details.length > 0 || paragraph) && (
            <div className="mt-5">
              <h2 className="mb-2 text-[15px] font-extrabold text-gray-800">تفاصيل المنتج</h2>
              {details.length > 0 && (
                <ul className="list-disc space-y-1 pr-5 text-[13.5px] leading-relaxed text-gray-700">
                  {details.map((d, i) => <li key={i}>{d}</li>)}
                </ul>
              )}
              {paragraph && <p className="mt-3 text-[13.5px] leading-relaxed text-gray-700">{paragraph}</p>}
            </div>
          )}

          <div className="mt-5 flex flex-col gap-2.5 rounded-[12px] bg-[color:var(--stone)] p-4 text-[13.5px] text-gray-600">
            <div className="flex items-center gap-2.5"><ShieldCheck style={{ color: "var(--forest)" }} size={18} /><span>جودة عالية وضمان أفضل الأسعار</span></div>
            <div className="flex items-center gap-2.5"><Truck style={{ color: "var(--brass)" }} size={18} /><span>شحن لجميع المحافظات من {SHIPPING_FROM} ج.م</span></div>
            <div className="flex items-center gap-2.5"><Clock style={{ color: "var(--brass)" }} size={18} /><span>{SHIPPING_DAYS_NOTE} بعد تأكيد الطلب</span></div>
            <p className="text-[12.5px]"><Link href="/shipping" className="underline">تفاصيل الشحن</Link> · <Link href="/returns" className="underline">الاستبدال والاسترجاع</Link></p>
          </div>

        </div>
      </div>

      {zoom && mainImage && (
        <ImageLightbox images={product.images} start={Math.max(product.images.indexOf(mainImage), 0)} alt={title} onClose={() => setZoom(false)} />
      )}

      {suggested.length > 0 && (
        <div>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-extrabold text-gray-800">منتجات قد تعجبك</h2>
            <span className="text-[13px] text-gray-500">من قسم {product.category}</span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {suggested.map((p, i) => (
              <Link href={`/product/${p.id}`} key={p.id} className="rise group block h-full" style={{ "--i": i } as React.CSSProperties}>
                <article className="shop-card flex h-full flex-col overflow-hidden transition-shadow duration-150 hover:shadow-md">
                  <div className="relative aspect-square overflow-hidden bg-gray-100">
                    {p.images[0] && <SmartImg src={imgSrc(p.images[0])} alt={p.description} sizes="(min-width: 1280px) 276px, (min-width: 1024px) 23vw, (min-width: 640px) 46vw, 92vw" quality={90} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />}
                  </div>
                  <div className="flex flex-1 flex-col gap-1.5 p-3.5">
                    <h3 className="line-clamp-2 text-[13.5px] font-bold leading-relaxed text-gray-900">{titleOf(p.description)}</h3>
                    <span className="price-card mt-auto">{fmtPrice(p.price)} <span className="cur">ج.م</span></span>
                  </div>
                </article>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
