class PseudoError extends Error { constructor(m, line) { super(m); this.line = line == null ? null : line; } }
class Stopped extends Error {}
class ReturnSignal { constructor(v) { this.value = v; } }
class PObj { constructor(cls) { this.cls = cls; this.fields = Object.create(null); } }
let objDepth = 0;
function objText(o) {
  if (objDepth >= 2) return o.cls.name + "(...)";
  objDepth++;
  try { return o.cls.name + "(" + Object.keys(o.fields).map(k => k + "=" + repr(o.fields[k])).join(", ") + ")"; }
  finally { objDepth--; }
}

const KEYWORDS = "BEGIN|START|STOP|END|IF|THEN|ELSE|WHILE|DO|FOR|EACH|IN|FROM|TO|STEP|REPEAT|UNTIL|CLASS|EXTENDS|NEW|SELF|THIS|SUPER|NOTHING|NULL|NONE|FUNCTION|RETURN|PRINT|OUTPUT|DISPLAY|INPUT|READ|SET|AND|OR|NOT|MOD|DIV|TRUE|FALSE";
const truthy = v => Array.isArray(v) ? v.length > 0 : !!v;
function show(v) {
  if (v === null || v === undefined) return "nothing";
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (Array.isArray(v)) return "[" + v.map(show).join(", ") + "]";
  if (v instanceof PObj) return objText(v);
  return String(v);
}
function repr(v) {
  if (typeof v === "string") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(repr).join(", ") + "]";
  return show(v);
}
const eq = (a, b) => Array.isArray(a) && Array.isArray(b)
  ? a.length === b.length && a.every((x, i) => eq(x, b[i])) : a === b;

/* ---------- expressions ---------- */
function tokenize(text, line) {
  const toks = [], re = /\s*(?:(\d+\.\d+|\d+)|("[^"]*"|'[^']*')|([A-Za-z_]\w*)|(<>|!=|<=|>=|==|[-+*\/^()\[\],=<>.]))/y;
  let pos = 0;
  while (pos < text.length) {
    if (/^\s*$/.test(text.slice(pos))) break;
    re.lastIndex = pos;
    const m = re.exec(text);
    if (!m) throw new PseudoError("Cannot understand: " + text, line);
    pos = re.lastIndex;
    if (m[1] !== undefined) toks.push({ t: "num", v: parseFloat(m[1]) });
    else if (m[2] !== undefined) toks.push({ t: "str", v: m[2].slice(1, -1) });
    else if (m[3] !== undefined) {
      const u = m[3].toUpperCase();
      toks.push(["AND", "OR", "NOT", "MOD", "DIV", "TRUE", "FALSE", "NEW", "NOTHING", "NULL", "NONE"].includes(u) ? { t: "kw", v: u } : { t: "name", v: m[3] });
    } else toks.push({ t: "op", v: m[4] === "<>" ? "!=" : m[4] === "==" ? "=" : m[4] });
  }
  return toks;
}

function parseExpr(text, line, asList) {
  const toks = tokenize(text, line);
  let i = 0;
  const fail = () => { throw new PseudoError("Cannot understand: " + text, line); };
  const isOp = v => toks[i] && toks[i].t === "op" && toks[i].v === v;
  const isKw = v => toks[i] && toks[i].t === "kw" && toks[i].v === v;
  const CMP = ["=", "!=", "<", ">", "<=", ">="];
  function or() { let l = and(); while (isKw("OR")) { i++; l = { t: "or", l, r: and() }; } return l; }
  function and() { let l = not(); while (isKw("AND")) { i++; l = { t: "and", l, r: not() }; } return l; }
  function not() { if (isKw("NOT")) { i++; return { t: "not", x: not() }; } return cmp(); }
  function cmp() {
    const l = add(), ops = [], rs = [];
    while (toks[i] && toks[i].t === "op" && CMP.includes(toks[i].v)) { ops.push(toks[i++].v); rs.push(add()); }
    return ops.length ? { t: "cmp", l, ops, rs } : l;
  }
  function add() { let l = mul(); while (isOp("+") || isOp("-")) { const op = toks[i++].v; l = { t: "bin", op, l, r: mul() }; } return l; }
  function mul() {
    let l = unary();
    while (isOp("*") || isOp("/") || isKw("MOD") || isKw("DIV")) { const op = toks[i++].v; l = { t: "bin", op, l, r: unary() }; }
    return l;
  }
  function unary() { if (isOp("-")) { i++; return { t: "neg", x: unary() }; } if (isOp("+")) { i++; return unary(); } return pow(); }
  function pow() { const b = post(); if (isOp("^")) { i++; return { t: "bin", op: "^", l: b, r: unary() }; } return b; }
  function post() {
    let e = prim();
    for (;;) {
      if (isOp("[")) { i++; const ix = or(); if (!isOp("]")) fail(); i++; e = { t: "idx", obj: e, index: ix }; }
      else if (isOp(".")) {
        i++;
        const nm = toks[i++];
        if (!nm || nm.t !== "name") fail();
        if (isOp("(")) { i++; e = { t: "mcall", obj: e, name: nm.v, args: args(")"), line }; }
        else e = { t: "member", obj: e, name: nm.v };
      } else break;
    }
    return e;
  }
  function args(close) {
    const a = [];
    if (!isOp(close)) { a.push(or()); while (isOp(",")) { i++; a.push(or()); } }
    if (!isOp(close)) fail();
    i++;
    return a;
  }
  function prim() {
    const tk = toks[i++];
    if (!tk) fail();
    if (tk.t === "num" || tk.t === "str") return { t: tk.t, v: tk.v };
    if (tk.t === "kw" && (tk.v === "TRUE" || tk.v === "FALSE")) return { t: "bool", v: tk.v === "TRUE" };
    if (tk.t === "kw" && ["NOTHING", "NULL", "NONE"].includes(tk.v)) return { t: "nil" };
    if (tk.t === "kw" && tk.v === "NEW") {
      const nm = toks[i++];
      if (!nm || nm.t !== "name") fail();
      let a = [];
      if (isOp("(")) { i++; a = args(")"); }
      return { t: "new", name: nm.v, args: a, line };
    }
    if (tk.t === "name") {
      const up = tk.v.toUpperCase();
      if (up === "SELF" || up === "THIS") return { t: "name", id: "SELF" };
      if (up === "SUPER") return { t: "name", id: "SUPER" };
      if (isOp("(")) { i++; return { t: "call", name: tk.v, args: args(")"), line }; }
      return { t: "name", id: tk.v };
    }
    if (tk.t === "op" && tk.v === "(") { const e = or(); if (!isOp(")")) fail(); i++; return e; }
    if (tk.t === "op" && tk.v === "[") return { t: "list", items: args("]") };
    return fail();
  }
  if (asList) {
    const items = [or()];
    while (isOp(",")) { i++; items.push(or()); }
    if (i < toks.length) fail();
    return items;
  }
  const e = or();
  if (i < toks.length) fail();
  return e;
}

/* ---------- statements ---------- */
function stripComment(s) {
  let q = null;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === q) q = null; }
    else if (ch === '"' || ch === "'") q = ch;
    else if (s.startsWith("//", i) || ch === "#") return s.slice(0, i);
  }
  return s;
}

