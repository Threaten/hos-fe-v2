import Link from "next/link";
import { categoryOf, type RecolteProduct } from "../_lib/data";
import { inSeason, vnd } from "../_lib/format";
import { dict } from "../_lib/dict";
import { href, type Lang } from "../_lib/i18n";
import { cartItem, coverOf } from "../_lib/product";
import { QuickAdd } from "./AddToCart";

/**
 * The product's picture: its first photo from the CMS, or until there is one, the Bonne Saison
 * wordmark on the ground of its kind (recolte.css, .rs-tint). Sized to the frame.
 */
export function ProductVisual({ product, className = "", priority }: { product: RecolteProduct; className?: string; priority?: boolean }) {
  const cover = coverOf(product);
  return (
    <div
      className={`rs-tile @container grid place-items-center ${cover ? "" : "rs-tint"} ${className}`}
      data-kind={cover ? undefined : categoryOf(product)?.slug}
      role={cover ? undefined : "img"}
      aria-label={cover ? undefined : product.name}
    >
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt={product.name} className="absolute inset-0 h-full w-full object-cover" loading={priority ? "eager" : "lazy"} />
      ) : (
        <span aria-hidden className="rs-mark" />
      )}
    </div>
  );
}

/**
 * A product on the shelf: its picture with one small note on it (sold out, few left, a badge or
 * in season), then the name, the size, the price and a small add button. The price sits on the
 * card's last line, so prices line up across a row however long the names are.
 */
export default function ProductCard({ product, lang, shopOpen, priority }: { product: RecolteProduct; lang: Lang; shopOpen: boolean; priority?: boolean }) {
  const t = dict(lang);
  const url = href(lang, `/san-pham/${product.slug}`);
  const soldOut = product.stock === "out";
  // jams and sauces without a photo sit on a dark ground (recolte.css), so their note is cream
  const onDark = !coverOf(product) && ["mut", "xot"].includes(categoryOf(product)?.slug ?? "");
  const badge = (product.badges ?? [])[0];
  const note = !shopOpen
    ? t.comingSoon.tag
    : soldOut
    ? t.stock.out
    : product.stock && product.stock !== "in" && t.stock[product.stock]
      ? t.stock[product.stock]
      : badge
        ? t.badge[badge]
        : inSeason(product.season)
          ? t.product.inSeason
          : null;
  return (
    <article className="group flex flex-col">
      <Link href={url} className="relative block overflow-hidden" aria-label={product.name}>
        <ProductVisual product={product} className={`aspect-[4/5] ${soldOut ? "opacity-60" : ""}`} priority={priority} />
        {note && (
          <span
            className={`absolute left-2.5 top-2.5 rounded-full sm:left-3 sm:top-3 px-2.5 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.08em] ${
              !soldOut && !onDark ? "bg-[var(--rs-red)] text-[var(--rs-on-red)]" : "bg-[var(--rs-paper)] text-[var(--rs-red)]"
            }`}
          >
            {note}
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col pt-4">
        {categoryOf(product)?.name && <p className="mb-1.5 text-[0.6875rem] font-medium uppercase tracking-[0.1em] text-[var(--rs-ink-faint)]">{categoryOf(product)!.name}</p>}
        <h3 className="rs-display text-[1.125rem] leading-tight sm:text-[1.3125rem]">
          <Link href={url} className="decoration-2 underline-offset-4 hover:underline">
            {product.name}
          </Link>
        </h3>
        {product.size && <p className="mt-1.5 text-[0.8125rem] leading-snug text-[var(--rs-ink-faint)]">{product.size}</p>}
        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
          <p className="min-w-0 leading-tight tabular-nums">
            <span className="whitespace-nowrap text-[1rem] font-semibold">{vnd(product.price, lang)}</span>
            {product.comparePrice && product.comparePrice > product.price && (
              <s className="ml-2 inline-block whitespace-nowrap text-[0.8125rem] text-[var(--rs-ink-faint)]">{vnd(product.comparePrice, lang)}</s>
            )}
          </p>
          <QuickAdd item={cartItem(product)} soldOut={soldOut} />
        </div>
      </div>
    </article>
  );
}

/** The grid every shelf uses: two across on phones, three or four on wider screens */
export function ProductGrid({ products, lang, shopOpen, className = "" }: { products: RecolteProduct[]; lang: Lang; shopOpen: boolean; className?: string }) {
  return (
    <div className={`grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 sm:gap-y-12 md:grid-cols-3 lg:grid-cols-4 ${className}`}>
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} lang={lang} shopOpen={shopOpen} priority={i < 4} />
      ))}
    </div>
  );
}
