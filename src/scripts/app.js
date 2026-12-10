import { PseudoError, Stopped, Interpreter, Parser, esc, repr, hint, CHALLENGES, EXAMPLES, LESSONS, checkChallenge, flowchartSVG, highlightLine } from "../lib/engine.js";
import { slugify } from "../lib/notes.js";
(function () {
"use strict";
const P = { checkChallenge, flowchartSVG, highlightLine };
const $ = s => document.querySelector(s);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const ta = $("#code"), hl = $("#hl"), gutIn = $("#gutIn"), gut = $("#gut"), outEl = $("#out");
const LH = 22;
let curLine = 0, errLine = 0, running = false, paused = false, stepping = false, stopFlag = false;
let waiter = null, inputDone = null, challenge = null, savedText = "", fileName = "untitled", lastEnv = {}, prevVars = {};

/* ---------- editor ---------- */
function render() {
  const lines = ta.value.split("\n");
  hl.innerHTML = lines.map((l, i) => `<div class="ln${i + 1 === curLine ? " cur" : ""}${i + 1 === errLine ? " err" : ""}">${P.highlightLine(l) || " "}</div>`).join("");
  gutIn.innerHTML = lines.map((_, i) => `<div class="${i + 1 === curLine ? "cur" : i + 1 === errLine ? "err" : ""}">${i + 1}</div>`).join("");
  syncScroll();
  $("#fname").innerHTML = esc(fileName) + (ta.value !== savedText ? ' <span class="dot" title="Unsaved changes">●</span>' : "");
}
function syncScroll() {
  hl.style.transform = `translate(${-ta.scrollLeft}px,${-ta.scrollTop}px)`;
  gutIn.style.transform = `translateY(${-ta.scrollTop}px)`;
}
function scrollToLine(n) {
  const top = (n - 1) * LH, view = ta.clientHeight - 24;
  if (top < ta.scrollTop) ta.scrollTop = Math.max(0, top - LH);
  else if (top + LH * 2 > ta.scrollTop + view) ta.scrollTop = top - view / 2;
  syncScroll();
}
function setCur(n) { curLine = n; errLine = 0; render(); if (n) scrollToLine(n); }
function setErr(n) { errLine = n || 0; curLine = 0; render(); if (n) scrollToLine(n); }
function position() {
  const before = ta.value.slice(0, ta.selectionStart).split("\n");
  $("#pos").textContent = `Line ${before.length}, Column ${before[before.length - 1].length + 1}`;
}
function insert(text) {
  ta.focus();
  if (!document.execCommand || !document.execCommand("insertText", false, text)) {
    ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, "end");
    ta.dispatchEvent(new Event("input"));
  }
}
const CLOSERS = /^( {4})+(END\s*(IF|WHILE|FOR|FUNCTION)|ELSE|UNTIL)$/i;
ta.addEventListener("input", e => {
  if (e.inputType === "insertText" && ta.selectionStart === ta.selectionEnd) {
    const start = ta.value.lastIndexOf("\n", ta.selectionStart - 1) + 1;
    const upto = ta.value.slice(start, ta.selectionStart);
    if (CLOSERS.test(upto) && ta.value.slice(ta.selectionStart).split("\n")[0].trim() === "") {
      const caret = ta.selectionStart - 4;
      ta.setRangeText("", start, start + 4, "end");
      ta.setSelectionRange(caret, caret);
    }
  }
  if (errLine) errLine = 0;
  render(); position();
  store.set("pvx.draft", { text: ta.value, name: fileName });
  $("#draft").textContent = "Draft saved in this browser";
});
ta.addEventListener("scroll", syncScroll);
["keyup", "click", "select"].forEach(e => ta.addEventListener(e, position));
ta.addEventListener("keydown", e => {
  if (e.key === "Tab" && !e.ctrlKey && !e.metaKey) { e.preventDefault(); insert("    "); }
  else if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
    e.preventDefault();
    const line = ta.value.slice(0, ta.selectionStart).split("\n").pop();
    let indent = line.match(/^ */)[0];
    if (/^\s*(IF\b.*THEN|ELSE\b.*|WHILE\b|FOR\b|REPEAT\b|FUNCTION\b|BEGIN\b)/i.test(line)) indent += "    ";
    insert("\n" + indent);
  }
});

