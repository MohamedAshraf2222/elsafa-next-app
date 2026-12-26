"use client";
import { createContext, useContext, useState, useEffect } from "react";
import { useToast } from "../components/Toast";
import { playSuccess, preloadSound } from "../lib/sound";
import { track } from "../lib/track";

// اللون جزء من هوية السطر: نفس المنتج بلونين = سطرين في السلة، مش سطر واحد بكمية ٢
export type CartItem = { id: number; description: string; price: number; image: string; quantity: number; color?: string };

// مفتاح السطر: المنتج + اللون. بيستخدم في العرض والتعديل والحذف
export const cartKey = (i: { id: number; color?: string }) => `${i.id}|${i.color ?? ""}`;

type CartContextType = {
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, "quantity">) => void;
  removeFromCart: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  clearCart: () => void;
  totalPrice: number;
  totalItems: number;
};

const CartContext = createContext<CartContextType | undefined>(undefined);
const shortName = (d: string) => {
  const n = d.split("|")[0].trim();
  return n.length > 38 ? n.slice(0, 38) + "…" : n;
};

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const toast = useToast();

  useEffect(() => {
    preloadSound();
    try {
      const saved = localStorage.getItem("safa_cart");
      if (saved) setCart(JSON.parse(saved));
    } catch {}
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) localStorage.setItem("safa_cart", JSON.stringify(cart));
  }, [cart, isLoaded]);

  const addToCart = (product: Omit<CartItem, "quantity">) => {
    track({ product_id: product.id, kind: "cart" });
    setCart((prev) => {
      const key = cartKey(product);
      const existing = prev.find((i) => cartKey(i) === key);
      if (existing) return prev.map((i) => (cartKey(i) === key ? { ...i, quantity: i.quantity + 1 } : i));
      return [...prev, { ...product, quantity: 1 }];
    });
    playSuccess();
    toast(`تمت إضافة «${shortName(product.description)}»${product.color ? ` — ${product.color}` : ""} إلى السلة`);
  };

  const removeFromCart = (key: string) => {
    setCart((prev) => prev.filter((i) => cartKey(i) !== key));
    toast("تم حذف المنتج من السلة", "info");
  };

  const updateQuantity = (key: string, quantity: number) => {
    if (quantity < 1) return;
    setCart((prev) => prev.map((i) => (cartKey(i) === key ? { ...i, quantity } : i)));
  };

  const clearCart = () => setCart([]);

  const totalPrice = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const totalItems = cart.reduce((s, i) => s + i.quantity, 0);

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart, totalPrice, totalItems }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider");
  return context;
}