class Parser {
  constructor(src) {
    this.lines = src.split(/\r?\n/).map((t, i) => [i + 1, stripComment(t).trim()])
      .filter(([, t]) => t && !["BEGIN", "START", "STOP", "END"].includes(t.toUpperCase()));
    this.pos = 0;
  }
  block(enders = []) {
    const body = [];
    while (this.pos < this.lines.length) {
      const text = this.lines[this.pos][1];
      if (enders.some(e => new RegExp("^" + e + "\\b", "i").test(text))) return body;
      body.push(this.statement());
    }
    if (enders.length) {
      const last = this.lines.length ? this.lines[this.lines.length - 1][0] : 1;
      throw new PseudoError("Missing " + enders.map(e => e.replace("\\s*", " ")).join(" or "), last);
    }
    return body;
  }
  expect(pattern, name) {
    const [n, text] = this.lines[this.pos];
    if (!new RegExp("^(?:" + pattern + ")$", "i").test(text)) throw new PseudoError("Expected " + name, n);
    this.pos++;
  }
  statement() {
    const [n, text] = this.lines[this.pos++];
    const node = this.parse(n, text);
    node.text = text;
    return node;
  }
  parse(n, text) {
    const E = s => parseExpr(s, n);
    const m = p => text.match(new RegExp("^(?:" + p + ")$", "i"));
    let g;
    if ((g = m("IF\\s+(.+?)\\s+THEN"))) return this.ifChain(n, g[1]);
    if ((g = m("WHILE\\s+(.+?)(\\s+DO)?"))) {
      const body = this.block(["END\\s*WHILE"]); this.expect("END\\s*WHILE", "END WHILE");
      return { kind: "while", line: n, cond: E(g[1]), body };
    }
    if ((g = m("FOR\\s+EACH\\s+(\\w+)\\s+IN\\s+(.+?)(\\s+DO)?"))) {
      const body = this.block(["END\\s*FOR"]); this.expect("END\\s*FOR", "END FOR");
      return { kind: "each", line: n, varName: g[1], seq: E(g[2]), body };
    }
    if ((g = m("FOR\\s+(\\w+)\\s*(?:FROM|=)\\s*(.+?)\\s+TO\\s+(.+?)(?:\\s+STEP\\s+(.+?))?(\\s+DO)?"))) {
      const body = this.block(["END\\s*FOR"]); this.expect("END\\s*FOR", "END FOR");
      return { kind: "for", line: n, varName: g[1], start: E(g[2]), stop: E(g[3]), step: E(g[4] || "1"), body };
    }
    if (m("REPEAT")) {
      const body = this.block(["UNTIL"]);
      const [line, until] = this.lines[this.pos++];
      return { kind: "repeat", line: n, body, until, cond: parseExpr(until.slice(5).trim(), line) };
    }
    if ((g = m("CLASS\\s+(\\w+)(?:\\s+EXTENDS\\s+(\\w+))?"))) {
      const body = this.block(["END\\s*CLASS"]); this.expect("END\\s*CLASS", "END CLASS");
      const methods = Object.create(null);
      for (const st of body) {
        if (st.kind !== "function") throw new PseudoError("Only FUNCTION definitions can go inside a CLASS", st.line);
        if (methods[st.name]) throw new PseudoError("Method '" + st.name + "' is defined twice in " + g[1], st.line);
        methods[st.name] = st;
      }
      return { kind: "class", line: n, name: g[1], parent: g[2] || null, methods };
    }
    if ((g = m("FUNCTION\\s+(\\w+)\\s*\\((.*)\\)"))) {
      const body = this.block(["END\\s*FUNCTION"]); this.expect("END\\s*FUNCTION", "END FUNCTION");
      return { kind: "function", line: n, name: g[1], params: g[2].split(",").map(p => p.trim()).filter(Boolean), body };
    }
    if ((g = m("RETURN(?:\\s+(.+))?"))) return { kind: "return", line: n, value: g[1] ? E(g[1]) : null };
    if ((g = m("(?:PRINT|OUTPUT|DISPLAY)\\s+(.+)"))) return { kind: "print", line: n, values: parseExpr(g[1], n, true) };
    if ((g = m("(?:INPUT|READ)\\s+(\\w+)"))) return { kind: "input", line: n, varName: g[1] };
    if ((g = m("SET\\s+(.+?)\\s+TO\\s+(.+)") || m("(?:SET\\s+)?(\\w+(?:\\.\\w+|\\[.+?\\])*)\\s*(?:←|<-|:=|=)\\s*(.+)"))) {
      const target = E(g[1]);
      if (target.t === "name" && (target.id === "SELF" || target.id === "SUPER")) throw new PseudoError(target.id + " cannot be changed", n);
      if (target.t !== "name" && target.t !== "idx" && target.t !== "member") throw new PseudoError("Left side must be a variable", n);
      return { kind: "assign", line: n, target, value: E(g[2]) };
    }
    if (m("\\w+(?:\\.\\w+)*\\s*\\(.*\\)")) return { kind: "call", line: n, value: E(text) };
    throw new PseudoError("Unknown statement: " + text, n);
  }
  ifChain(n, cond) {
    const then = this.block(["ELSE", "END\\s*IF"]);
    const [line, text] = this.lines[this.pos++];
    let other = [], g;
    if ((g = text.match(/^ELSE\s*IF\s+(.+?)\s+THEN$/i))) other = [this.ifChain(line, g[1])];
    else if (text.toUpperCase() === "ELSE") { other = this.block(["END\\s*IF"]); this.expect("END\\s*IF", "END IF"); }
    else if (!/^END\s*IF$/i.test(text)) throw new PseudoError("Expected ELSE or END IF", line);
    return { kind: "if", line: n, cond: parseExpr(cond, n), then, other };
  }
}

