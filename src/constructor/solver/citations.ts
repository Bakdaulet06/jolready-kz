// ALL rule citations and reason texts of the solver, in one place.
// Rule numbers are PLACEHOLDERS (sample: true) until the content team checks them against Приказ МВД РК № 534.
// `refId` / `signRefId` must exist in src/data/ref/*.json (checked by citations.test.ts).
import type { L10n } from "../../types.ts";
import type { Citation } from "./types.ts";

export const CITATIONS = {
  emergency: { rule: "SAMPLE п. 3.2", sample: true },
  lightSignal: { rule: "SAMPLE п. 6.2", refId: "rule-6.2", sample: true },
  lightArrow: { rule: "SAMPLE п. 13.6", refId: "rule-6.2", sample: true },
  prioritySigns: { rule: "SAMPLE п. 13.9", refId: "rule-13.9", signRefId: "sign-2.4", sample: true },
  equalRightHand: { rule: "SAMPLE п. 13.12", refId: "rule-13.12", sample: true },
  mainRoadRightHand: { rule: "SAMPLE п. 13.10", refId: "rule-13.12", signRefId: "sign-2.1", sample: true },
  leftTurnLight: { rule: "SAMPLE п. 13.5", refId: "rule-13.5", sample: true },
  leftTurnUnregulated: { rule: "SAMPLE п. 13.13", refId: "rule-13.12", sample: true },
  pedestrianCrosswalk: { rule: "SAMPLE п. 14.1", refId: "rule-14.1", sample: true },
  pedestrianTurning: { rule: "SAMPLE п. 13.1", refId: "rule-14.1", sample: true },
} satisfies Record<string, Citation>;

/** Sign shown next to a priority-sign decision: the sign at the yielding vehicle's approach. */
export const SIGN_REF = { main: "sign-2.1", yield: "sign-2.4", stop: "sign-2.5" } as const;

type Pair = (y: L10n, w: L10n) => { yielder: L10n; winner: L10n };
const pair = (yielder: (y: L10n, w: L10n) => L10n, winner: (y: L10n, w: L10n) => L10n): Pair => (y, w) => ({ yielder: yielder(y, w), winner: winner(y, w) });

/** Reason texts. `y` = the one who yields, `w` = the one who goes first. */
export const TEXTS = {
  emergency: pair(
    (y, w) => ({ ru: `${y.ru} уступает ${w.ru}: у спецмашины включены маячок и сирена.`, kz: `${y.kz} ${w.kz} көлігіне жол береді: арнайы көліктің жарқылдағышы мен сиренасы қосулы.` }),
    (y, w) => ({ ru: `${w.ru} — спецмашина с сиреной, проезжает раньше ${y.ru}.`, kz: `${w.kz} — сиренасы бар арнайы көлік, ${y.kz} көлігінен бұрын өтеді.` }),
  ),
  lightArrow: pair(
    (y, w) => ({ ru: `${y.ru} едет по дополнительной стрелке и уступает ${w.ru}, которому горит зелёный.`, kz: `${y.kz} қосымша көрсеткімен жүреді және жасыл жанып тұрған ${w.kz} көлігіне жол береді.` }),
    (y, w) => ({ ru: `${w.ru} едет на зелёный, ${y.ru} по стрелке его пропускает.`, kz: `${w.kz} жасылмен жүреді, ${y.kz} көрсеткімен оны өткізеді.` }),
  ),
  prioritySigns: pair(
    (y, w) => ({ ru: `${y.ru} на второстепенной дороге и уступает ${w.ru}, который едет по главной.`, kz: `${y.kz} қосалқы жолда және басты жолмен жүретін ${w.kz} көлігіне жол береді.` }),
    (y, w) => ({ ru: `${w.ru} едет по главной дороге и проезжает раньше ${y.ru}.`, kz: `${w.kz} басты жолмен жүреді және ${y.kz} көлігінен бұрын өтеді.` }),
  ),
  equalRightHand: pair(
    (y, w) => ({ ru: `${y.ru} уступает ${w.ru}: помеха справа.`, kz: `${y.kz} ${w.kz} көлігіне жол береді: оң жақтан кедергі.` }),
    (y, w) => ({ ru: `У ${y.ru} ${w.ru} справа, поэтому ${w.ru} едет раньше.`, kz: `${w.kz} ${y.kz} көлігінің оң жағында, сондықтан ${w.kz} бұрын өтеді.` }),
  ),
  mainRoadRightHand: pair(
    (y, w) => ({ ru: `${y.ru} и ${w.ru} оба на главной дороге; ${y.ru} уступает: ${w.ru} справа.`, kz: `${y.kz} мен ${w.kz} екеуі де басты жолда; ${y.kz} жол береді: ${w.kz} оң жақта.` }),
    (y, w) => ({ ru: `${w.ru} и ${y.ru} оба на главной; ${w.ru} справа от ${y.ru} и едет раньше.`, kz: `${w.kz} мен ${y.kz} екеуі де басты жолда; ${w.kz} ${y.kz} көлігінің оң жағында және бұрын өтеді.` }),
  ),
  leftTurn: pair(
    (y, w) => ({ ru: `${y.ru} поворачивает налево (или разворачивается) и уступает встречному ${w.ru}.`, kz: `${y.kz} солға бұрылады (немесе кері бұрылады) және қарсы келе жатқан ${w.kz} көлігіне жол береді.` }),
    (y, w) => ({ ru: `${w.ru} едет прямо или направо — встречный ${y.ru} с поворотом налево его пропускает.`, kz: `${w.kz} тура немесе оңға жүреді — солға бұрылатын қарсы ${y.kz} оны өткізеді.` }),
  ),
  pedestrianTurning: pair(
    (y) => ({ ru: `${y.ru} поворачивает и пропускает пешехода на переходе, на который въезжает.`, kz: `${y.kz} бұрылады және өзі кіретін өткелдегі жаяу жүргіншіні өткізеді.` }),
    (y) => ({ ru: `Пешеход уже на переходе — ${y.ru} при повороте его пропускает.`, kz: `Жаяу жүргінші өткелде тұр — ${y.kz} бұрылғанда оны өткізеді.` }),
  ),
  pedestrianCrosswalk: pair(
    (y) => ({ ru: `${y.ru} пропускает пешехода на переходе.`, kz: `${y.kz} өткелдегі жаяу жүргіншіні өткізеді.` }),
    (y) => ({ ru: `Пешеход на переходе — ${y.ru} его пропускает.`, kz: `Жаяу жүргінші өткелде — ${y.kz} оны өткізеді.` }),
  ),
};

