import type { RefSign } from "../../types.ts";

/** A sign's picture from public/signs; signs without a file show their number on a plain tile. */
export default function SignImage({ sign, className = "w-12 h-12" }: { sign: RefSign; className?: string }) {
  if (sign.image) {
    return <img src={`${import.meta.env.BASE_URL}signs/${sign.image}`} alt="" aria-hidden="true" className={`${className} shrink-0 object-contain`} />;
  }
  return (
    <span
      aria-hidden="true"
      className={`${className} shrink-0 rounded border border-light-outline-variant bg-light-surface-container-low font-mono text-label-sm text-light-on-surface-variant flex items-center justify-center`}
    >
      {sign.number}
    </span>
  );
}