/* ---------- output ---------- */
let outLines = 0;
function print(text, cls) {
  if (++outLines > 3000) throw new PseudoError("Too much output (limit 3000 lines)", curInterp ? curInterp.line : null);
  const d = document.createElement("div");
  d.className = "o " + (cls || ""); d.textContent = text;
  outEl.appendChild(d);
}
function flush() { outEl.scrollTop = outEl.scrollHeight; }
function clearOut() { outEl.replaceChildren(); outLines = 0; }
function report(e) {
  print(`Error on line ${e.line}: ${e.message}`, "err");
  print("Tip: " + hint(e.message, $("#hing").checked), "tip");
  if (e.line) setErr(e.line);
  flush();
}
function askInput(name) {
  return new Promise(res => {
    const f = document.createElement("form");
    f.className = "inrow";
    f.innerHTML = `<label for="inField">Enter ${esc(name)}</label><input id="inField" autocomplete="off"><button class="btn" type="submit">Enter</button>`;
    outEl.appendChild(f); flush();
    const done = v => { inputDone = null; f.remove(); res(v); };
    inputDone = () => done(null);
    f.addEventListener("submit", ev => {
      ev.preventDefault();
      const v = f.querySelector("input").value;
      outLines++;
      const d = document.createElement("div"); d.className = "o echo"; d.textContent = `> ${name} = ${v}`;
      f.replaceWith(d); inputDone = null; res(v); flush();
    });
    f.querySelector("input").focus();
  });
}

/* ---------- running ---------- */
let curInterp = null;
function syncButtons() {
  $("#runBtn").textContent = running && paused ? "Continue" : "Run";
  $("#runBtn").disabled = running && !paused;
  $("#stepBtn").disabled = running && !paused;
  $("#stopBtn").disabled = !running;
  $("#bCheck").disabled = running;
  ta.readOnly = running;
}
function waitStep() { return new Promise(res => { waiter = res; paused = true; syncButtons(); }); }
function release() { if (waiter) { const w = waiter; waiter = null; paused = false; syncButtons(); w(); } }
function showWatch(env, line) {
  $("#watchPane").hidden = false;
  $("#watchNote").textContent = line ? `Next: line ${line}` : "Finished";
  const keys = Object.keys(env).filter(k => k[0] !== "%");
  $("#vars").innerHTML = keys.length ? keys.map(k => {
    const r = repr(env[k]), ch = prevVars[k] !== r;
    prevVars[k] = r;
    return `<div class="var${ch ? " changed" : ""}"><span class="v-n">${esc(k)}</span><span>=</span><span class="v-v">${esc(r)}</span></div>`;
  }).join("") : '<div class="var none">No variables yet</div>';
  lastEnv = env;
}
async function startRun(stepMode) {
  if (running) return;
  clearOut(); errLine = 0; curLine = 0; prevVars = {};
  if (!stepMode) $("#watchPane").hidden = true;
  running = true; stopFlag = false; stepping = stepMode; paused = false; syncButtons(); render();
  const it = curInterp = new Interpreter(t => print(t));
  it.stepping = stepMode;
  let last = performance.now();
  try {
    const g = it.run(ta.value);
    let r = g.next();
    while (!r.done) {
      if (stopFlag) throw new Stopped();
      const ev = r.value;
      if (ev.type === "step") {
        if (stepping) {
          setCur(ev.line); showWatch(ev.env, ev.line);
          await waitStep();
          if (stopFlag) throw new Stopped();
          it.stepping = stepping;
        } else if (performance.now() - last > 12) {
          flush(); await new Promise(res => setTimeout(res)); last = performance.now();
        }
        r = g.next();
      } else {
        const v = await askInput(ev.name);
        if (v === null || stopFlag) throw new Stopped();
        r = g.next(v);
      }
    }
    print("--- Finished ---", "dim");
  } catch (e) {
    if (e instanceof Stopped) print("--- Stopped ---", "dim");
    else if (e instanceof PseudoError) report(e);
    else { print("Something went wrong inside the editor: " + e.message, "err"); console.error(e); }
  } finally {
    const wasStepping = stepping;
    running = false; paused = false; stepping = false; curInterp = null;
    curLine = 0; render(); syncButtons(); flush();
    if (wasStepping) showWatch(lastEnv, 0);
  }
}
$("#runBtn").onclick = () => { if (running && paused) { stepping = false; release(); } else startRun(false); };
$("#stepBtn").onclick = () => { if (running && paused) release(); else startRun(true); };
$("#stopBtn").onclick = () => { stopFlag = true; release(); if (inputDone) inputDone(); };
$("#clearBtn").onclick = clearOut;