export const WAIT_TEXTS = {
  vehicleRed: (n: L10n): L10n => ({ ru: `${n.ru} стоит: ему горит запрещающий сигнал.`, kz: `${n.kz} тұр: оған тыйым салатын сигнал жанып тұр.` }),
  pedestrianRed: (): L10n => ({ ru: "Пешеход ждёт: машинам на этом въезде горит зелёный.", kz: "Жаяу жүргінші күтеді: бұл кіреберістегі көліктерге жасыл жанып тұр." }),
};

export const FREE_TEXT = (n: L10n): L10n => ({ ru: `${n.ru} ни с кем не пересекается.`, kz: `${n.kz} ешкіммен қиылыспайды.` });

export const MESSAGES = {
  deadlockRightHand: {
    title: { ru: "Тупик: помеха справа у всех", kz: "Тұйық: барлығына оң жақтан кедергі" },
    message: { ru: "Каждому мешает машина справа. По правилам водители договариваются между собой.", kz: "Әркімге оң жақтағы көлік кедергі. Ереже бойынша жүргізушілер өзара келіседі." },
    hint: { ru: "Уберите одну машину или добавьте знак «Главная дорога» на один из въездов.", kz: "Бір көлікті алып тастаңыз не бір кіреберіске «Басты жол» белгісін қойыңыз." },
  },
  deadlock: {
    title: { ru: "Тупик: все уступают друг другу", kz: "Тұйық: барлығы бір-біріне жол береді" },
    message: { ru: "Участники по кругу ждут друг друга — правила не дают первого.", kz: "Қатысушылар бір-бірін шеңбер бойымен күтеді — ережелер біріншісін анықтамайды." },
    hint: { ru: "Уберите одного участника или поставьте знаки приоритета.", kz: "Бір қатысушыны алып тастаңыз не басымдық белгілерін қойыңыз." },
  },
  unsupportedTitle: { ru: "Эту ситуацию пока не можем решить", kz: "Бұл жағдайды әзірге шеше алмаймыз" },
  twoSirens: (a: L10n, b: L10n) => ({
    message: { ru: `${a.ru} и ${b.ru} — обе спецмашины с сиреной, и их пути пересекаются.`, kz: `${a.kz} мен ${b.kz} — екеуі де сиренасы бар арнайы көлік, жолдары қиылысады.` },
    hint: { ru: "Выключите сирену у одной из машин.", kz: "Бір көліктің сиренасын өшіріңіз." },
  }),
  busOrScooter: {
    message: { ru: "Автобус и самокат пока решаются только в уроках и разделе «Алматы».", kz: "Автобус пен самокат әзірге тек сабақтарда және «Алматы» бөлімінде шешіледі." },
    hint: { ru: "Замените их обычными машинами.", kz: "Оларды кәдімгі көліктермен ауыстырыңыз." },
  },
  noRule: (a: L10n, b: L10n) => ({
    message: { ru: `Правила конструктора не решают, кто уступает: ${a.ru} или ${b.ru}.`, kz: `Конструктор ережелері кім жол беретінін шешпейді: ${a.kz} әлде ${b.kz}.` },
    hint: { ru: "Измените манёвр одного из них или регулирование въезда.", kz: "Біреуінің маневрін не кіреберістің реттелуін өзгертіңіз." },
  }),
};
