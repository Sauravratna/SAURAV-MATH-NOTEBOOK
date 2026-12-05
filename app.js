// app.js : reads commands and shows output
const vars = {};
let count = 1;
const notebook = document.getElementById("notebook");

// 1. split text into tokens
function tokenize(src) {
  const re = /\s*(\d+(?:\.\d+)?|[A-Za-z][A-Za-z0-9]*|\/\/|[-+*\/^.=,;()\[\]{}])/y;
  const text = src.replace(/\(\*[\s\S]*?\*\)/g, " ").trimEnd();
  const tokens = [];
  let line = 0;
  re.lastIndex = 0;
  while (re.lastIndex < text.length) {
    const start = re.lastIndex, m = re.exec(text);
    if (!m) throw new Error("Unknown symbol: " + text.slice(start).trim()[0]);
    const newLine = m[0].slice(0, -m[1].length).includes("\n");
    tokens.push({ v: m[1], newLine });
  }
  return tokens;
}

// 2. calculation with numbers and lists
function combine(a, b, f) {
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) throw new Error("Dimensions do not match");
    return a.map((v, i) => combine(v, b[i], f));
  }
  if (Array.isArray(a)) return a.map(v => combine(v, b, f));
  if (Array.isArray(b)) return b.map(v => combine(a, v, f));
  if (typeof a !== "number" || typeof b !== "number") throw new Error("Only numbers can be calculated");
  const r = f(a, b);
  if (!Number.isFinite(r)) throw new Error("Math error (division by zero?)");
  return r;
}

function call(name, args) {
  if (name === "MatrixForm") return { form: args[0] };
  if (name === "CharacteristicPolynomial") return { poly: M.CharCoefficients(args[0]), x: args[1].symbol };
  if (!Object.hasOwn(M, name) || name === "CharCoefficients") throw new Error("Unknown command: " + name);
  return M[name](...args);
}