/* ---------- interpreter ---------- */
const BUILTINS = new Set(["LENGTH", "SQRT", "ABS", "FLOOR", "ROUND", "MIN", "MAX", "TEXT", "NUMBER", "APPEND"]);

class Interpreter {
  constructor(output) {
    this.output = output;
    this.functions = {};
    this.classes = Object.create(null);
    this.globals = Object.create(null);
    this.steps = 0; this.depth = 0; this.line = 1;
    this.stepping = false;
    this.MAX_STEPS = 1000000;
  }
  err(msg) { return new PseudoError(msg, this.line); }

  *run(source) {
    try {
      const program = new Parser(source).block();
      for (const s of program) {
        if (s.kind === "function") this.functions[s.name] = s;
        if (s.kind === "class") {
          if (this.classes[s.name]) throw new PseudoError("Class " + s.name + " is defined twice", s.line);
          this.classes[s.name] = s;
        }
      }
      for (const c of Object.values(this.classes)) {
        const seen = new Set(); let p = c;
        while (p) {
          if (seen.has(p.name)) throw new PseudoError(c.name + " cannot extend itself", c.line);
          seen.add(p.name);
          if (!p.parent) break;
          const q = this.classes[p.parent];
          if (!q) throw new PseudoError("Class '" + p.parent + "' is not defined", p.line);
          p = q;
        }
      }
      yield* this.execute(program, this.globals);
    } catch (e) {
      if (e instanceof PseudoError || e instanceof Stopped) throw e;
      if (e instanceof ReturnSignal) throw this.err("RETURN used outside a FUNCTION");
      if (e instanceof RangeError) throw this.err("Too much recursion");
      throw this.err(e.message);
    }
  }
  tick() {
    if (++this.steps > this.MAX_STEPS) throw this.err("Stopped: possible infinite loop");
    return this.stepping || (this.steps & 255) === 0;
  }

  *execute(body, env) {
    for (const s of body) {
      this.line = s.line;
      if (this.tick() && s.kind !== "function" && s.kind !== "class") yield { type: "step", line: s.line, env };
      switch (s.kind) {
        case "assign": yield* this.assign(s.target, yield* this.evg(s.value, env), env); break;
        case "print": {
          const vals = [];
          for (const v of s.values) vals.push(show(yield* this.evg(v, env)));
          this.output(vals.join(" ")); break;
        }
        case "input": {
          const raw = yield { type: "input", name: s.varName };
          if (raw === null || raw === undefined) throw new Stopped();
          const t = String(raw).trim();
          env[s.varName] = /^[-+]?\d+$/.test(t) ? parseInt(t, 10) : /^[-+]?(\d+\.\d*|\.\d+)$/.test(t) ? parseFloat(t) : String(raw);
          break;
        }
        case "if": yield* this.execute(truthy(yield* this.evg(s.cond, env)) ? s.then : s.other, env); break;
        case "while":
          while (truthy(yield* this.evg(s.cond, env))) { this.tick(); yield* this.execute(s.body, env); }
          break;
        case "repeat":
          do { this.tick(); yield* this.execute(s.body, env); } while (!truthy(yield* this.evg(s.cond, env)));
          break;
        case "for": {
          let i = yield* this.evg(s.start, env);
          const stop = yield* this.evg(s.stop, env), inc = yield* this.evg(s.step, env);
          if ([i, stop, inc].some(x => typeof x !== "number")) throw this.err("FOR needs numbers");
          if (inc === 0) throw this.err("STEP cannot be 0");
          while (inc > 0 ? i <= stop : i >= stop) {
            this.tick(); env[s.varName] = i;
            yield* this.execute(s.body, env);
            i += inc;
          }
          break;
        }
        case "each": {
          const seq = yield* this.evg(s.seq, env);
          if (typeof seq !== "string" && !Array.isArray(seq)) throw this.err("FOR EACH needs a list");
          for (const item of Array.from(seq)) { this.tick(); env[s.varName] = item; yield* this.execute(s.body, env); }
          break;
        }
        case "return": throw new ReturnSignal(s.value ? yield* this.evg(s.value, env) : null);
        case "call": yield* this.evg(s.value, env); break;
      }
    }
  }
  *assign(target, value, env) {
    if (target.t === "name") { env[target.id] = value; return; }
    if (target.t === "member") {
      const o = yield* this.evg(target.obj, env);
      if (!(o instanceof PObj)) throw this.err("Only objects have fields, but '" + target.name + "' was set on " + show(o));
      o.fields[target.name] = value;
      return;
    }
    const list = yield* this.evg(target.obj, env), i = yield* this.evg(target.index, env);
    if (!Array.isArray(list)) throw this.err("Only lists can be changed by position");
    this.checkIndex(list, i);
    list[i] = value;
  }

