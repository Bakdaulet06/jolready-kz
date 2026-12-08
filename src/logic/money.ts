// Fines are stored in МРП only; tenge are always computed from this one constant.

/** 1 МРП in tenge (2026). The only place this number lives. */
export const MRP_KZT = 4325;

const NBSP = " ";

export function mrpToKzt(mrp: number): number {
  return mrp * MRP_KZT;
}

/** "43 250" — digits grouped by three with a non-breaking space (as in the design). */
export function formatNumber(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}

/** "43 250 ₸" for an amount in МРП. */
export function formatKzt(mrp: number): string {
  return `${formatNumber(mrpToKzt(mrp))}${NBSP}₸`;
}
