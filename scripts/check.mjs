// Runs every published solution and every code sample in the articles through the real engine.
import { readFileSync, readdirSync } from "node:fs";
import { CHALLENGES, LESSONS, EXAMPLES, checkChallenge, runSync } from "../src/lib/engine.js";
import { SOLUTIONS, IDEAS } from "../src/lib/notes.js";

let bad = 0;
const fail = m => { bad++; console.error("FAIL", m); };
if (SOLUTIONS.length !== CHALLENGES.length || IDEAS.length !== CHALLENGES.length) fail("notes length mismatch");
CHALLENGES.forEach((c, i) => { const r = checkChallenge(SOLUTIONS[i], c); if (!r.ok) fail(`challenge ${i + 1} ${c.title}: ${r.message}`); });
for (const [k, [, code]] of Object.entries(LESSONS)) { try { runSync(code, []); } catch (e) { fail(`lesson ${k}: ${e.message}`); } }
for (const [k, code] of Object.entries(EXAMPLES)) { try { runSync(code, ["7", "Asha"]); } catch (e) { fail(`example ${k}: ${e.message}`); } }
const dir = new URL("../src/content/learn/", import.meta.url);
let samples = 0;
for (const f of readdirSync(dir)) {
  const md = readFileSync(new URL(f, dir), "utf8");
  for (const m of md.matchAll(/```text\n([\s\S]*?)```/g)) {
    samples++;
    try { runSync(m[1], ["5", "3", "8", "2", "9", "4", "6", "1"], 20000); } catch (e) { fail(`${f}: ${e.message}\n${m[1]}`); }
  }
}
console.log(`checked ${SOLUTIONS.length} solutions, ${Object.keys(LESSONS).length} lessons, ${samples} article samples`);
process.exit(bad ? 1 : 0);