  lookup(id, env) {
    if (id in env) return env[id];
    if (id in this.globals) return this.globals[id];
    if (id === "SELF") throw this.err("SELF can only be used inside a method of a CLASS");
    if (id === "SUPER") throw this.err("SUPER can only be used as SUPER.method() inside a CLASS that EXTENDS another");
    throw this.err(`Variable '${id}' has no value yet`);
  }
  member(o, name) {
    if (!(o instanceof PObj)) throw this.err("Only objects have fields, but '" + name + "' was used on " + show(o));
    if (!(name in o.fields)) {
      if (this.findMethod(o.cls, name)) throw this.err("'" + name + "' is a method. Call it with " + name + "()");
      throw this.err(o.cls.name + " has no field '" + name + "'");
    }
    return o.fields[name];
  }
  findMethod(cls, name) {
    for (let c = cls; c; c = c.parent ? this.classes[c.parent] : null) if (c.methods[name]) return { fn: c.methods[name], owner: c };
    return null;
  }
  checkIndex(seq, i) {
    if (!Number.isInteger(i) || i < 0 || i >= seq.length) throw this.err(`Index ${show(i)} is out of range`);
  }
  index(seq, i) {
    if (!Array.isArray(seq) && typeof seq !== "string") throw this.err("Only lists and text have positions");
    this.checkIndex(seq, i);
    return seq[i];
  }
  num(op, a, b) {
    if (typeof a !== "number" || typeof b !== "number") throw this.err(`'${op}' works only on numbers`);
  }
  binop(op, a, b) {
    if (op === "+") {
      if (typeof a === "string" || typeof b === "string") return show(a) + show(b);
      if (Array.isArray(a) && Array.isArray(b)) return a.concat(b);
    }
    this.num(op, a, b);
    switch (op) {
      case "+": return a + b;
      case "-": return a - b;
      case "*": return a * b;
      case "/": if (b === 0) throw this.err("Division by zero"); return a / b;
      case "DIV": if (b === 0) throw this.err("Division by zero"); return Math.floor(a / b);
      case "MOD": if (b === 0) throw this.err("Division by zero"); return ((a % b) + b) % b;
      case "^": if (Math.abs(b) > 1000) throw this.err("Power is too large"); return Math.pow(a, b);
    }
  }
  neg(v) { if (typeof v !== "number") throw this.err("'-' works only on numbers"); return -v; }
  compare(op, a, b) {
    if (op === "=") return eq(a, b);
    if (op === "!=") return !eq(a, b);
    if (typeof a !== typeof b || (typeof a !== "number" && typeof a !== "string")) throw this.err("Cannot compare these values");
    return op === "<" ? a < b : op === ">" ? a > b : op === "<=" ? a <= b : a >= b;
  }
  chain(l, ops, rs) {
    let left = l;
    for (let k = 0; k < ops.length; k++) { if (!this.compare(ops[k], left, rs[k])) return false; left = rs[k]; }
    return true;
  }
  builtin(name, a) {
    const up = name.toUpperCase();
    const need = n => { if (a.length !== n) throw this.err(`${up} needs ${n} value${n > 1 ? "s" : ""}`); };
    const numeric = () => { if (a.some(x => typeof x !== "number")) throw this.err(`${up} needs numbers`); };
    switch (up) {
      case "LENGTH": need(1); if (typeof a[0] !== "string" && !Array.isArray(a[0])) throw this.err("LENGTH needs a list or text"); return a[0].length;
      case "SQRT": need(1); numeric(); if (a[0] < 0) throw this.err("Cannot take the square root of a negative number"); return Math.sqrt(a[0]);
      case "ABS": need(1); numeric(); return Math.abs(a[0]);
      case "FLOOR": need(1); numeric(); return Math.floor(a[0]);
      case "ROUND": need(1); numeric(); return Math.round(a[0]);
      case "MIN": case "MAX": {
        const xs = a.length === 1 && Array.isArray(a[0]) ? a[0] : a;
        if (!xs.length) throw this.err(`${up} needs at least one value`);
        if (xs.some(x => typeof x !== "number")) throw this.err(`${up} needs numbers`);
        return up === "MIN" ? Math.min(...xs) : Math.max(...xs);
      }
      case "TEXT": need(1); return show(a[0]);
      case "NUMBER": { need(1); const v = Number(a[0]); if (a[0] === "" || Number.isNaN(v)) throw this.err("Cannot turn that into a number"); return v; }
      case "APPEND": need(2); if (!Array.isArray(a[0])) throw this.err("APPEND needs a list first"); a[0].push(a[1]); return null;
    }
  }
  isUC(n) {
    if (n.uc !== undefined) return n.uc;
    let r = false;
    switch (n.t) {
      case "call": r = n.name in this.functions || n.args.some(x => this.isUC(x)); break;
      case "new": case "mcall": r = true; break;
      case "member": r = this.isUC(n.obj); break;
      case "list": r = n.items.some(x => this.isUC(x)); break;
      case "idx": r = this.isUC(n.obj) || this.isUC(n.index); break;
      case "bin": case "and": case "or": r = this.isUC(n.l) || this.isUC(n.r); break;
      case "neg": case "not": r = this.isUC(n.x); break;
      case "cmp": r = this.isUC(n.l) || n.rs.some(x => this.isUC(x)); break;
    }
    return (n.uc = r);
  }
  ev(n, env) {
    switch (n.t) {
      case "num": case "str": case "bool": return n.v;
      case "nil": return null;
      case "member": return this.member(this.ev(n.obj, env), n.name);
      case "name": return this.lookup(n.id, env);
      case "list": return n.items.map(x => this.ev(x, env));
      case "idx": return this.index(this.ev(n.obj, env), this.ev(n.index, env));
      case "bin": return this.binop(n.op, this.ev(n.l, env), this.ev(n.r, env));
      case "neg": return this.neg(this.ev(n.x, env));
      case "not": return !truthy(this.ev(n.x, env));
      case "and": return truthy(this.ev(n.l, env)) && truthy(this.ev(n.r, env));
      case "or": return truthy(this.ev(n.l, env)) || truthy(this.ev(n.r, env));
      case "cmp": return this.chain(this.ev(n.l, env), n.ops, n.rs.map(x => this.ev(x, env)));
      case "call": return this.builtinCall(n, n.args.map(x => this.ev(x, env)));
    }
    throw this.err("This expression is not supported");
  }
  builtinCall(n, args) {
    if (!BUILTINS.has(n.name.toUpperCase())) throw this.err(`Unknown function '${n.name}'`);
    return this.builtin(n.name, args);
  }
  *evg(n, env) {
    if (!this.isUC(n)) return this.ev(n, env);
    switch (n.t) {
      case "list": { const a = []; for (const x of n.items) a.push(yield* this.evg(x, env)); return a; }
      case "idx": { const o = yield* this.evg(n.obj, env); return this.index(o, yield* this.evg(n.index, env)); }
      case "bin": { const l = yield* this.evg(n.l, env); return this.binop(n.op, l, yield* this.evg(n.r, env)); }
      case "neg": return this.neg(yield* this.evg(n.x, env));
      case "not": return !truthy(yield* this.evg(n.x, env));
      case "and": return truthy(yield* this.evg(n.l, env)) && truthy(yield* this.evg(n.r, env));
      case "or": return truthy(yield* this.evg(n.l, env)) || truthy(yield* this.evg(n.r, env));
      case "cmp": {
        const l = yield* this.evg(n.l, env), rs = [];
        for (const x of n.rs) rs.push(yield* this.evg(x, env));
        return this.chain(l, n.ops, rs);
      }
      case "call": {
        const args = [];
        for (const x of n.args) args.push(yield* this.evg(x, env));
        return n.name in this.functions ? yield* this.callUser(n.name, args) : this.builtinCall(n, args);
      }
      case "member": return this.member(yield* this.evg(n.obj, env), n.name);
      case "new": {
        const args = [];
        for (const x of n.args) args.push(yield* this.evg(x, env));
        const cls = this.classes[n.name];
        if (!cls) throw this.err("Unknown class '" + n.name + "'");
        const obj = new PObj(cls), init = this.findMethod(cls, "init");
        if (init) yield* this.callFn(init.fn, args, obj, init.owner, n.name + ".init");
        else if (args.length) throw this.err(n.name + " has no init method, so NEW " + n.name + " takes no values");
        return obj;
      }
      case "mcall": {
        let obj, start;
        if (n.obj.t === "name" && n.obj.id === "SUPER") {
          const owner = env["%cls"];
          if (!owner) throw this.err("SUPER can only be used inside a method of a CLASS");
          if (!owner.parent) throw this.err(owner.name + " has no parent. Use EXTENDS to give it one");
          obj = env.SELF; start = this.classes[owner.parent];
        } else {
          obj = yield* this.evg(n.obj, env);
          if (!(obj instanceof PObj)) throw this.err("Only objects have methods, but '" + n.name + "' was called on " + show(obj) + ". For lists use APPEND(list, value) and LENGTH(list)");
          start = obj.cls;
        }
        const args = [];
        for (const x of n.args) args.push(yield* this.evg(x, env));
        const found = this.findMethod(start, n.name);
        if (!found) throw this.err(start.name + " has no method '" + n.name + "'");
        return yield* this.callFn(found.fn, args, obj, found.owner, found.owner.name + "." + n.name);
      }
    }
    throw this.err("This expression is not supported");
  }
  *callUser(name, args) { return yield* this.callFn(this.functions[name], args, null, null, name); }
  *callFn(f, args, self, owner, name) {
    if (args.length !== f.params.length) throw this.err(`${name} needs ${f.params.length} value(s)`);
    if (this.depth >= 100) throw this.err("Too much recursion");
    const local = Object.create(null);
    if (self) { local.SELF = self; local["%cls"] = owner; }
    f.params.forEach((p, i) => { local[p] = args[i]; });
    this.depth++;
    const caller = this.line;
    try { yield* this.execute(f.body, local); return null; }
    catch (e) { if (e instanceof ReturnSignal) return e.value; throw e; }
    finally { this.depth--; this.line = caller; }
  }
}

