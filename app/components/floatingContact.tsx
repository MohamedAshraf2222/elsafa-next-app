import { Phone, MessageCircle } from "lucide-react";
import { telLink, waLink } from "../lib/utils";

export default function FloatingContact() {
  return (
    <div className="fixed bottom-5 left-5 z-40 flex flex-col gap-3">
      <a href={waLink()} target="_blank" rel="noopener noreferrer" aria-label="واتساب" className="float-btn" style={{ background: "#25D366" }}>
        <MessageCircle size={26} />
      </a>
      <a href={telLink} aria-label="اتصل بنا" className="float-btn" style={{ background: "var(--forest)" }}>
        <Phone size={24} />
      </a>
    </div>
  );
}
