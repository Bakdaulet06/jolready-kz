import type { ButtonHTMLAttributes } from "react";
import { Link } from "react-router-dom";

type Variant = "primary" | "secondary";
type Size = "md" | "lg";

const BASE =
  "inline-flex items-center justify-center gap-1.5 rounded border font-label whitespace-nowrap transition-colors duration-state-change disabled:opacity-40 disabled:cursor-not-allowed";
const VARIANTS: Record<Variant, string> = {
  primary: "bg-warning-container border-warning text-on-warning-container hover:bg-warning hover:text-on-warning",
  secondary: "border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low",
};
const SIZES: Record<Size, string> = {
  md: "px-4 py-2 text-label-md",
  lg: "px-5 py-2.5 text-label-lg",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  /** Renders a router link styled as the button. */
  to?: string;
};

/** The design's two buttons: primary (accent, "Продолжить") and secondary (outline, "← Назад"). */
export default function Button({ variant = "primary", size = "lg", to, className = "", type = "button", children, ...rest }: Props) {
  const cls = `${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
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