function runSync(source, inputs, maxSteps) {
  const out = [], it = new Interpreter(t => out.push(t));
  if (maxSteps) it.MAX_STEPS = maxSteps;
  const g = it.run(source);
  let fed = 0, r = g.next();
  while (!r.done) {
    if (r.value.type === "input") {
      if (fed >= inputs.length) throw new PseudoError("Your program asked for too many inputs", it.line);
      r = g.next(inputs[fed++]);
    } else r = g.next();
  }
  return out;
}

/* ---------- friendly errors ---------- */
const HINTS = [
  ["has no value", "Give the variable a value (x = 0 or INPUT x) before using it. Check spelling and capital letters too.", "Variable use karne se pehle usko value do (x = 0 ya INPUT x). Spelling aur capital letters bhi check karo."],
  ["Missing", "A block was opened but never closed. Every IF, WHILE, FOR, FUNCTION and CLASS needs its END line.", "Block shuru kiya par band nahi kiya. Har IF, WHILE, FOR aur FUNCTION ko END line chahiye."],
  ["Expected", "Check that each block ends with the matching END line.", "Dekho ki har block sahi END line se band ho."],
  ["out of range", "List positions start at 0, so the last one is LENGTH(list) - 1.", "List ki position 0 se shuru hoti hai, aakhri position LENGTH(list) - 1 hai."],
  ["infinite loop", "The loop never ends. Make sure something inside it changes the condition.", "Loop khatam hi nahi ho raha. Andar kuch aisa badlo jisse condition false ho jaye."],
  ["recursion", "A function keeps calling itself. Add or fix the base case.", "Function khud ko baar-baar call kar raha hai. Base case lagao ya theek karo."],
  ["Division", "You cannot divide by zero. Check the divisor first with IF.", "Zero se divide nahi kar sakte. Pehle IF se divisor check karo."],
  ["Unknown statement", "Check the spelling. Write one instruction per line.", "Spelling check karo. Ek line mein ek hi instruction likho."],
  ["Cannot understand", "Check for a missing bracket, quote or operator.", "Koi bracket, quote ya operator chhoot gaya hai kya, check karo."],
  ["no field", "Set the field first, for example SELF.name = name inside init. Check the spelling.", "Pehle field set karo, jaise init ke andar SELF.name = name. Spelling bhi check karo."],
  ["no method", "Define it inside the CLASS with FUNCTION, or check the spelling. A child class also gets its parent's methods.", "Method ko CLASS ke andar FUNCTION se banao, ya spelling check karo. Child class ko parent ke methods bhi milte hain."],
  ["Only objects", "This value is not an object. Create one with NEW ClassName(...), and check it is not NOTHING.", "Yeh value object nahi hai. NEW ClassName(...) se banao, aur check karo ki NOTHING to nahi hai."],
  ["SELF", "SELF works only inside a method, to mean the object the method was called on.", "SELF sirf method ke andar chalta hai, jiska matlab hai wahi object jis par method call hua."],
  ["Unknown class", "Define the class with CLASS Name ... END CLASS before using NEW.", "NEW se pehle CLASS Name ... END CLASS se class banao."],
  ["Unknown function", "Define it with FUNCTION, or check the spelling.", "FUNCTION se banao, ya naam ki spelling check karo."],
  ["works only on numbers", "This needs numbers. Text can only be joined with +.", "Yahan numbers chahiye. Text ko sirf + se jod sakte ho."],
];
function hint(message, hinglish) {
  const lower = message.toLowerCase();
  for (const [key, en, hi] of HINTS) if (lower.includes(key.toLowerCase())) return hinglish ? hi : en;
  return hinglish ? "Is line ko dhyan se padho, ya Step mode mein variables dekho." : "Read this line carefully, or use Step to watch the variables.";
}