/* ---------- toast, modal ---------- */
let toastTimer;
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
}
let modalReturn = null;
function openModal(html, onClick) {
  const s = $("#sheet"); s.innerHTML = html; $("#overlay").hidden = false;
  s.onclick = onClick || null;
  const f = s.querySelector("input,.item,.btn.primary,.btn"); if (f) f.focus();
}
function closeModal(result) {
  $("#overlay").hidden = true; $("#sheet").onclick = null; $("#sheet").className = "sheet";
  if (modalReturn) { const r = modalReturn; modalReturn = null; r(result); }
}
$("#overlay").addEventListener("mousedown", e => { if (e.target.id === "overlay") closeModal(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#overlay").hidden) closeModal(false); });
function confirmReplace() {
  if (ta.value === savedText) return Promise.resolve(true);
  return new Promise(res => {
    modalReturn = res;
    openModal(`<div class="sheet-h"><h2>Replace your code?</h2></div><div class="sheet-b"><p class="hint">Your current code has changes you have not saved. Use Save first to keep it in My Programs.</p></div>
      <div class="sheet-f"><button class="btn" data-act="no" type="button">Cancel</button><button class="btn primary" data-act="yes" type="button">Replace</button></div>`,
      e => { const b = e.target.closest("[data-act]"); if (b) closeModal(b.dataset.act === "yes"); });
  });
}

/* ---------- loading and files ---------- */
function loadCode(text, name) {
  ta.value = text; savedText = text; fileName = name || "untitled";
  curLine = errLine = 0; challenge = null;
  $("#banner").hidden = true; $("#notePane").hidden = true; $("#watchPane").hidden = true;
  clearOut(); render(); position();
  store.set("pvx.draft", { text, name: fileName });
  ta.scrollTop = 0; ta.scrollLeft = 0; syncScroll();
}
async function guarded(fn) { if (running) { toast("Stop the program first"); return; } if (await confirmReplace()) fn(); }
$("#newBtn").onclick = () => guarded(() => { loadCode("", "untitled"); ta.focus(); });
$("#openBtn").onclick = () => $("#file").click();
$("#file").onchange = e => {
  const f = e.target.files[0]; e.target.value = "";
  if (!f) return;
  const rd = new FileReader();
  rd.onload = () => guarded(() => loadCode(String(rd.result), f.name.replace(/\.(pseudo|txt)$/i, "")));
  rd.onerror = () => toast("Could not read that file");
  rd.readAsText(f);
};
function saveFiles(name, text) { const f = store.get("pvx.files", {}); f[name] = text; store.set("pvx.files", f); }
function doSave() {
  const f = store.get("pvx.files", {});
  if (fileName !== "untitled" && fileName in f) { saveFiles(fileName, ta.value); savedText = ta.value; render(); toast("Saved to My Programs"); return; }
  openModal(`<div class="sheet-h"><h2>Save program</h2></div><div class="sheet-b"><p class="hint">Programs are kept in this browser. Use Download for a file you can share.</p>
    <form id="saveForm"><input class="field" id="saveName" maxlength="60" value="${fileName === "untitled" ? "" : esc(fileName)}" placeholder="Name, for example my-first-loop" aria-label="Program name"></form></div>
    <div class="sheet-f"><button class="btn" data-act="no" type="button">Cancel</button><button class="btn primary" data-act="yes" type="button">Save</button></div>`,
    e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      if (b.dataset.act === "no") return closeModal(false);
      const name = $("#saveName").value.trim().replace(/[\\/:*?"<>|]/g, "-");
      if (!name) { $("#saveName").focus(); return; }
      saveFiles(name, ta.value); fileName = name; savedText = ta.value; closeModal(true); render(); toast("Saved to My Programs");
    });
  $("#saveForm").onsubmit = e => { e.preventDefault(); $("#sheet").querySelector('[data-act="yes"]').click(); };
}
$("#saveBtn").onclick = doSave;
$("#copyBtn").onclick = async () => {
  try { await navigator.clipboard.writeText(ta.value); toast("Code copied"); }
  catch (e) { ta.focus(); ta.select(); toast(document.execCommand && document.execCommand("copy") ? "Code copied" : "Press Ctrl C to copy"); }
};
if ($("#dlBtn")) $("#dlBtn").onclick = () => {
  try {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ta.value], { type: "text/plain" }));
    a.download = (fileName || "untitled") + ".pseudo";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  } catch (e) { toast("Download is not available here. Use Save instead."); }
};

/* ---------- library ---------- */
const TABS = [["examples", "Examples"], ["challenges", "Challenges"], ["lessons", "Lessons"], ["mine", "My programs"]];
function libraryHTML(tab) {
  const solved = store.get("pvx.solved", []);
  let body = "";
  if (tab === "examples") body = `<div class="list">${Object.keys(EXAMPLES).map((k, i) => `<button class="item" data-act="example" data-i="${i}" type="button">${esc(k)}</button>`).join("")}</div>`;
  if (tab === "challenges") body = `<p class="hint">${solved.length} of ${CHALLENGES.length} solved. Write your answer, then press Check answer.</p><div class="list">${CHALLENGES.map((c, i) => `<button class="item" data-act="challenge" data-i="${i}" type="button"><span class="num">${i + 1}</span>${esc(c.title)}<span class="done">${solved.includes(i) ? "Solved" : ""}</span></button>`).join("")}</div>`;
  if (tab === "lessons") body = `<p class="hint">Ancient ideas, written as pseudocode you can run and step through.</p><div class="list">${Object.keys(LESSONS).map((k, i) => `<button class="item" data-act="lesson" data-i="${i}" type="button"><span>${esc(k)}<span class="sub">${esc(LESSONS[k][0].split(". ")[0])}.</span></span></button>`).join("")}</div>`;
  if (tab === "mine") {
    const f = Object.keys(store.get("pvx.files", {}));
    body = f.length ? `<div class="list">${f.map(n => `<div class="row"><button class="item" data-act="mine" data-n="${esc(n)}" type="button">${esc(n)}</button><button class="btn quiet" data-act="del" data-n="${esc(n)}" type="button" aria-label="Delete ${esc(n)}">Delete</button></div>`).join("")}</div>`
      : '<p class="hint">Nothing saved yet. Press Save to keep a program in this browser.</p>';
  }
  return `<div class="sheet-h"><h2>Library</h2><button class="x" data-act="close" type="button" aria-label="Close">&times;</button></div>
    <div class="tabs" role="tablist">${TABS.map(([k, v]) => `<button class="tab" role="tab" aria-selected="${k === tab}" data-act="tab" data-t="${k}" type="button">${v}</button>`).join("")}</div>
    <div class="sheet-b">${body}</div>`;
}
let libTab = "examples";
function loadExample(i) { const k = Object.keys(EXAMPLES)[i]; if (k) loadCode(EXAMPLES[k], k); }
function loadLesson(i) {
  const k = Object.keys(LESSONS)[i]; if (!k) return;
  loadCode(LESSONS[k][1], k);
  $("#noteTitle").textContent = k; $("#noteText").textContent = LESSONS[k][0]; $("#notePane").hidden = false;
  $("#noteLink").href = "/wisdom/" + slugify(k) + "/";
  print("Press Run, or Step to watch it work.", "dim");
}
function openLibrary(tab) {
  libTab = tab || libTab;
  openModal(libraryHTML(libTab), async e => {
    const b = e.target.closest("[data-act]"); if (!b) return;
    const act = b.dataset.act, i = +b.dataset.i;
    if (act === "close") return closeModal(false);
    if (act === "tab") { libTab = b.dataset.t; return openLibrary(libTab); }
    if (act === "del") {
      const f = store.get("pvx.files", {}); delete f[b.dataset.n]; store.set("pvx.files", f); return openLibrary("mine");
    }
    closeModal(false);
    if (running) return toast("Stop the program first");
    if (!(await confirmReplace())) return;
    if (act === "example") loadExample(i);
    if (act === "mine") loadCode(store.get("pvx.files", {})[b.dataset.n] || "", b.dataset.n);
    if (act === "lesson") loadLesson(i);
    if (act === "challenge") loadChallenge(i);
  });
}
document.querySelectorAll("[data-lib]").forEach(b => { b.onclick = () => openLibrary(b.dataset.lib); });
$("#noteClose").onclick = () => { $("#notePane").hidden = true; };

/* ---------- challenges ---------- */
function bannerState() {
  const solved = store.get("pvx.solved", []).includes(challenge.i);
  $("#bTitle").textContent = `Challenge ${challenge.i + 1}: ${challenge.c.title}`;
  $("#bTask").textContent = challenge.c.task + (solved ? "  (solved)" : "");
  $("#bNext").hidden = !solved || challenge.i + 1 >= CHALLENGES.length;
}
function loadChallenge(i) {
  const c = CHALLENGES[i];
  loadCode(`// ${c.title}\n// ${c.task}\n\n`, "challenge-" + (i + 1));
  challenge = { i, c };
  $("#banner").hidden = false; bannerState();
  ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
  const [inp, want] = c.cases[0];
  print(`Example inputs: ${inp.join(", ")}\nExpected output: ${want.join(", ")}\nPrint only the answer.`, "dim");
}
$("#bCheck").onclick = () => {
  if (running || !challenge) return;
  clearOut(); errLine = 0; render();
  const r = P.checkChallenge(ta.value, challenge.c);
  print(r.message, r.ok ? "ok" : "err");
  if (r.ok) {
    const s = store.get("pvx.solved", []);
    if (!s.includes(challenge.i)) { s.push(challenge.i); store.set("pvx.solved", s); }
    bannerState();
  } else if (r.line) setErr(r.line);
};
$("#bNext").onclick = () => guarded(() => loadChallenge(challenge.i + 1));
$("#bClose").onclick = () => { challenge = null; $("#banner").hidden = true; };

/* ---------- flowchart ---------- */
$("#flowBtn").onclick = () => {
  let svg;
  try { svg = P.flowchartSVG(new Parser(ta.value).block()); }
  catch (e) {
    if (!(e instanceof PseudoError)) throw e;
    clearOut(); report(e); toast("Fix the error to see the flowchart"); return;
  }
  openModal(`<div class="sheet-h"><h2>Flowchart</h2><button class="x" data-act="close" type="button" aria-label="Close">&times;</button></div><div class="sheet-b fcwrap">${svg}</div>`,
    e => { if (e.target.closest("[data-act=close]")) closeModal(false); });
  $("#sheet").className = "sheet wide";
};

$("#hing").checked = store.get("pvx.hinglish", false);
$("#hing").onchange = () => store.set("pvx.hinglish", $("#hing").checked);

/* ---------- keys and start ---------- */
document.addEventListener("keydown", e => {
  if (e.key === "F5" || (e.key === "Enter" && (e.ctrlKey || e.metaKey))) { e.preventDefault(); $("#runBtn").click(); }
  else if (e.key === "F10") { e.preventDefault(); $("#stepBtn").click(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); doSave(); }
});
const q = new URLSearchParams(location.search);
const draft = store.get("pvx.draft", null);
if (q.has("challenge") && CHALLENGES[+q.get("challenge") - 1]) loadChallenge(+q.get("challenge") - 1);
else if (q.has("lesson") && Object.keys(LESSONS)[+q.get("lesson")]) loadLesson(+q.get("lesson"));
else if (q.has("example") && Object.keys(EXAMPLES)[+q.get("example")]) loadExample(+q.get("example"));
else if (draft && typeof draft.text === "string" && draft.text.trim()) { loadCode(draft.text, draft.name); savedText = draft.text; render(); }
else loadCode(EXAMPLES["Bubble sort"], "Bubble sort");
syncButtons(); position();
})();
