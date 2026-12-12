import { MessageCircle } from "lucide-react";
import { waLink } from "../lib/utils";

// زرار واتساب واحد هادي (أسفل اليسار)، والتليفون موجود في الهيدر والفوتر
export default function FloatingContact() {
  return (
    <a
      href={waLink()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="تواصل معنا عبر واتساب"
      className="fixed bottom-6 left-6 z-40 inline-flex items-center gap-2 text-white px-4 py-3 rounded-full shadow-lg transition-colors hover:brightness-110"
      style={{ background: "#1B6B4A" }}
    >
      <MessageCircle size={22} />
      <span className="hidden sm:inline font-bold text-sm">واتساب</span>
    </a>
  );
}
