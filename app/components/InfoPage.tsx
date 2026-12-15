import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { waLink } from "../lib/utils";

export type Section = { title: string; points: string[] };

export default function InfoPage({ title, intro, sections }: { title: string; intro: string; sections: Section[] }) {
  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="rise text-3xl font-extrabold text-gray-800 mb-3">{title}</h1>
      <p className="text-gray-600 leading-loose mb-8">{intro}</p>
      <div className="space-y-4">
        {sections.map((s) => (
          <section key={s.title} className="card p-6">
            <h2 className="font-bold text-lg text-gray-800 mb-2">{s.title}</h2>
            {s.points.map((p) => <p key={p} className="text-gray-700 leading-loose">{p}</p>)}
          </section>
        ))}
      </div>
      <div className="flex flex-wrap gap-3 mt-8">
        <a href={waLink("مرحباً، عندي استفسار")} target="_blank" rel="noopener noreferrer" className="btn-accent px-6 py-3 inline-flex items-center gap-2"><MessageCircle size={20} /> اسأل على واتساب</a>
        <Link href="/contact" className="btn-primary px-6 py-3">صفحة التواصل</Link>
      </div>
    </div>
  );
}
