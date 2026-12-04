/**
 * The menu as text, by category (the "Text" tab of the Menu page): what guests
 * on a slow connection, search engines and screen readers read.
 * From the branch's "Menu as text" field: "## Section" lines start a section, other lines
 * are "Name | short description | price" (description and price optional).
 * A heart (♥ or ❤) in the name marks a most-loved dish, as the hearts on the printed menu do.
 * Prices are in thousands of đồng, as on the printed menu: "165" shows as "165.000".
 * A line starting with "> " is a note for the whole menu, shown above the dishes
 * ("> Prices do not include 8% VAT").
 */
type Item = { name: string; description?: string; price?: string; loved: boolean };
type Section = { title?: string; items: Item[] };

const HEART = /\s*[♥❤♡💙]️?\s*/gu;

/** "165" → "165.000", "110 / 180" → "110.000 / 180.000"; "115.000" and "1.250.000" stay as they are */
function formatPrice(price: string): string {
  return price.replace(/(?<![\d.,])(\d{1,3})(?![\d.,])/g, "$1.000");
}

function parse(text: string): { sections: Section[]; notes: string[] } {
  const sections: Section[] = [];
  const notes: string[] = [];
  let current: Section = { items: [] };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const note = line.match(/^>\s*(.+)$/);
    if (note) {
      notes.push(note[1].trim());
      continue;
    }
    const heading = line.match(/^#{1,3}\s+(.+)$/);
    if (heading) {
      if (current.title || current.items.length) sections.push(current);
      current = { title: heading[1].trim(), items: [] };
      continue;
    }
    const [rawName, description, price] = line.replace(/^[-•*]\s*/, "").split("|").map((part) => part.trim());
    const loved = HEART.test(rawName ?? "");
    HEART.lastIndex = 0;
    const name = (rawName ?? "").replace(HEART, " ").trim();
    if (name)
      current.items.push({
        name,
        description: description || undefined,
        price: price ? formatPrice(price) : undefined,
        loved,
      });
  }
  if (current.title || current.items.length) sections.push(current);
  return { sections, notes };
}

function Heart({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`inline-block w-[0.9em] h-[0.9em] ${className}`} style={{ color: "var(--pen)" }}>
      <path
        fill="currentColor"
        d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.1 4.3 2.6h2c.7-1.5 2.2-2.6 4.3-2.6 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z"
      />
    </svg>
  );
}

export default function MenuText({ text, tenantName }: { text?: string | null; tenantName: string }) {
  const { sections, notes } = text ? parse(text) : { sections: [], notes: [] };
  if (!sections.length) return null;

  const anchor = (i: number) => `menu-category-${i + 1}`;
  const titled = sections.map((section, i) => ({ ...section, i })).filter((s) => s.title);
  const anyLoved = sections.some((s) => s.items.some((item) => item.loved));

  return (
    <section className="hs-shell pt-8 md:pt-10" aria-labelledby="menu-text-heading">
      <h2 id="menu-text-heading" className="hs-label mb-6 lg:mb-0">
        <span className="hs-rail-sticky block">On the menu</span>
      </h2>
      <div className="hs-main flex flex-col gap-10">
        {/* Jump to a category */}
        {titled.length > 1 && (
          <nav aria-label="Menu categories">
            <ul className="flex flex-wrap gap-2">
              {titled.map((section) => (
                <li key={anchor(section.i)}>
                  <a href={`#${anchor(section.i)}`} className="hs-chip hover:opacity-60 transition-opacity">
                    {section.title}
                    <span className="hs-count" aria-label={`${section.items.length} dishes`}>
                      {section.items.length}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {(anyLoved || notes.length > 0) && (
          <div className="flex flex-col gap-1.5 -mt-4">
            {anyLoved && (
              <p className="hs-label flex items-center gap-2" style={{ color: "var(--ink-soft)" }}>
                <Heart /> Most loved
              </p>
            )}
            {notes.map((note, i) => (
              <p key={i} className="hs-label" style={{ color: "var(--ink-soft)" }}>
                {note}
              </p>
            ))}
          </div>
        )}
        {sections.map((section, i) => (
          <div key={`${section.title ?? "menu"}-${i}`} id={anchor(i)} className="scroll-mt-[calc(var(--site-header-h,0px)+24px)]">
            {section.title && (
              <h3 className="hs-title mb-5" style={{ color: "var(--pen)" }}>
                {section.title}
              </h3>
            )}
            <ul className="flex flex-col gap-4 max-w-[720px]" aria-label={section.title ?? `${tenantName} menu`}>
              {section.items.map((item, j) => (
                <li key={`${item.name}-${j}`} className="border-b pb-4" style={{ borderColor: "var(--line)" }}>
                  <div className="flex items-baseline justify-between gap-6">
                    <span className="text-[1.125rem] font-medium">
                      {item.name}
                      {item.loved && (
                        <>
                          <Heart className="ml-2 align-[-0.05em]" />
                          <span className="sr-only"> (most loved)</span>
                        </>
                      )}
                    </span>
                    {item.price && <span className="shrink-0 tabular-nums">{item.price}</span>}
                  </div>
                  {item.description && <p className="mt-1 opacity-80 leading-snug">{item.description}</p>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