/* ---------- challenges ---------- */
const C = (title, task, ...cases) => ({ title, task, cases: cases.map(([i, o]) => [i.map(String), o.map(String)]) });
const CHALLENGES = [
  C("Add two numbers", "Read two numbers. Print their sum.", [[2, 3], [5]], [[-4, 4], [0]]),
  C("Square", "Read n. Print n squared.", [[4], [16]], [[-3], [9]]),
  C("Even or odd", "Read n. Print EVEN or ODD.", [[4], ["EVEN"]], [[7], ["ODD"]], [[0], ["EVEN"]]),
  C("Sign of a number", "Read n. Print POSITIVE, NEGATIVE or ZERO.", [[5], ["POSITIVE"]], [[-2], ["NEGATIVE"]], [[0], ["ZERO"]]),
  C("Larger of two", "Read two numbers. Print the larger.", [[3, 9], [9]], [[8, 1], [8]], [[5, 5], [5]]),
  C("Largest of three", "Read three numbers. Print the largest.", [[1, 2, 3], [3]], [[9, 2, 3], [9]], [[1, 7, 3], [7]]),
  C("Absolute value", "Read n. Print its value without the sign.", [[-8], [8]], [[6], [6]]),
  C("Leap year", "Read a year. Print YES if it is a leap year, else NO.", [[2024], ["YES"]], [[1900], ["NO"]], [[2000], ["YES"]], [[2026], ["NO"]]),
  C("Pass or fail", "Read marks. Print PASS if 40 or more, else FAIL.", [[40], ["PASS"]], [[39], ["FAIL"]]),
  C("Count to n", "Read n. Print 1 to n, one per line.", [[3], [1, 2, 3]], [[1], [1]]),
  C("Countdown", "Read n. Print n down to 1, one per line.", [[3], [3, 2, 1]], [[1], [1]]),
  C("Sum to n", "Read n. Print 1 + 2 + ... + n.", [[5], [15]], [[100], [5050]]),
  C("Multiplication table", "Read n. Print n*1 to n*5, one result per line.", [[2], [2, 4, 6, 8, 10]], [[7], [7, 14, 21, 28, 35]]),
  C("Factorial", "Read n. Print n factorial.", [[5], [120]], [[0], [1]]),
  C("Power without ^", "Read a then b. Print a to the power b using a loop.", [[2, 10], [1024]], [[5, 0], [1]]),
  C("Count digits", "Read a positive whole number. Print how many digits it has.", [[5], [1]], [[90210], [5]]),
  C("Sum of digits", "Read a positive whole number. Print the sum of its digits.", [[123], [6]], [[9009], [18]]),
  C("Reverse a number", "Read a positive whole number. Print its digits reversed, as a number.", [[123], [321]], [[40], [4]]),
  C("Palindrome number", "Read a positive number. Print YES if it reads the same backwards, else NO.", [[121], ["YES"]], [[123], ["NO"]]),
  C("Prime check", "Read n. Print PRIME or NOT PRIME.", [[7], ["PRIME"]], [[9], ["NOT PRIME"]], [[1], ["NOT PRIME"]], [[2], ["PRIME"]]),
  C("Count factors", "Read n. Print how many numbers divide it exactly.", [[12], [6]], [[1], [1]]),
  C("GCD", "Read two positive numbers. Print their greatest common divisor.", [[48, 18], [6]], [[7, 5], [1]]),
  C("LCM", "Read two positive numbers. Print their least common multiple.", [[4, 6], [12]], [[7, 5], [35]]),
  C("Fibonacci term", "Terms are 1, 1, 2, 3, 5... Read n. Print the nth term.", [[1], [1]], [[7], [13]]),
  C("Sum of a list", "Read n, then n numbers. Print their total.", [[3, 4, 5, 6], [15]], [[1, 9], [9]]),
  C("Maximum in a list", "Read n, then n numbers. Print the largest.", [[3, 4, 9, 6], [9]], [[2, -5, -2], [-2]]),
  C("Count evens", "Read n, then n numbers. Print how many are even.", [[4, 1, 2, 3, 4], [2]], [[1, 7], [0]]),
  C("Linear search", "Read a target, then n, then n numbers. Print the position (from 0) or -1.", [[5, 3, 1, 5, 9], [1]], [[8, 2, 1, 2], [-1]]),
  C("Smallest first", "Read three numbers. Print them in ascending order, one per line.", [[3, 1, 2], [1, 2, 3]], [[5, 5, 1], [1, 5, 5]]),
  C("Binary digits", "Read a positive number. Print its binary digits as one number.", [[5], [101]], [[8], [1000]]),
  C("Rectangle class", "Make a CLASS Rectangle with init(w, h) and area(). Read w, then h. Create a Rectangle and print its area.", [[3, 4], [12]], [[5, 5], [25]]),
  C("Bank account", "Make a CLASS Account with deposit(x) and withdraw(x). Withdraw only if enough money is there. Read the opening balance, a deposit, then a withdrawal. Print the final balance.", [[100, 50, 30], [120]], [[100, 0, 500], [100]]),
  C("Two counters", "Make a CLASS Counter with a value and increment(). Read n. Make two counters. Increase the first n times and the second once. Print both values, one per line.", [[5], [5, 1]], [[0], [0, 1]]),
  C("Animal and Dog", "Make a CLASS Animal with speak() that returns \"...\". Make CLASS Dog EXTENDS Animal that changes speak() to return \"Woof\". Print speak() of an Animal, then of a Dog.", [[], ["...", "Woof"]]),
  C("Linked list", "Read n, then n numbers. Add each as a new node at the front of a linked list (a CLASS Node with value and next). Then walk from the head and print every value.", [[3, 1, 2, 3], [3, 2, 1]], [[1, 9], [9]]),
];
function same(got, want) {
  if (got.trim().toUpperCase() === want.toUpperCase()) return true;
  const a = Number(got), b = Number(want);
  return got.trim() !== "" && Number.isFinite(a) && Number.isFinite(b) && a === b;
}
function checkChallenge(source, ch) {
  for (let k = 0; k < ch.cases.length; k++) {
    const [inputs, want] = ch.cases[k];
    let out;
    try { out = runSync(source, inputs, 100000); }
    catch (e) {
      if (!(e instanceof PseudoError)) throw e;
      return { ok: false, line: e.line, message: `Test ${k + 1}: error on line ${e.line}: ${e.message}` };
    }
    if (out.length !== want.length || !out.every((x, j) => same(x, want[j])))
      return { ok: false, message: `Test ${k + 1} failed\n  Inputs: ${inputs.join(", ")}\n  Expected: ${want.join(", ")}\n  You printed: ${out.join(", ") || "nothing"}` };
  }
  return { ok: true, message: `All ${ch.cases.length} tests passed. Shabash!` };
}

