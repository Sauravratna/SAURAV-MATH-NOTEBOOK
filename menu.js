// menu.js : menu bar actions
let active = notebook.querySelector("textarea");
notebook.addEventListener("focusin", e => { if (e.target.tagName === "TEXTAREA") active = e.target; });

const box = () => active && active.isConnected ? active : addCell().querySelector("textarea");

function insert(text) {
  const t = box();
  t.setRangeText(text, t.selectionStart, t.selectionEnd, "end");
  fit(t);
  t.focus();
}

function popup(html) {
  const d = document.createElement("dialog");
  d.innerHTML = html + '<p><button class="close">Close</button></p>';
  document.body.append(d);
  d.querySelector(".close").onclick = () => d.close();
  d.onclose = () => d.remove();
  d.showModal();
  return d;
}

function matrixDialog() {
  const d = popup('<b>Insert Matrix</b><p>Name <input id="mn" value="A" size="3"> Rows <input id="mr" type="number" value="3" min="1" max="8"> Columns <input id="mc" type="number" value="3" min="1" max="8"></p><div id="grid"></div><p><button id="ok">Insert</button></p>');
  const $ = s => d.querySelector(s);
  const size = s => Math.min(8, Math.max(1, parseInt($(s).value) || 1));
  const draw = () => {
    $("#grid").innerHTML = Array.from({ length: size("#mr") }, () =>
      "<div>" + '<input class="v" inputmode="text" size="3">'.repeat(size("#mc")) + "</div>").join("");
  };
  $("#mr").oninput = $("#mc").oninput = draw;
  draw();
  $("#ok").onclick = () => {
    const rows = [...$("#grid").children].map(r =>
      "{" + [...r.children].map(c => c.value.trim() || "0").join(",") + "}");
    const name = $("#mn").value.trim();
    d.close();
    insert((name ? name + " = " : "") + "{" + rows.join(",") + "}");
  };
}

function currentCell() { return box().closest(".cell"); }

function clearOutputs() { notebook.querySelectorAll(".out").forEach(o => o.remove()); }

function newNotebook() {
  if (!confirm("Clear everything?")) return;
  notebook.innerHTML = "";
  Object.keys(vars).forEach(k => delete vars[k]);
  count = 1;
  active = addCell().querySelector("textarea");
}

