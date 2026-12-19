/**
 * Stands in for a story photo until one is uploaded: the wordmark on a flat tile, and the name's
 * meaning underneath as a dictionary entry.
 */
export default function LabelArt({
  noun,
  definition,
  kicker,
  range,
  className = "",
}: {
  noun: string;
  definition?: string;
  kicker: string;
  range: string;
  className?: string;
}) {
  return (
    <div className={`rs-tile @container flex flex-col items-center justify-center p-8 text-center ${className}`}>
      <p className="rs-eyebrow text-[max(0.6875rem,2.6cqw)]">{kicker}</p>
      <p className="rs-display mt-[4cqw] text-[max(2.25rem,12cqw)] leading-[0.95]">
        Récolte
        <br />
        de Saison
      </p>
      <p className="rs-eyebrow mt-[4cqw] text-[max(0.6875rem,2.6cqw)]">{range}</p>
      <div className="mt-[10cqw] max-w-[30ch]">
        <p className="text-[0.75rem] font-medium uppercase tracking-[0.1em]">{noun}</p>
        {definition && <p className="mt-2 text-[0.9375rem] text-[var(--rs-ink-soft)]">{definition}</p>}
      </div>
    </div>
  );
}
