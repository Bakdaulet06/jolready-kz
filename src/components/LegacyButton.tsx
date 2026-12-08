import type { ButtonHTMLAttributes } from "react";
import { Link } from "react-router-dom";

type Variant = "main" | "accent" | "line";

const VARIANTS: Record<Variant, string> = {
  main: "bg-ink text-white",
  accent: "bg-accent text-ink",
  line: "border border-line text-ink hover:border-ink",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  full?: boolean;
  /** Renders a router link styled as a button. */
  to?: string;
};

export default function Button({ variant = "main", full, to, className = "", type = "button", children, ...rest }: Props) {
  const cls = [
    "inline-flex items-center justify-center gap-2 h-11 px-[18px] rounded-box font-semibold text-[15px] whitespace-nowrap",
    "disabled:opacity-40 disabled:cursor-not-allowed",
    VARIANTS[variant],
    full ? "w-full" : "",
    className,
  ].join(" ");

  if (to) {
    return (
      <Link to={to} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} className={cls} {...rest}>
      {children}
    </button>
  );
}
