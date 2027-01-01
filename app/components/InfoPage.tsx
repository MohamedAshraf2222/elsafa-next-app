import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { waLink } from "../lib/utils";
import FaqItem from "./FaqItem";

export type Section = { title: string; points: string[] };

export default function InfoPage({ title, intro, sections, collapsible = false }: { title: string; intro: string; sections: Section[]; collapsible?: boolean }) {
  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="page-h1 rise text-3xl font-extrabold text-gray-800 mb-3">{title}</h1>
      <p className="text-gray-600 leading-loose mb-8">{intro}</p>
      <div className="space-y-4">
        {collapsible && sections.map((s, i) => (
          <FaqItem key={s.title} q={s.title} a={s.points.join(" ")} open={i === 0} />
        ))}
        {!collapsible && sections.map((s) => (
          <section key={s.title} className="shop-card p-6">
            <h2 className="sec-title font-bold text-lg text-gray-800 mb-2">{s.title}</h2>
            {s.points.map((p) => <p key={p} className="text-gray-700 leading-loose">{p}</p>)}
          </section>
        ))}
      </div>
      <div className="flex flex-wrap gap-3 mt-8">
        <a href={waLink("مرحباً، عندي استفسار")} target="_blank" rel="noopener noreferrer" className="btn-accent btn-md inline-flex items-center gap-2"><MessageCircle size={20} /> اسأل على واتساب</a>
        <Link href="/contact" className="btn-primary btn-md">صفحة التواصل</Link>
      </div>
    </div>
  );
}
