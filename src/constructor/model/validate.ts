// Checks a scene before solving. Every problem is a calm message + a hint (design: «Особые случаи»),
// never a red error. `highlight` = participant ids and/or "approach:X" for the editor to mark.
import type { L10n } from "../../types.ts";
import {
  closedSide,
  controlAt,
  exitOf,
  hasCrosswalk,
  isAdjacent,
  lanesAt,
  presentApproaches,
  signClasses,
  vehicles,
  pedestrians,
  type Approach,
  type ConstructorScene,
} from "./scene.ts";

export type ProblemCode =
  | "duplicateId"
  | "badLabel"
  | "sameLane"
  | "laneOutOfRange"
  | "wrongLane"
  | "closedSide"
  | "partialLights"
  | "crossingGreens"
  | "allMain"
  | "noMain"
  | "badMainDirection"
  | "signConflict"
  | "noCrosswalk"
  | "tooFewVehicles"
  | "manyMe";

export type Problem = { code: ProblemCode; message: L10n; hint: L10n; highlight: string[] };

export const SIDE_NAME: Record<Approach, L10n> = {
  N: { ru: "Север", kz: "Солтүстік" },
  S: { ru: "Юг", kz: "Оңтүстік" },
  W: { ru: "Запад", kz: "Батыс" },
  E: { ru: "Восток", kz: "Шығыс" },
};

/** Ids and labels: letters, digits, "_" or "-", up to 16 characters (keeps share links parseable). */
export const ID_PATTERN = /^[\p{L}\p{N}_-]{1,16}$/u;

const at = (a: Approach) => `approach:${a}`;
const sides = (list: Approach[]): L10n => ({
  ru: list.map((a) => SIDE_NAME[a].ru).join(", "),
  kz: list.map((a) => SIDE_NAME[a].kz).join(", "),
});

