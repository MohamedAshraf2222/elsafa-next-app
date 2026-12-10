"use client";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { CheckCircle2, AlertCircle, Info } from "lucide-react";

type Kind = "success" | "error" | "info";
type ToastItem = { id: number; text: string; kind: Kind };
const ToastContext = createContext<(text: string, kind?: Kind) => void>(() => {});

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const push = useCallback((text: string, kind: Kind = "success") => {
    const id = ++counter.current;
    setItems((t) => [...t.slice(-2), { id, text, kind }]); // أقصى 3 إشعارات في نفس الوقت
    setTimeout(() => setItems((t) => t.filter((x) => x.id !== id)), 3000);
  }, []);

  const icon = { success: CheckCircle2, error: AlertCircle, info: Info };
  const color = { success: "var(--forest)", error: "#b42318", info: "var(--brass)" };

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div aria-live="polite" className="fixed top-20 left-1/2 -translate-x-1/2 z-[80] flex flex-col gap-2 w-[min(92vw,26rem)] pointer-events-none">
        {items.map((t) => {
          const Icon = icon[t.kind];
          return (
            <div key={t.id} role="status" className="rise pointer-events-auto flex items-center gap-3 bg-white border border-[color:var(--line)] rounded-xl px-4 py-3 shadow-lg" style={{ borderRightWidth: 4, borderRightColor: color[t.kind] }}>
              <Icon size={20} style={{ color: color[t.kind] }} className="shrink-0" />
              <span className="text-sm font-semibold text-gray-800">{t.text}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
        