function save() {
  const text = [...notebook.querySelectorAll("textarea")].map(t => t.value).filter(Boolean).join("\n\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  a.download = "notebook.txt";
  a.click();
}

function open() {
  const f = document.createElement("input");
  f.type = "file";
  f.accept = ".txt";
  f.onchange = async () => {
    const parts = (await f.files[0].text()).split("\n\n");
    parts.forEach(p => {
      const t = addCell().querySelector("textarea");
      t.value = p;
      fit(t);
    });
  };
  f.click();
}

function zoom(step) {
  const now = parseInt(notebook.dataset.size || 16);
  const size = Math.min(26, Math.max(12, now + step));
  notebook.dataset.size = size;
  document.getElementById("zoom").textContent = "#notebook textarea, #notebook .result { font-size: " + size + "px }";
  notebook.querySelectorAll("textarea").forEach(fit);
}

function deleteCell() {
  const cell = currentCell();
  while (cell.nextElementSibling && cell.nextElementSibling.className === "out") cell.nextElementSibling.remove();
  cell.remove();
  const last = [...notebook.querySelectorAll("textarea")].pop();
  active = last || addCell().querySelector("textarea");
}

function evaluateAll() {
  [...notebook.querySelectorAll(".cell")].forEach(c => { if (c.querySelector("textarea").value.trim()) evaluate(c); });
}

const commands = ["Det[A]", "Inverse[A]", "Transpose[A]", "Tr[A]", "MatrixRank[A]", "RowReduce[A]",
  "NullSpace[A]", "LinearSolve[A, {1,2,3}]", "Eigenvalues[A]", "Eigenvectors[A]", "Eigensystem[A]",
  "CharacteristicPolynomial[A, x]", "MatrixPower[A, 2]", "MatrixExp[A]", "Adjugate[A]", "Minors[A]",
  "Dimensions[A]", "IdentityMatrix[3]", "DiagonalMatrix[{1,2,3}]", "ConstantArray[0, {3,3}]",
  "A . A", "A // MatrixForm"];

function palette() {
  const d = popup("<b>Matrix Commands</b><br>" + commands.map(c => '<button class="cmd">' + c + "</button>").join(""));
  d.querySelectorAll(".cmd").forEach(b => b.onclick = () => { d.close(); insert(b.textContent); });
}

const help = () => popup("<b>Help</b><p>1. Insert → Matrix<br>2. ▶ or Shift+Enter to run<br>3. Palettes → pick a command<br>4. Add ; to hide output</p>");

const menus = {
  File: [["New", newNotebook], ["Open", open], ["Save", save], ["Print", () => print()]],
  Edit: [["Undo", () => { box().focus(); document.execCommand("undo"); }],
    ["Copy Cell", () => navigator.clipboard.writeText(box().value)],
    ["Clear Cell", () => { box().value = ""; fit(box()); }]],
  Insert: [["Matrix...", matrixDialog], ["Identity Matrix", () => insert("IdentityMatrix[3]")],
    ["New Cell", () => addCell().querySelector("textarea").focus()]],
  Format: [["Bigger Text", () => zoom(2)], ["Smaller Text", () => zoom(-2)]],
  Cell: [["Delete Cell", deleteCell], ["Delete All Outputs", clearOutputs]],
  Graphics: [["Coming soon", () => popup("<p>Graph feature is not ready yet.</p>")]],
  Evaluation: [["Evaluate Cell", () => evaluate(currentCell())], ["Evaluate Notebook", evaluateAll],
    ["Clear Variables", () => Object.keys(vars).forEach(k => delete vars[k])]],
  Palettes: [["Matrix Commands", palette]],
  Window: [["Full Screen", () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()]],
  Help: [["How to use", help]]
};

const css = document.createElement("style");
css.textContent = ".drop{position:fixed;z-index:5;background:#fff;border:1px solid #999;box-shadow:0 4px 12px #0004;min-width:170px}" +
  ".drop button{display:block;width:100%;border:0;background:none;text-align:left;padding:8px 12px;cursor:pointer}.drop button:hover{background:#d6e8ff}" +
  "dialog{margin:auto;padding:16px;max-width:95vw;border:1px solid #999;border-radius:6px}dialog input{margin:2px;padding:4px}" +
  "#mr,#mc{width:52px}dialog button{padding:6px 10px;margin:3px}";
const zoomStyle = document.createElement("style");
zoomStyle.id = "zoom";
document.head.append(css, zoomStyle);

let drop = null, openName = "";
function closeMenu() { if (drop) drop.remove(); drop = null; openName = ""; }

document.querySelectorAll(".menubar button").forEach(b => b.onclick = e => {
  e.stopPropagation();
  const name = b.textContent, same = name === openName;
  closeMenu();
  if (same) return;
  openName = name;
  drop = document.createElement("div");
  drop.className = "drop";
  menus[name].forEach(([label, action]) => {
    const item = document.createElement("button");
    item.textContent = label;
    item.onclick = () => { closeMenu(); action(); };
    drop.append(item);
  });
  document.body.append(drop);
  const r = b.getBoundingClientRect();
  drop.style.top = r.bottom + "px";
  drop.style.left = Math.max(0, Math.min(r.left, innerWidth - drop.offsetWidth)) + "px";
});
document.addEventListener("click", closeMenu);
// show In[n] only after a cell is run
css.textContent += ".cell:not(.done) > .label { visibility: hidden }";
const runCell = evaluate;
evaluate = cell => { cell.classList.add("done"); runCell(cell); };

// each new matrix goes on its own line
const insertText = insert;
insert = text => {
  const t = box();
  const before = t.value.slice(0, t.selectionStart);
  if (text.includes("{{") && before.trim() && !before.endsWith("\n")) text = "\n" + text;
  insertText(text);
};

// name box starts empty: type any name
menus.Insert[0][1] = () => {
  matrixDialog();
  const name = document.getElementById("mn");
  name.value = "";
  name.size = 10;
  name.placeholder = "name";
};
// show matrices in the input cell as a real matrix
css.textContent += ".view{flex:1;min-width:0;overflow-x:auto;white-space:pre-wrap;cursor:text;font:bold 16px/24px 'Courier New',monospace}" +
  ".view table{display:inline-table;vertical-align:middle;margin:4px 2px;border-left:2px solid;border-right:2px solid;border-radius:12px;padding:0 4px}" +
  ".view td{padding:0 8px;text-align:center}";

const matrixText = /\{\s*\{[^{}]*\}(?:\s*,\s*\{[^{}]*\})*\s*\}/g;

function toTable(m) {
  const rows = m.match(/\{[^{}]*\}/g).map(r =>
    "<tr>" + r.slice(1, -1).split(",").map(v => "<td>" + v.trim() + "</td>").join("") + "</tr>");
  return "<table>" + rows.join("") + "</table>";
}

function showText(t) {
  const view = t.parentElement.querySelector(".view");
  if (view) view.remove();
  t.style.display = "";
  fit(t);
}

function showMatrix(t) {
  showText(t);
  if (!t.value.match(matrixText)) return;
  const v = document.createElement("div");
  v.className = "view";
  v.innerHTML = t.value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(matrixText, toTable);
  v.onclick = () => { showText(t); t.focus(); };
  t.after(v);
  t.style.display = "none";
}

notebook.addEventListener("focusout", e => { if (e.target.tagName === "TEXTAREA") showMatrix(e.target); });

const insertPlain = insert;
insert = text => {
  const t = box();
  const isMatrix = /^\w+ = \{\{/.test(text);
  showText(t);
  insertPlain(isMatrix ? text + ";" : text);
  if (isMatrix) { t.blur(); showMatrix(t); }
};

menus.Edit.forEach(item => {
  const action = item[1];
  item[1] = () => { showText(box()); action(); };
});
// Prime, PrimeQ and Table
const isPrime = n => {
  if (!Number.isInteger(n) || n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
};
M.PrimeQ = n => ({ symbol: isPrime(n) ? "True" : "False" });
M.Prime = n => {
  if (!Number.isInteger(n) || n < 1 || n > 100000) throw new Error("Prime needs a whole number from 1 to 100000");
  let k = 1;
  for (let found = 0; found < n; ) if (isPrime(++k)) found++;
  return k;
};

// split tokens at the top-level commas
function splitArgs(tokens) {
  const parts = [[]];
  let depth = 0;
  tokens.forEach(t => {
    if ("([{".includes(t.v)) depth++;
    if (")]}".includes(t.v)) depth--;
    if (t.v === "," && depth === 0) parts.push([]);
    else parts[parts.length - 1].push({ v: t.v, newLine: false });
  });
  return parts;
}

function makeTable(body, range) {
  const bad = new Error("Use: Table[expression, {n, 1, 10}]");
  if (!range.length || range[0].v !== "{" || range[range.length - 1].v !== "}") throw bad;
  const [name, ...rest] = splitArgs(range.slice(1, -1));
  const limits = rest.map(part => run(part)[0]);
  if (!name[0] || !limits.length || !limits.every(Number.isFinite)) throw bad;
  const [from, to, step = 1] = limits.length === 1 ? [1, limits[0]] : limits;
  if (step === 0 || (to - from) / step > 1000) throw new Error("Table is too long");
  const n = name[0].v, had = Object.hasOwn(vars, n), old = vars[n], list = [];
  try {
    for (let k = from; step > 0 ? k <= to : k >= to; k += step) {
      vars[n] = k;
      list.push(run(body.slice())[0]);
    }
  } finally {
    if (had) vars[n] = old; else delete vars[n];
  }
  return list;
}

let tableId = 0;
const runPlain = run;
run = tokens => {
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].v !== "Table" || !tokens[i + 1] || tokens[i + 1].v !== "[") continue;
    let depth = 1, j = i + 2;
    for (; j < tokens.length; j++) {
      if (tokens[j].v === "[") depth++;
      if (tokens[j].v === "]" && --depth === 0) break;
    }
    if (depth) throw new Error('Missing "]"');
    const args = splitArgs(tokens.slice(i + 2, j));
    if (args.length !== 2) throw new Error("Use: Table[expression, {n, 1, 10}]");
    const id = "tableResult" + tableId++;
    Object.defineProperty(vars, id, { get: () => makeTable(args[0], args[1]), configurable: true });
    tokens.splice(i, j - i + 1, { v: id, newLine: tokens[i].newLine });
  }
  return runPlain(tokens);
};

commands.push("Table[Prime[n], {n, 1, 10}]", "PrimeQ[7]");
// Complement, Partition and TableForm
M.Complement = (first, ...others) => {
  const remove = new Set(others.flat());
  return [...new Set(first)].filter(v => !remove.has(v)).sort((a, b) => a - b);
};
M.Partition = (list, n) => {
  if (!Array.isArray(list) || !Number.isInteger(n) || n < 1) throw new Error("Use: Partition[list, 7]");
  return Array.from({ length: Math.floor(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));
};
M.TableForm = list => ({ table: list });

const showPlain = show;
show = v => {
  if (!v || !v.table) return showPlain(v);
  const rows = [].concat(v.table).map(r =>
    "<tr>" + [].concat(r).map(c => '<td style="padding:1px 18px 1px 0;text-align:left">' + show(c) + "</td>").join("") + "</tr>");
  return "<table>" + rows.join("") + "</table>";
};

// TableAlignments -> Left is accepted (tables are always left aligned)
const tokenizePlain = tokenize;
tokenize = src => tokenizePlain(src.replace(/,\s*TableAlignments\s*(->|→)\s*Left/g, ""));

commands.push("Complement[{1,2,3,4}, {2}]", "Partition[{1,2,3,4}, 2]", "TableForm[{{1,2},{3,4}}]");
// functions, constants and numerical integration
const mapNum = f => function g(v) {
  if (Array.isArray(v)) return v.map(g);
  const r = typeof v === "number" ? f(v) : NaN;
  if (!Number.isFinite(r)) throw new Error("Math error: result is not a real number");
  return r;
};
["Sin", "Cos", "Tan", "Exp", "Log", "Abs"].forEach(n => M[n] = mapNum(Math[n.toLowerCase()]));
M.Sqrt = mapNum(v => Math.sqrt(v < 0 && v > -1e-9 ? 0 : v));
M.N = v => ({ symbol: typeof v === "number" ? String(Number(v.toPrecision(6))) : show(v) });
Object.defineProperty(vars, "Pi", { value: Math.PI });
Object.defineProperty(vars, "E", { value: Math.E });

// Gauss-Legendre points on 0..1
function gauss(n) {
  return Array.from({ length: n }, (_, i) => {
    let x = Math.cos(Math.PI * (i + 0.75) / (n + 0.5)), d;
    for (let k = 0; k < 50; k++) {
      let p = 1, q = 0;
      for (let j = 1; j <= n; j++) [p, q] = [((2 * j - 1) * x * p - (j - 1) * q) / j, p];
      d = n * (x * p - q) / (x * x - 1);
      x -= p / d;
    }
    return [(x + 1) / 2, 1 / ((1 - x * x) * d * d)];
  });
}

const valueOf = tokens => {
  const v = run(tokens.slice())[0];
  if (typeof v !== "number") throw new Error("Integral needs numbers (check the variable names)");
  return v;
};

function integrate(body, ranges) {
  const bad = new Error("Use: Integrate[f, {x, 0, 1}]  (limits are required)");
  if (!ranges.length || ranges.length > 3) throw bad;
  const limits = ranges.map(r => {
    if (!r.length || r[0].v !== "{" || r[r.length - 1].v !== "}") throw bad;
    const parts = splitArgs(r.slice(1, -1));
    if (parts.length !== 3 || parts[0].length !== 1) throw bad;
    return { name: parts[0][0].v, from: parts[1], to: parts[2] };
  });
  const total = (level, points) => {
    if (level === limits.length) return valueOf(body);
    const { name, from, to } = limits[level];
    const a = valueOf(from), b = valueOf(to);
    const had = Object.hasOwn(vars, name), old = vars[name];
    let sum = 0;
    points.forEach(([t, w]) => {
      // this substitution keeps square-root end points accurate
      vars[name] = a + (b - a) * t * t * (3 - 2 * t);
      sum += w * 6 * t * (1 - t) * total(level + 1, points);
    });
    if (had) vars[name] = old; else delete vars[name];
    return sum * (b - a);
  };
  const n = [64, 32, 18][limits.length - 1];
  const result = total(0, gauss(n));
  if (Math.abs(result - total(0, gauss(n - 5))) > 1e-5 * (1 + Math.abs(result)))
    throw new Error("Cannot calculate this integral accurately");
  return clean(result);
}

const runBeforeIntegral = run;
run = tokens => {
  for (let i = 0; i < tokens.length; i++) {
    if ((tokens[i].v === "Pi" || tokens[i].v === "E") && tokens[i + 1] && tokens[i + 1].v === "=")
      throw new Error(tokens[i].v + " is a constant, use another name");
    if (!/^N?Integrate$/.test(tokens[i].v) || !tokens[i + 1] || tokens[i + 1].v !== "[") continue;
    let depth = 1, j = i + 2;
    for (; j < tokens.length; j++) {
      if (tokens[j].v === "[") depth++;
      if (tokens[j].v === "]" && --depth === 0) break;
    }
    if (depth) throw new Error('Missing "]"');
    const [body, ...ranges] = splitArgs(tokens.slice(i + 2, j));
    const id = "integralResult" + tableId++;
    Object.defineProperty(vars, id, { get: () => integrate(body, ranges), configurable: true });
    tokens.splice(i, j - i + 1, { v: id, newLine: tokens[i].newLine });
  }
  return runBeforeIntegral(tokens);
};

// show integral, root and power signs in the input cell
css.textContent += ".int{display:inline-flex;align-items:center;vertical-align:middle;margin:4px 2px}.int b{font:44px/1 serif}" +
  ".lim{display:inline-flex;flex-direction:column;justify-content:space-between;gap:14px;font-size:12px;line-height:16px}" +
  ".root{border-top:1.5px solid;padding:0 2px}" +
  ".pal{position:fixed;right:6px;bottom:28px;z-index:4;width:232px;display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:6px;background:#f3f3f3;border:1px solid #999;box-shadow:0 4px 12px #0004}" +
  ".pal button{height:38px;border:1px solid #bbb;background:#fff;font-size:15px;cursor:pointer}.pal .head{grid-column:1/-1;display:flex;justify-content:space-between;font-size:12px}" +
  ".pal .head button{height:20px;font-size:12px}";

// read "name[ ... ]" starting at position i
function readCall(s, i) {
  const open = s.indexOf("[", i);
  const args = [""];
  let depth = 0;
  for (let k = open; k < s.length; k++) {
    const c = s[k];
    if ("[{(".includes(c) && ++depth === 1) continue;
    if ("]})".includes(c) && --depth === 0) return { args, end: k + 1 };
    if (c === "," && depth === 1) args.push("");
    else args[args.length - 1] += c;
  }
  return null;
}

function pretty(s) {
  let out = "";
  for (let i = 0; i < s.length; ) {
    const m = /^(N?Integrate|Sqrt)\[/.exec(s.slice(i));
    const call = m && readCall(s, i);
    if (call && m[1] === "Sqrt") {
      out += '√<span class="root">' + pretty(call.args.join(",")) + "</span>";
      i = call.end;
      continue;
    }
    if (call) {
      const ranges = call.args.slice(1).map(r => readCall("r[" + r.trim().slice(1, -1) + "]", 0));
      if (ranges.length && ranges.every(r => r && r.args.length === 3)) {
        const signs = ranges.map(r => '<span class="int"><b>∫</b><span class="lim"><span>' + pretty(r.args[2].trim()) +
          "</span><span>" + pretty(r.args[1].trim()) + "</span></span></span>").join("");
        const d = ranges.map(r => " ⅆ" + pretty(r.args[0].trim())).reverse().join("");
        out += signs + " " + pretty(call.args[0].trim()) + d;
        i = call.end;
        continue;
      }
    }
    const p = /^\^(\w+)/.exec(s.slice(i));
    if (p) { out += "<sup>" + p[1] + "</sup>"; i += p[0].length; continue; }
    const c = s[i++];
    out += c === "&" ? "&amp;" : c === "<" ? "&lt;" : c;
  }
  return out.replace(/\bPi\b/g, "π");
}

showMatrix = t => {
  showText(t);
  if (!t.value.match(matrixText) && !/Integrate\[|Sqrt\[/.test(t.value)) return;
  const v = document.createElement("div");
  v.className = "view";
  v.innerHTML = pretty(t.value).replace(matrixText, toTable);
  v.onclick = () => { showText(t); t.focus(); };
  t.after(v);
  t.style.display = "none";
};

// integral form
function integralDialog(levels) {
  const names = ["x", "y", "z"].slice(0, levels);
  const d = popup("<b>Integral</b><p>Function <input id='fn' size='18' placeholder='x*Exp[x]'></p>" +
    names.map(n => "<p>" + n + " : from <input class='lo' size='9'> to <input class='hi' size='9'></p>").join("") +
    "<p><label><input type='checkbox' id='num' checked> decimal answer (// N)</label></p><p><button id='ok'>Insert</button></p>");
  const lo = d.querySelectorAll(".lo"), hi = d.querySelectorAll(".hi");
  d.querySelector("#ok").onclick = () => {
    const ranges = names.map((n, i) => "{" + n + ", " + (lo[i].value.trim() || "0") + ", " + (hi[i].value.trim() || "1") + "}");
    const text = "Integrate[" + (d.querySelector("#fn").value.trim() || "1") + ", " + ranges.join(", ") + "]" +
      (d.querySelector("#num").checked ? " // N" : "");
    d.close();
    const t = box();
    showText(t);
    const before = t.value.slice(0, t.selectionStart);
    insert((before.trim() && !before.endsWith("\n") ? "\n" : "") + text);
    t.blur();
    showMatrix(t);
  };
}

// symbol palette: [button, text to insert, cursor steps back]
const symbols = [["∫", 1], ["∬", 2], ["∭", 3], ["√", "Sqrt[]", 1], ["xⁿ", "^"], ["a/b", "()/()", 4], ["π", "Pi"], ["e", "E"],
  ["eˣ", "Exp[]", 1], ["ln", "Log[]", 1], ["sin", "Sin[]", 1], ["cos", "Cos[]", 1], ["tan", "Tan[]", 1], ["|x|", "Abs[]", 1],
  ["( )", "()", 1], ["[ ]", "[]", 1], ["{ }", "{}", 1], ["×", "*"], ["// N", " // N"], ["↵", "\n"]];

function symbolPalette() {
  if (document.querySelector(".pal")) return;
  const pal = document.createElement("div");
  pal.className = "pal";
  pal.innerHTML = '<div class="head"><b>Math Symbols</b><button>✕</button></div>';
  pal.querySelector("button").onclick = () => pal.remove();
  symbols.forEach(([label, text, back]) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.onpointerdown = b.onmousedown = e => e.preventDefault(); // keep the cursor in the cell
    b.onclick = () => {
      if (typeof text === "number") return integralDialog(text);
      insert(text);
      const t = box();
      if (back) t.selectionStart = t.selectionEnd = t.selectionStart - back;
    };
    pal.append(b);
  });
  document.body.append(pal);
}

menus.Palettes.push(["Math Symbols", symbolPalette]);
menus.Insert.push(["Integral...", () => integralDialog(1)]);
// accept typed signs: √( ), x², x³, π, −
function normalize(s) {
  s = s.replace(/²/g, "^2").replace(/³/g, "^3").replace(/π/g, " Pi ").replace(/−/g, "-");
  for (let i = s.lastIndexOf("√"); i >= 0; i = s.lastIndexOf("√")) {
    const rest = s.slice(i + 1).trimStart();
    let inside, after;
    if (rest[0] === "(" || rest[0] === "[") {
      let depth = 0, k = 0;
      for (; k < rest.length; k++) {
        if ("([".includes(rest[k])) depth++;
        if (")]".includes(rest[k]) && --depth === 0) break;
      }
      if (depth) throw new Error("A bracket is not closed after √");
      inside = rest.slice(1, k);
      after = rest.slice(k + 1);
    } else {
      const m = /^(\d+(\.\d+)?|[A-Za-z]\w*)/.exec(rest);
      if (!m) throw new Error("Write something after √, like √(25-x^2)");
      inside = m[0];
      after = rest.slice(m[0].length);
    }
    s = s.slice(0, i) + "Sqrt[" + inside + "]" + after;
  }
  return s;
}

const tokenizeBeforeSigns = tokenize;
tokenize = src => tokenizeBeforeSigns(normalize(src));

const prettyBeforeSigns = pretty;
pretty = s => {
  try { s = normalize(s); } catch (e) { /* still typing */ }
  return prettyBeforeSigns(s);
};

const showMatrixBeforeSigns = showMatrix;
showMatrix = t => {
  if (/[√²³]/.test(t.value)) {
    try { t.value = normalize(t.value); } catch (e) { /* keep as typed */ }
  }
  showMatrixBeforeSigns(t);
};
// user functions f[x_] = ..., Limit, == and True/False
const funcs = {};

const tokenizeBeforeLimit = tokenize;
tokenize = src => {
  src = src.replace(/→/g, "->");
  src = src.replace(/(^|[;\n])[ \t]*([A-Za-z]\w*)\[\s*([A-Za-z]\w*)_\s*\]\s*:?=([^;\n]*)/g, (all, lead, name, param, body) => {
    if (!body.trim()) throw new Error("Write the formula after = for " + name);
    funcs[name] = { param, body: body.trim() };
    return lead;
  });
  return tokenizeBeforeLimit(src.replace(/->/g, " To ").replace(/==/g, " Eq "));
};

const callBeforeFunctions = call;
call = (name, args) => {
  const fn = funcs[name];
  if (!fn) return callBeforeFunctions(name, args);
  if (args.length !== 1) throw new Error(name + " needs exactly one value");
  const had = Object.hasOwn(vars, fn.param), old = vars[fn.param];
  vars[fn.param] = args[0];
  try { return run(tokenize(fn.body))[0]; }
  finally { if (had) vars[fn.param] = old; else delete vars[fn.param]; }
};

const limitNumber = tokens => {
  const v = run(tokens.map(t => ({ v: t.v, newLine: false })))[0];
  if (typeof v !== "number") throw new Error("Limit needs numbers here");
  return v;
};

function limit(body, rangeTokens, dirTokens) {
  const bad = new Error("Use: Limit[f, x -> a]  or  Limit[f, x -> a, Direction -> 1]");
  if (!rangeTokens || rangeTokens.length < 3 || rangeTokens[1].v !== "To" || !/^[A-Za-z]/.test(rangeTokens[0].v)) throw bad;
  const name = rangeTokens[0].v, a = limitNumber(rangeTokens.slice(2));
  let direction = 0;
  if (dirTokens) {
    if (dirTokens.length < 3 || dirTokens[0].v !== "Direction" || dirTokens[1].v !== "To") throw bad;
    direction = limitNumber(dirTokens.slice(2));
    if (direction !== 1 && direction !== -1) throw new Error("Direction must be 1 (from the left) or -1 (from the right)");
  }
  const had = Object.hasOwn(vars, name), old = vars[name];
  const at = x => {
    vars[name] = x;
    const v = run(body.slice())[0];
    if (typeof v !== "number") throw new Error("Limit needs a number-valued expression");
    return v;
  };
  const side = s => { // s = +1 from the right, -1 from the left
    const near = at(a + s * 1e-6), mid = at(a + s * 1e-4);
    if (Math.abs(near) > 1e3 && Math.abs(near) > 5 * Math.abs(mid)) return { symbol: (near < 0 ? "-" : "") + "Infinity" };
    const rich = h => 2 * at(a + s * h / 2) - at(a + s * h);
    const r1 = rich(1e-3), r2 = rich(1e-5);
    if (Math.abs(r1 - r2) < 1e-5 * (1 + Math.abs(r2))) return clean(r2);
    const v = at(a + s * 1e-12);
    return Math.abs(v) < 1e-5 ? 0 : clean(v);
  };
  try {
    if (direction) return side(-direction);
    const left = side(-1), right = side(1);
    const same = typeof left === "number" && typeof right === "number"
      ? Math.abs(left - right) < 1e-6 * (1 + Math.abs(left)) : JSON.stringify(left) === JSON.stringify(right);
    return same ? left : { symbol: "Indeterminate" };
  } finally {
    if (had) vars[name] = old; else delete vars[name];
  }
}

const splitTop = (tokens, sep) => {
  const parts = [[]];
  let depth = 0;
  tokens.forEach(t => {
    if ("([{".includes(t.v)) depth++;
    if (")]}".includes(t.v)) depth--;
    if (t.v === sep && depth === 0) parts.push([]);
    else parts[parts.length - 1].push({ v: t.v, newLine: false });
  });
  return parts;
};

function equalValue(parts) {
  const values = parts.map(p => {
    if (!p.length) throw new Error("A value is missing next to ==");
    return run(p.slice())[0];
  });
  const same = (a, b) => {
    if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) <= 1e-6 * (1 + Math.abs(a));
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => same(v, b[i]));
    return JSON.stringify(a) === JSON.stringify(b);
  };
  return { symbol: values.every(v => same(v, values[0])) ? "True" : "False" };
}

function limitPass(tokens) {
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].v !== "Limit" || !tokens[i + 1] || tokens[i + 1].v !== "[") continue;
    let depth = 1, j = i + 2;
    for (; j < tokens.length; j++) {
      if (tokens[j].v === "[") depth++;
      if (tokens[j].v === "]" && --depth === 0) break;
    }
    if (depth) throw new Error('Missing "]"');
    const args = splitArgs(tokens.slice(i + 2, j));
    if (args.length < 2 || args.length > 3) throw new Error("Use: Limit[f, x -> a, Direction -> 1]");
    const id = "limitResult" + tableId++;
    Object.defineProperty(vars, id, { get: () => limit(args[0], args[1], args[2]), configurable: true });
    tokens.splice(i, j - i + 1, { v: id, newLine: tokens[i].newLine });
  }
}

