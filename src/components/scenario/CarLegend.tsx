import type { SceneCar } from "../../types.ts";
import { useT } from "../../i18n/useT.ts";

/** Under the scene: "A: с юга, налево" for every car, from the data (design tpl-l227). */
function useCarDescription() {
  const { t } = useT();
  return (car: SceneCar) => `${t(`car.from.${car.from}`)}, ${t(`car.turn.${car.turn}`)}`;
}

export default function CarLegend({ cars }: { cars: SceneCar[] }) {
  const describe = useCarDescription();
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-body-sm text-light-on-surface-variant">
      {cars.map((car) => (
        <span key={car.id}>
          <strong className="font-mono text-light-on-surface">{car.label}:</strong> {describe(car)}
        </span>
      ))}
    </div>
  );
}
