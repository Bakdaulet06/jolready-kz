// Vehicle kinds, registered once. Lesson / Almaty scenes (SceneRenderer) and the constructor canvas
// (constructor/render/registry.ts) both draw vehicles through this table, so a new kind is added here
// (+ its size in geometry.ts VEHICLE_SIZE) and shows up everywhere.
import type { ComponentType } from "react";
import type { VehicleKind } from "../../../types.ts";
import Car from "../Car.tsx";
import { VEHICLE_SIZE } from "../geometry.ts";
import BusBody from "./BusBody.tsx";
import ScooterBody from "./ScooterBody.tsx";
import type { VehicleBodyProps } from "./VehicleFrame.tsx";

export type VehicleKindDef = {
  Body: ComponentType<VehicleBodyProps>;
  length: number;
  width: number;
  /** i18n key for the accessible name, with {label}. */
  ariaKey: string;
};

export const VEHICLE_KINDS: Record<VehicleKind, VehicleKindDef> = {
  car: { Body: Car, ...VEHICLE_SIZE.car, ariaKey: "scenario.carLabel" },
  bus: { Body: BusBody, ...VEHICLE_SIZE.bus, ariaKey: "scenario.busLabel" },
  scooter: { Body: ScooterBody, ...VEHICLE_SIZE.scooter, ariaKey: "scenario.scooterLabel" },
};

export const vehicleKind = (kind: VehicleKind | undefined): VehicleKindDef => VEHICLE_KINDS[kind ?? "car"];
