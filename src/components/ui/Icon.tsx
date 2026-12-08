type Props = {
  /** Material Symbols Outlined ligature name, e.g. "school". */
  name: string;
  /** Pixel size, as in the design (`text-[20px]`). */
  size?: number;
  className?: string;
};

/** Decorative Material Symbols icon. Always aria-hidden: the text next to it carries the meaning. */
export default function Icon({ name, size = 20, className = "" }: Props) {
  return (
    <span className={`material-symbols-outlined ${className}`} style={{ fontSize: size }} aria-hidden="true">
      {name}
    </span>
  );
}
