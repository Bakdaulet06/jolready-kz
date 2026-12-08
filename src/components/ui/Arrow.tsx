/** "→" after mono text: drawn in the body font, because JetBrains Mono renders the arrow as a dash. */
export default function Arrow() {
  return (
    <span className="font-body" aria-hidden="true">
      {" →"}
    </span>
  );
}