export function validate(scene: ConstructorScene): Problem[] {
  const problems: Problem[] = [];
  const add = (code: ProblemCode, message: L10n, hint: L10n, highlight: string[]) => problems.push({ code, message, hint, highlight });

  const present = presentApproaches(scene.layout);
  const closed = closedSide(scene.layout);
  const cars = vehicles(scene);

  // ids and labels
  const seen = new Set<string>();
  for (const p of scene.participants) {
    if (seen.has(p.id)) {
      add("duplicateId", { ru: `Два участника с одинаковым именем «${p.id}».`, kz: `Екі қатысушының аты бірдей: «${p.id}».` }, { ru: "Переименуйте одного из них.", kz: "Біреуінің атын өзгертіңіз." }, [p.id]);
    }
    seen.add(p.id);
    const bad = !ID_PATTERN.test(p.id) || (p.kind !== "pedestrian" && !ID_PATTERN.test(p.label));
    if (bad) {
      add("badLabel", { ru: "Обозначение участника должно быть короткими буквами или цифрами.", kz: "Қатысушының белгісі қысқа әріптер не сандар болуы керек." }, { ru: "Выберите букву A–F.", kz: "A–F әрпін таңдаңыз." }, [p.id]);
    }
  }

  // closed side of a T junction
  if (closed) {
    for (const v of cars) {
      if (v.from === closed || exitOf(v.from, v.maneuver) === closed) {
        add("closedSide", { ru: `Машина ${v.label} едет туда, где нет дороги.`, kz: `${v.label} көлігі жол жоқ жаққа жүріп келеді.` }, { ru: "Измените направление или манёвр машины.", kz: "Көліктің бағытын не маневрін өзгертіңіз." }, [v.id, at(closed)]);
      }
    }
  }

  // lanes
  const byLane = new Map<string, string[]>();
  for (const v of cars) {
    const n = lanesAt(scene.layout, v.from);
    if (!Number.isInteger(v.lane) || v.lane < 1 || v.lane > n) {
      add("laneOutOfRange", { ru: `У въезда ${SIDE_NAME[v.from].ru} нет полосы ${v.lane} для машины ${v.label}.`, kz: `${SIDE_NAME[v.from].kz} кіреберісінде ${v.label} көлігі үшін ${v.lane}-жолақ жоқ.` }, { ru: "Выберите другую полосу или добавьте полос.", kz: "Басқа жолақты таңдаңыз не жолақ қосыңыз." }, [v.id]);
      continue;
    }
    const key = `${v.from}-${v.lane}`;
    byLane.set(key, [...(byLane.get(key) ?? []), v.id]);
    const turnsLeft = v.maneuver === "left" || v.maneuver === "uturn";
    if ((turnsLeft && v.lane !== 1) || (v.maneuver === "right" && v.lane !== n)) {
      add(
        "wrongLane",
        turnsLeft
          ? { ru: `Машина ${v.label} поворачивает не из крайней левой полосы.`, kz: `${v.label} көлігі сол жақ шеткі жолақтан бұрылмай тұр.` }
          : { ru: `Машина ${v.label} поворачивает направо не из крайней правой полосы.`, kz: `${v.label} көлігі оңға оң жақ шеткі жолақтан бұрылмай тұр.` },
        { ru: "Переставьте машину в нужную полосу.", kz: "Көлікті керекті жолаққа қойыңыз." },
        [v.id],
      );
    }
  }
  for (const ids of byLane.values()) {
    if (ids.length > 1) {
      const labels = ids.map((id) => cars.find((v) => v.id === id)!.label).join(", ");
      add("sameLane", { ru: `Машины ${labels} стоят в одной полосе.`, kz: `${labels} көліктері бір жолақта тұр.` }, { ru: "Разведите их по разным полосам или въездам.", kz: "Оларды әр түрлі жолаққа не кіреберіске қойыңыз." }, ids);
    }
  }

  // lights
  const lit = present.filter((a) => controlAt(scene, a).kind === "light");
  if (lit.length > 0 && lit.length < present.length) {
    const unlit = present.filter((a) => !lit.includes(a));
    add("partialLights", { ru: `Светофоры стоят не на всех въездах (нет: ${sides(unlit).ru}).`, kz: `Бағдаршамдар барлық кіреберісте емес (жоқ: ${sides(unlit).kz}).` }, { ru: "Поставьте светофор на каждый въезд или уберите все.", kz: "Әр кіреберіске бағдаршам қойыңыз не бәрін алып тастаңыз." }, unlit.map(at));
  }
  const greens = lit.filter((a) => {
    const c = controlAt(scene, a);
    return c.kind === "light" && c.state === "green";
  });
  const crossing = greens.filter((a) => greens.some((b) => isAdjacent(a, b)));
  if (crossing.length > 0) {
    add("crossingGreens", { ru: "Зелёный горит сразу на пересекающихся направлениях.", kz: "Жасыл бір мезгілде қиылысатын бағыттарда жанып тұр." }, { ru: "Оставьте зелёный только на одной дороге, на другой — красный.", kz: "Жасылды тек бір жолда қалдырыңыз, екіншісінде — қызыл." }, crossing.map(at));
  }

  // signs (ignored when there are lights)
  if (lit.length === 0) {
    const classes = signClasses(scene);
    if (classes.kind === "problem") {
      const texts: Record<typeof classes.code, [L10n, L10n]> = {
        allMain: [
          { ru: "Знак «Главная дорога» стоит на всех въездах — приоритет определить нельзя.", kz: "«Басты жол» белгісі барлық кіреберісте тұр — басымдықты анықтау мүмкін емес." },
          { ru: "Замените знак на двух противоположных въездах на «Уступите дорогу».", kz: "Қарама-қарсы екі кіреберістегі белгіні «Жол беріңіз» белгісіне ауыстырыңыз." },
        ],
        noMain: [
          { ru: "«Уступите дорогу» стоит на всех въездах — главной дороги нет.", kz: "«Жол беріңіз» барлық кіреберісте тұр — басты жол жоқ." },
          { ru: "Поставьте «Главная дорога» на два въезда.", kz: "Екі кіреберіске «Басты жол» белгісін қойыңыз." },
        ],
        badMainDirection: [
          { ru: "Знаки «Главная дорога» показывают разное направление главной.", kz: "«Басты жол» белгілері басты жолдың әр түрлі бағытын көрсетеді." },
          { ru: "Табличка 7.13 должна соединять два въезда и включать въезд со знаком.", kz: "7.13 тақтайшасы екі кіреберісті қосып, белгі тұрған кіреберісті қамтуы керек." },
        ],
        signConflict: [
          { ru: `Въезд ${sides(classes.approaches).ru} на главной дороге, но там стоит «Уступите» или «Стоп».`, kz: `${sides(classes.approaches).kz} кіреберісі басты жолда, бірақ онда «Жол беріңіз» не «Тоқта» тұр.` },
          { ru: "Уберите лишний знак или измените направление главной.", kz: "Артық белгіні алып тастаңыз не басты жолдың бағытын өзгертіңіз." },
        ],
      };
      const [message, hint] = texts[classes.code];
      add(classes.code, message, hint, classes.approaches.map(at));
    }
  }

  // pedestrians
  for (const p of pedestrians(scene)) {
    if (!present.includes(p.crosswalk) || !hasCrosswalk(scene, p.crosswalk)) {
      add("noCrosswalk", { ru: `На въезде ${SIDE_NAME[p.crosswalk].ru} нет пешеходного перехода.`, kz: `${SIDE_NAME[p.crosswalk].kz} кіреберісінде жаяу жүргіншілер өткелі жоқ.` }, { ru: "Добавьте переход или переставьте пешехода.", kz: "Өткел қосыңыз не жаяу жүргіншіні басқа жерге қойыңыз." }, [p.id, at(p.crosswalk)]);
    }
  }

  // counts
  if (cars.length < 2) {
    add("tooFewVehicles", { ru: "Для порядка проезда нужно хотя бы две машины.", kz: "Өту реті үшін кемінде екі көлік керек." }, { ru: "Добавьте машину на любой въезд.", kz: "Кез келген кіреберіске көлік қосыңыз." }, []);
  }
  const me = cars.filter((v) => v.kind === "car" && v.isMe);
  if (me.length > 1) {
    add("manyMe", { ru: "Отмечено несколько машин «Это я».", kz: "Бірнеше көлік «Бұл мен» деп белгіленген." }, { ru: "Оставьте отметку только на одной машине.", kz: "Белгіні тек бір көлікте қалдырыңыз." }, me.map((v) => v.id));
  }

  return problems;
}