/* ---------- examples and lessons ---------- */
const EXAMPLES = {
  "Hello and input": 'BEGIN\n    INPUT name\n    PRINT "Hello, " + name\nEND\n',
  "Even or odd": 'INPUT n\nIF n MOD 2 = 0 THEN\n    PRINT n, "is even"\nELSE\n    PRINT n, "is odd"\nEND IF\n',
  "Factorial": 'FUNCTION fact(n)\n    IF n <= 1 THEN\n        RETURN 1\n    END IF\n    RETURN n * fact(n - 1)\nEND FUNCTION\n\nPRINT fact(5)\n',
  "Class and objects": 'CLASS Student\n    FUNCTION init(name, marks)\n        SELF.name = name\n        SELF.marks = marks\n    END FUNCTION\n\n    FUNCTION grade()\n        IF SELF.marks >= 40 THEN\n            RETURN "Pass"\n        END IF\n        RETURN "Fail"\n    END FUNCTION\nEND CLASS\n\nravi = NEW Student("Ravi", 72)\nasha = NEW Student("Asha", 35)\nPRINT ravi.name, ravi.grade()\nPRINT asha.name, asha.grade()\n',
  "Inheritance": 'CLASS Animal\n    FUNCTION init(name)\n        SELF.name = name\n    END FUNCTION\n\n    FUNCTION speak()\n        RETURN SELF.name + " makes a sound"\n    END FUNCTION\nEND CLASS\n\nCLASS Dog EXTENDS Animal\n    FUNCTION init(name)\n        SUPER.init(name)\n        SELF.tricks = 0\n    END FUNCTION\n\n    FUNCTION speak()\n        RETURN SELF.name + " says Woof"\n    END FUNCTION\nEND CLASS\n\na = NEW Animal("Cow")\nd = NEW Dog("Bruno")\nPRINT a.speak()\nPRINT d.speak()\n',
  "Bank account": 'CLASS Account\n    FUNCTION init(balance)\n        SELF.balance = balance\n    END FUNCTION\n\n    FUNCTION deposit(x)\n        SELF.balance = SELF.balance + x\n    END FUNCTION\n\n    FUNCTION withdraw(x)\n        IF x > SELF.balance THEN\n            PRINT "Not enough money"\n        ELSE\n            SELF.balance = SELF.balance - x\n        END IF\n    END FUNCTION\nEND CLASS\n\nacc = NEW Account(100)\nacc.deposit(50)\nacc.withdraw(500)\nacc.withdraw(30)\nPRINT "Balance:", acc.balance\n',
  "Bubble sort": 'SET a TO [5, 2, 9, 1, 3]\nn = LENGTH(a)\nFOR i FROM 0 TO n - 2\n    FOR j FROM 0 TO n - 2 - i\n        IF a[j] > a[j + 1] THEN\n            temp = a[j]\n            a[j] = a[j + 1]\n            a[j + 1] = temp\n        END IF\n    END FOR\nEND FOR\nPRINT a\n',
};
const LESSONS = {
  "Pingala: patterns and recursion": ["Pingala's Chandahshastra studies poetic metres built from two kinds of syllable: laghu (short) and guru (long). Listing every pattern of n syllables is a two-choice problem, much like binary. Recursion does it naturally.",
    'FUNCTION patterns(n, so_far)\n    IF n = 0 THEN\n        PRINT so_far\n    ELSE\n        patterns(n - 1, so_far + "L")\n        patterns(n - 1, so_far + "G")\n    END IF\nEND FUNCTION\n\npatterns(3, "")\n'],
  "Virahanka and Hemachandra: a famous sequence": ["Counting metres of a given length, where a short syllable takes 1 beat and a long one takes 2, leads to 1, 2, 3, 5, 8... Virahanka and Hemachandra described this before Fibonacci.",
    'a = 1\nb = 2\nFOR beats FROM 1 TO 8\n    PRINT beats, "beats:", a, "metres"\n    next = a + b\n    a = b\n    b = next\nEND FOR\n'],
  "Baudhayana: the square root of 2": ["The Baudhayana Sulba Sutra gives a remarkably close value for the diagonal of a unit square: 1 + 1/3 + 1/(3*4) - 1/(3*4*34). Compare it with SQRT(2).",
    'root = 1 + 1/3 + 1/(3*4) - 1/(3*4*34)\nPRINT "Baudhayana:", root\nPRINT "Computer:  ", SQRT(2)\n'],
  "Aryabhata: breaking numbers down": ["Aryabhata's kuttaka (pulveriser) method solves equations by dividing repeatedly. The same repeated-remainder idea finds the greatest common divisor. This program shows only that step.",
    'a = 1071\nb = 462\nWHILE b != 0\n    r = a MOD b\n    a = b\n    b = r\nEND WHILE\nPRINT "GCD is", a\n'],
};

/* ---------- editor highlighting ---------- */
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function highlightLine(line) {
  const re = new RegExp(`("[^"\\n]*"|'[^'\\n]*')|(\\/\\/.*|#.*)|(\\b\\d+(?:\\.\\d+)?\\b)|(\\b(?:${KEYWORDS})\\b)`, "gi");
  let out = "", last = 0, m;
  while ((m = re.exec(line))) {
    out += esc(line.slice(last, m.index));
    out += `<span class="${m[1] ? "s" : m[2] ? "c" : m[3] ? "n" : "k"}">${esc(m[0])}</span>`;
    last = re.lastIndex;
  }
  return out + esc(line.slice(last));
}

