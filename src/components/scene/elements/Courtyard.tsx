import type { Scene, SceneCourtyard } from "../../../types.ts";
import { approachPoint, courtyardRect, roadFor, roadWidth, COURTYARD_W } from "../geometry.ts";
import { SCENE } from "../palette.ts";

/** Driveway out of a courtyard: a short stub of road through the roadside, with a dashed line where it meets the road. */
export default function Courtyard({ scene, cy }: { scene: Scene; cy: SceneCourtyard }) {
  const r = courtyardRect(scene, cy);
  const half = roadWidth(roadFor(scene, cy.at)) / 2;
  const a = approachPoint(scene, cy.at, cy.along - COURTYARD_W / 2, half);
  const b = approachPoint(scene, cy.at, cy.along + COURTYARD_W / 2, half);
  return (
    <g aria-hidden pointerEvents="none">
      <rect {...r} fill={SCENE.road} opacity={0.85} />
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={SCENE.marking} strokeWidth={2} strokeDasharray="5 4" />
    </g>
  );
}
