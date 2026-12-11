import FreeMode from "../constructor/modes/FreeMode.tsx";

/**
 * Конструктор (design tpl-builder). `/builder` opens the editor in free mode; `?s=<encoded>` opens a shared scene,
 * `?preset=<id>` a preset. Solve, quiz and share screens come with their build-order items.
 */
export default function Builder() {
  return <FreeMode />;
}
