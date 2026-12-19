/**
 * The Récolte de Saison mark: a heavy italic "R" in cream on a brick-red disc, the same as the
 * favicon (public/recolte-icon.svg). Used where the full name does not fit: the basket, the 404.
 * No hooks: works on the server and in the basket drawer alike.
 */
export default function Logo({
  color = "#8b2c27",
  className,
  title = "Récolte de Saison",
}: {
  /** The disc's colour. Brick red unless a muted one is wanted, as in the empty basket. */
  color?: string;
  className?: string;
  /** Empty when the mark is decoration next to a name that already says it */
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`rs-logo ${className ?? ""}`}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      <circle cx="32" cy="32" r="32" fill={color} />
      <text
        x="31"
        y="44"
        textAnchor="middle"
        fontFamily="Inter, 'Helvetica Neue', Arial, sans-serif"
        fontStyle="italic"
        fontWeight="700"
        fontSize="34"
        fill="#f2eee3"
      >
        R
      </text>
    </svg>
  );
}
