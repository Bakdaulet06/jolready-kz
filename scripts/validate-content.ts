// npm run validate — checks every content file (src/data/**) against the templates' shape.
// Run after every content import. Exit code 1 when there are errors; warnings don't fail.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { validateContent, type Issue } from "../src/logic/validateContent.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const data = join(root, "src", "data");

function read(file: string): unknown {
  const path = join(data, file);
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    console.error(`✖ ${file}: cannot read or parse JSON — ${(e as Error).message}`);
    process.exit(1);
  }
}

const signsDir = join(root, "public", "signs");
const issues = validateContent({
  course: read("course.json"),
  scenarios: read("scenarios.json"),
  ref: {
    signs: read("ref/signs.json"),
    markings: read("ref/markings.json"),
    signals: read("ref/signals.json"),
    rules: read("ref/rules.json"),
    fines: read("ref/fines.json"),
    terms: read("ref/terms.json"),
    dtp: read("ref/dtp.json"),
  },
  almaty: {
    cityStats: read("almaty/cityStats.json"),
    hotspots: read("almaty/hotspots.json"),
    scenarios: read("almaty/scenarios.json"),
    scooterTasks: read("almaty/scooterTasks.json"),
    scooterRules: read("almaty/scooterRules.json"),
    sus: read("almaty/sus.json"),
  },
  signImages: existsSync(signsDir) ? readdirSync(signsDir) : [],
});

const print = (list: Issue[], mark: string) => list.forEach((i) => console.log(`${mark} ${i.where}: ${i.message}`));
const errors = issues.filter((i) => i.level === "error");
const warnings = issues.filter((i) => i.level === "warning");
print(errors, "✖");
print(warnings, "⚠");
console.log(`\n${errors.length} error(s), ${warnings.length} warning(s).`);
process.exit(errors.length ? 1 : 0);
