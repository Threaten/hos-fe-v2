import { Plus } from "lucide-react";

export default function Faq({ items }: { items: { question: string; answer: string }[] }) {
  return (
    <div className="divide-y divide-[var(--rs-line)] border-y border-[var(--rs-line)]">
      {items.map((f, i) => (
        <details key={i} className="group py-1" open={i === 0}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 [&::-webkit-details-marker]:hidden">
            <span className="rs-display text-[1.25rem] leading-snug sm:text-[1.5rem]">{f.question}</span>
            <Plus size={20} className="shrink-0 transition-transform duration-300 group-open:rotate-45" />
          </summary>
          <p className="max-w-3xl pb-6 text-[var(--rs-ink-soft)]">{f.answer}</p>
        </details>
      ))}
    </div>
  );
}
