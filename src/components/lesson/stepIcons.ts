import type { Step } from "../../types.ts";

/** Stage-bar icon per step type, as in the design (tpl-l221 … tpl-l228). */
export const STEP_ICONS: Record<Step["type"], string> = {
  theory: "menu_book",
  truefalse: "rule",
  signMatch: "link",
  mcq: "quiz",
  spotViolator: "crisis_alert",
  fine: "payments",
  scenario: "location_on",
  finalRound: "bolt",
};