// 3. parser
function run(tokens) {
  let i = 0, depth = 0;
  const results = [];
  const peek = () => tokens[i] && (depth === 0 && tokens[i].newLine ? undefined : tokens[i].v);
  const next = () => tokens[i++].v;
  const expect = t => {
    if (!tokens[i] || tokens[i].v !== t) throw new Error('Missing "' + t + '"');
    i++;
  };
  const list = close => {
    const items = [];
    depth++;
    while (tokens[i] && tokens[i].v !== close) {
      items.push(expression());
      if (tokens[i] && tokens[i].v === ",") i++; else break;
    }
    expect(close);
    depth--;
    return items;
  };
  function primary() {
    if (!tokens[i]) throw new Error("Incomplete command");
    const t = next();
    if (/^\d/.test(t)) return Number(t);
    if (t === "{") return list("}");
    if (t === "(") {
      depth++;
      const v = expression();
      expect(")");
      depth--;
      return v;
    }
    if (/^[A-Za-z]/.test(t)) {
      if (peek() === "[") { i++; return call(t, list("]")); }
      return Object.hasOwn(vars, t) ? vars[t] : { symbol: t };
    }
    throw new Error("Unexpected: " + t);
  }
  function power() {
    const v = primary();
    if (peek() !== "^") return v;
    i++;
    return combine(v, unary(), (a, b) => a ** b);
  }
  function unary() {
    if (peek() === "-") { i++; return combine(-1, unary(), (a, b) => a * b); }
    return power();
  }
  function dot() {
    let v = unary();
    while (peek() === ".") { i++; v = M.Dot(v, unary()); }
    return v;
  }
  function term() {
    let v = dot();
    for (;;) {
      const t = peek();
      if (t === "*") { i++; v = combine(v, dot(), (a, b) => a * b); }
      else if (t === "/") { i++; v = combine(v, dot(), (a, b) => a / b); }
      else if (t && /^[\dA-Za-z({]/.test(t)) v = combine(v, dot(), (a, b) => a * b); // 11 A
      else return v;
    }
  }
  function sum() {
    let v = term();
    while (peek() === "+" || peek() === "-") {
      const op = next();
      v = combine(v, term(), op === "+" ? (a, b) => a + b : (a, b) => a - b);
    }
    return v;
  }
  function expression() {
    let v = sum();
    while (tokens[i] && tokens[i].v === "//") { i++; v = call(next(), [v]); }
    return v;
  }
  while (i < tokens.length) {
    if (tokens[i].v === ";") { i++; continue; }
    let name = null;
    if (tokens[i + 1] && tokens[i + 1].v === "=") { name = tokens[i].v; i += 2; }
    const value = expression();
    if (name) vars[name] = value.form || value;
    const hidden = tokens[i] && tokens[i].v === ";";
    results.push(hidden ? null : value);
    if (tokens[i] && !hidden && !tokens[i].newLine) throw new Error("Unexpected: " + tokens[i].v);
  }
  return results;
}

// 4. showing results
function num(v) {
  if (Number.isInteger(v)) return String(v);
  for (let d = 2; d <= 1000; d++) {
    const n = Math.round(v * d);
    if (n !== 0 && Math.abs(v - n / d) < 1e-10) return n + "/" + d;
  }
  return String(Number(v.toPrecision(6)));
}
function show(v) {
  if (typeof v === "number") return num(v);
  if (Array.isArray(v)) return "{" + v.map(show).join(", ") + "}";
  if (v.symbol) return v.symbol;
  if (v.form) {
    const rows = v.form.map(r => "<tr>" + [].concat(r).map(c => "<td>" + show(c) + "</td>").join("") + "</tr>");
    return '<table class="matrix">' + rows.join("") + "</table>";
  }
  if (v.poly) {
    let s = "";
    v.poly.forEach((c, p) => {
      if (c === 0) return;
      const size = Math.abs(c);
      const x = p === 0 ? "" : v.x + (p > 1 ? "<sup>" + p + "</sup>" : "");
      const body = x && size === 1 ? x : num(size) + (x ? " " + x : "");
      s += s ? (c < 0 ? " - " : " + ") + body : (c < 0 ? "-" : "") + body;
    });
    return s || "0";
  }
  const im = num(Math.abs(v.im)) + " i";
  if (v.re === 0) return (v.im < 0 ? "-" : "") + im;
  return num(v.re) + (v.im < 0 ? " - " : " + ") + im;
}

// 5. cells
function addOutput(after, label, html) {
  const out = document.createElement("div");
  out.className = "out";
  out.innerHTML = '<span class="label">' + label + '</span><div class="result">' + html + "</div>";
  after.after(out);
  return out;
}

function evaluate(cell) {
  const box = cell.querySelector("textarea");
  while (cell.nextElementSibling && cell.nextElementSibling.className === "out") cell.nextElementSibling.remove();
  const first = count;
  cell.querySelector(".label").textContent = "In[" + first + "]:=";
  let last = cell;
  try {
    const results = run(tokenize(box.value));
    results.forEach((v, k) => {
      if (v !== null) last = addOutput(last, "Out[" + (first + k) + "]=", show(v));
    });
    count += results.length || 1;
  } catch (e) {
    const msg = e.message.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    last = addOutput(last, "", '<span style="color:#c00">' + msg + "</span>");
    count++;
  }
  let nextCell = last.nextElementSibling;
  if (!nextCell) nextCell = addCell();
  nextCell.querySelector("textarea").focus();
}

function fit(box) {
  box.style.height = "auto";
  box.style.height = box.scrollHeight + "px";
}

function setup(cell) {
  const box = cell.querySelector("textarea");
  const button = document.createElement("button");
  button.textContent = "▶";
  button.title = "Run";
  button.style.cssText = "align-self:flex-start;border:0;background:none;cursor:pointer;font-size:16px";
  button.onclick = () => evaluate(cell);
  cell.append(button);
  box.addEventListener("input", () => fit(box));
  box.addEventListener("keydown", e => {
    if (e.key === "Enter" && e.shiftKey) { e.preventDefault(); evaluate(cell); }
  });
  fit(box);
}

function addCell() {
  const cell = document.createElement("div");
  cell.className = "cell";
  cell.innerHTML = '<span class="label">In[' + count + ']:=</span><textarea rows="1" spellcheck="false" autocapitalize="off" autocorrect="off"></textarea>';
  notebook.append(cell);
  setup(cell);
  return cell;
}

const style = document.createElement("style");
style.textContent = ".matrix{border-left:2px solid;border-right:2px solid;border-radius:10px;padding:0 6px}.matrix td{padding:0 8px;text-align:center}";
document.head.append(style);
notebook.querySelectorAll(".cell").forEach(setup);