/* ---------- flowchart (SVG) ---------- */
function flowchartSVG(program) {
  const W = 210, H = 44, GAP = 30, SIDE = 36;
  const out = []; let mx = 0, my = 0;
  const g = (x, y) => { mx = Math.max(mx, x); my = Math.max(my, y); };
  const label = s => esc(s.length <= 30 ? s : s.slice(0, 27) + "…");
  const measure = body => {
    let left = W / 2, right = W / 2;
    for (const n of body) {
      let l, r;
      if (n.kind === "if") { const a = measure(n.then), b = measure(n.other); l = a[0] + a[1] + SIDE / 2; r = b[0] + b[1] + SIDE / 2; }
      else if (["while", "for", "each", "repeat", "function"].includes(n.kind)) { const a = measure(n.body); l = a[0] + SIDE; r = a[1] + SIDE; }
      else continue;
      left = Math.max(left, l); right = Math.max(right, r);
    }
    return [left, right];
  };
  const line = (pts, arrow = true) => {
    for (let k = 0; k < pts.length; k += 2) g(pts[k], pts[k + 1]);
    const p = []; for (let k = 0; k < pts.length; k += 2) p.push(pts[k] + "," + pts[k + 1]);
    out.push(`<polyline class="fc-line" points="${p.join(" ")}"${arrow ? ' marker-end="url(#fc-ah)"' : ""}/>`);
  };
  const note = (x, y, s) => { g(x + 24, y + 8); out.push(`<text class="fc-note" x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central">${s}</text>`); };
  const box = (x, y, text, shape) => {
    const l = x - W / 2, r = x + W / 2, m = y + H / 2, b = y + H;
    g(r + 10, b + 8);
    if (shape === "diamond") out.push(`<polygon class="fc-box" points="${x},${y - 6} ${r + 8},${m} ${x},${b + 6} ${l - 8},${m}"/>`);
    else if (shape === "io") out.push(`<polygon class="fc-box" points="${l + 14},${y} ${r},${y} ${r - 14},${b} ${l},${b}"/>`);
    else if (shape === "end") out.push(`<rect class="fc-box" x="${l + 30}" y="${y}" width="${W - 60}" height="${H}" rx="${H / 2}"/>`);
    else out.push(`<rect class="fc-box" x="${l}" y="${y}" width="${W}" height="${H}" rx="6"/>`);
    out.push(`<text class="fc-text" x="${x}" y="${m}" text-anchor="middle" dominant-baseline="central">${label(text)}</text>`);
  };
  const block = (body, x, y) => {
    for (const n of body) {
      if (n.kind === "function" || n.kind === "class") continue;
      line([x, y, x, y + GAP]);
      const [ny, flows] = node(n, x, y + GAP);
      y = ny;
      if (!flows) return [y, false];
    }
    return [y, true];
  };
  function node(n, x, y) {
    const mid = y + H / 2, bottom = y + H;
    if (n.kind === "if") {
      box(x, y, n.text, "diamond");
      const a = measure(n.then), b = measure(n.other);
      const lx = x - a[1] - SIDE / 2, rx = x + b[0] + SIDE / 2, top = bottom + 14;
      line([x - W / 2 - 8, mid, lx, mid, lx, top], false);
      line([x + W / 2 + 8, mid, rx, mid, rx, top], false);
      note(x - W / 2 - 24, mid - 10, "Yes"); note(x + W / 2 + 22, mid - 10, "No");
      const [ly, lf] = block(n.then, lx, top), [ry, rf] = block(n.other, rx, top);
      const join = Math.max(ly, ry) + GAP;
      if (lf) line([lx, ly, lx, join, x, join]);
      if (rf) line([rx, ry, rx, join, x, join]);
      return [join, lf || rf];
    }
    if (["while", "for", "each"].includes(n.kind)) {
      const ext = measure(n.body);
      box(x, y, n.text, "diamond");
      note(x + 22, bottom + 16, "Loop");
      const [end, flows] = block(n.body, x, bottom + 6);
      const lx = x - ext[0] - SIDE / 2, rx = x + ext[1] + SIDE / 2;
      if (flows) line([x, end, x, end + 14, lx, end + 14, lx, mid, x - W / 2 - 8, mid]);
      note(x + W / 2 + 26, mid - 10, "Done");
      line([x + W / 2 + 8, mid, rx, mid, rx, end + 30, x, end + 30]);
      return [end + 30, true];
    }
    if (n.kind === "repeat") {
      const ext = measure(n.body);
      const [end, flows] = block(n.body, x, y);
      if (!flows) return [end, false];
      const top = end + GAP;
      line([x, end, x, top]);
      box(x, top, n.until, "diamond");
      const lx = x - ext[0] - SIDE / 2, m = top + H / 2;
      line([x - W / 2 - 8, m, lx, m, lx, y, x, y]);
      note(x - W / 2 - 24, m - 10, "No"); note(x + 18, top + H + 14, "Yes");
      return [top + H + 6, true];
    }
    const shape = { print: "io", input: "io", return: "end" }[n.kind] || "rect";
    box(x, y, n.text, shape);
    return [bottom, n.kind !== "return"];
  }
  let xoff = 0;
  const parts = [["START", program, "END"]];
  for (const n of program) {
    if (n.kind === "function") parts.push([n.text, n.body, "END FUNCTION"]);
    if (n.kind === "class") for (const m of Object.values(n.methods)) parts.push([n.name + "." + m.text.replace(/^FUNCTION\s+/i, ""), m.body, "END METHOD"]);
  }
  for (const [title, body, finish] of parts) {
    const [left, right] = measure(body);
    const x = xoff + left + 30;
    box(x, 20, title, "end");
    const [y, flows] = block(body, x, 20 + H);
    if (flows) { line([x, y, x, y + GAP]); box(x, y + GAP, finish, "end"); }
    xoff = x + right + 40;
  }
  const w = Math.ceil(mx + 30), h = Math.ceil(my + 30);
  return `<svg class="fc" xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Flowchart of your program"><defs><marker id="fc-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" class="fc-arrow"/></marker></defs>${out.join("")}</svg>`;
}

export { Parser, Interpreter, PseudoError, Stopped, runSync, show, repr, hint, CHALLENGES, EXAMPLES, LESSONS, checkChallenge, flowchartSVG, highlightLine, esc };