// a == b == c : find it inside each statement
function equalPass(tokens) {
  const isOp = v => /^[-+*\/^.=,]$|^(Eq|To|\/\/)$/.test(v);
  const out = [];
  let seg = [], depth = 0;
  const flush = () => {
    if (!seg.length) return;
    const assign = seg.length > 2 && /^[A-Za-z]/.test(seg[0].v) && seg[1].v === "=";
    const body = assign ? seg.slice(2) : seg;
    const parts = splitTop(body, "Eq");
    if (parts.length > 1) {
      const id = "equalResult" + tableId++;
      Object.defineProperty(vars, id, { get: () => equalValue(parts), configurable: true });
      out.push(...(assign ? [seg[0], seg[1]] : []), { v: id, newLine: body[0].newLine });
    } else out.push(...seg);
    seg = [];
  };
  tokens.forEach(t => {
    const prev = seg[seg.length - 1];
    if (depth === 0 && t.v === ";") { flush(); out.push(t); return; }
    if (depth === 0 && t.newLine && prev && !isOp(prev.v)) flush();
    seg.push(t);
    if ("([{".includes(t.v)) depth++;
    if (")]}".includes(t.v)) depth--;
  });
  flush();
  return out;
}

const runBeforeLimit = run;
run = tokens => {
  limitPass(tokens);
  return runBeforeLimit(equalPass(tokens));
};

commands.push("Limit[f[x], x -> 0]", "Limit[f[x], x -> 0, Direction -> 1]", "f[x_] = x^2 + 1", "a == b");
symbols.push(["lim", "Limit[, x -> ]", 8], ["→", "->"], ["==", "=="], ["x_", "_"]);
