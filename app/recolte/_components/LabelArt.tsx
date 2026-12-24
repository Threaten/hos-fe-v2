import { Wordmark } from "./Logo";

/**
 * Stands in for a story photo until one is uploaded: the wordmark on the red ground, and how to say
 * the name and what it means underneath, as a dictionary entry.
 */
export default function LabelArt({
  ipa,
  noun,
  definition,
  kicker,
  range,
  className = "",
}: {
  /** How the name is said. Never set in capitals: they are different sounds in this alphabet */
  ipa: string;
  noun: string;
  definition?: string;
  kicker: string;
  range: string;
  className?: string;
}) {
  return (
    <div data-kind="mut" className={`rs-tile rs-tint @container flex flex-col items-center justify-center p-8 text-center ${className}`}>
      <p className="rs-eyebrow text-[max(0.6875rem,2.6cqw)]">{kicker}</p>
      <Wordmark title="Bonne Saison" className="mt-[6cqw] h-auto w-[72cqw] max-w-full" />
      <p className="rs-eyebrow mt-[6cqw] text-[max(0.6875rem,2.6cqw)]">{range}</p>
      <div className="mt-[10cqw] max-w-[30ch]">
        <p className="text-[1.25rem] leading-snug" lang="fr-fonipa">{ipa}</p>
        <p className="mt-2 text-[0.9375rem] text-[var(--rs-ink-soft)]">{noun}</p>
        {definition && <p className="text-[0.9375rem] text-[var(--rs-ink-soft)]">{definition}</p>}
      </div>
    </div>
  );
}
