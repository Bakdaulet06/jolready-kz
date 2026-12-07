import type { HTMLAttributes } from "react";

type Props = HTMLAttributes<HTMLDivElement> & { soft?: boolean };

/** Bordered container. `soft` = filled with the soft grey instead of a border. */
export default function Box({ soft, className = "", ...rest }: Props) {
  const look = soft ? "bg-soft border-soft" : "border-line";
  return <div className={`border rounded-box p-5 ${look} ${className}`} {...rest} />;
}
