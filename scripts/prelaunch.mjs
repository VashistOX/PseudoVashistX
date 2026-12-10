// Run before going live: node scripts/prelaunch.mjs  (after `npm run build`)
// Fails if legal details are missing or the legal pages disagree with what the site really does.
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";
let bad = 0; const fail = m => { bad++; console.error("FAIL", m); }; const ok = m => console.log("ok  ", m);
const env = process.env;
for (const [k, why] of [["PUBLIC_CONTACT_EMAIL", "contact email"], ["PUBLIC_YOUTUBE_URL", "YouTube channel link"], ["SITE_URL", "real domain"]])
  env[k] ? ok(`${k} is set`) : fail(`${k} is not set (${why})`);
if (env.PUBLIC_YOUTUBE_URL && !/^https:\/\/(www\.)?youtube\.com\/(@|channel\/|c\/)/.test(env.PUBLIC_YOUTUBE_URL)) fail("PUBLIC_YOUTUBE_URL does not look like a YouTube channel URL");
const dist = new URL("../dist/", import.meta.url).pathname;
for (const p of ["privacy", "terms", "disclaimer", "about"]) existsSync(join(dist, p, "index.html")) ? ok(`/${p}/ built`) : fail(`/${p}/ missing`);
const walk = d => readdirSync(d).flatMap(f => { const q = join(d, f); return statSync(q).isDirectory() ? walk(q) : [q]; });
const files = walk(dist);
const html = files.filter(f => f.endsWith(".html"));
const home = readFileSync(join(dist, "index.html"), "utf8");
for (const l of ["/privacy/", "/terms/", "/disclaimer/", "/about/"]) home.includes(`href="${l}"`) ? ok(`footer links ${l}`) : fail(`footer missing ${l}`);
// Privacy claims must stay true: no analytics, no cookies, no external requests.
const code = files.filter(f => /\.(js|html|css)$/.test(f)).map(f => readFileSync(f, "utf8")).join("\n");
if (/document\.cookie|gtag\(|googletagmanager|google-analytics|umami|plausible|fbq\(|sendBeacon|XMLHttpRequest/.test(code)) fail("tracking/cookie/network code found, but the Privacy Policy says there is none");
else ok("no tracking, cookies or beacons in the build");
if (/<link(?![^>]*rel="(?:canonical|alternate|sitemap)")[^>]+href="https?:\/\//.test(code) || /<script[^>]+src="https?:\/\//.test(code) || /fonts\.googleapis|fonts\.gstatic/.test(code)) fail("external resource found, but the Privacy Policy says everything is served from the site");
else ok("no external scripts, styles or fonts");
const keys = [...new Set(code.match(/pvx\.[a-zA-Z]+/g))].sort();
ok("local storage keys used: " + keys.join(", "));
if (keys.some(k => !["pvx.draft", "pvx.files", "pvx.hinglish", "pvx.solved", "pvx.theme"].includes(k))) fail("new local storage key: update the Privacy Policy");
for (const f of html) { const t = readFileSync(f, "utf8"); if (/TODO|lorem ipsum|\[add |undefined|\[object/i.test(t.replace(/<script[\s\S]*?<\/script>/g, ""))) fail("placeholder text in " + f.replace(dist, "")); }
ok("no placeholder text in pages");
process.exit(bad ? 1 : 0);
