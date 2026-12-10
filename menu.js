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
// Integrate without limits: Integrate[f, x]
(function () {
  const fail = why => { throw new Error("Cannot integrate this yet: " + why); };
  const isInt = v => Math.abs(v - Math.round(v)) < 1e-9;
  const r9 = v => +v.toFixed(9);
  const same = (a, b) => Math.abs(a - b) < 1e-9;
  const key = t => (t.f ? [t.f.t, r9(t.f.a), r9(t.f.b), t.f.n === undefined ? "" : r9(t.f.n)].join(":") : "") + "|" + r9(t.p);

  // an expression is a list of terms: c * x^p * (nothing | Exp | Sin | Cos | Log | (a x + b)^n)
  const simplify = list => {
    const map = new Map();
    list.forEach(t => {
      const k = key(t);
      if (map.has(k)) map.get(k).c += t.c; else map.set(k, { ...t });
    });
    return [...map.values()].filter(t => Math.abs(t.c) > 1e-12);
  };
  const constant = c => (c ? [{ c, p: 0, f: null }] : []);
  const isConst = S => S.every(t => t.p === 0 && !t.f);
  const constValue = S => S.reduce((s, t) => s + t.c, 0);
  const add = (A, B) => simplify(A.concat(B));
  const scale = (A, k) => simplify(A.map(t => ({ ...t, c: t.c * k })));

  const mulTermSingle = (s, t) => {
    const c = s.c * t.c;
    if (!s.f && !t.f) return { c, p: s.p + t.p, f: null };
    if (!s.f || !t.f) {
      const [g, h] = s.f ? [s, t] : [t, s];
      if (g.f.t === "lin") {
        if (h.p === 0) return { c, p: 0, f: g.f };
        fail("(a x + b) to a power, multiplied by x");
      }
      const p = g.p + h.p;
      if (!isInt(p) || p < -1e-9) fail("x with a negative or fractional power next to Sin, Cos or Exp");
      return { c, p: Math.round(p), f: g.f };
    }
    if (s.f.t === "exp" && t.f.t === "exp") {
      const a = s.f.a + t.f.a, b = s.f.b + t.f.b, p = s.p + t.p;
      if (!isInt(p) || p < -1e-9) fail("a negative or fractional power of x next to Exp");
      if (Math.abs(a) < 1e-12) return { c: c * Math.exp(b), p, f: null };
      return { c, p: Math.round(p), f: { t: "exp", a, b } };
    }
    if (s.f.t === "lin" && t.f.t === "lin" && same(s.f.a, t.f.a) && same(s.f.b, t.f.b)) {
      const n = s.f.n + t.f.n;
      return Math.abs(n) < 1e-12 ? { c, p: 0, f: null } : { c, p: 0, f: { t: "lin", a: s.f.a, b: s.f.b, n } };
    }
    return fail("a product like Exp[x] Sin[x]");
  };
  const trigProduct = (s, t) => {
    const c = s.c * t.c, p = s.p + t.p;
    if (!isInt(p) || p < -1e-9) fail("a negative or fractional power of x next to Sin or Cos");
    const u = s.f, v = t.f, pp = Math.round(p);
    const mk = (kind, a, b, k) => Math.abs(a) < 1e-12
      ? { c: c * k * (kind === "cos" ? Math.cos(b) : Math.sin(b)), p: pp, f: null }
      : { c: c * k, p: pp, f: { t: kind, a, b } };
    if (u.t === "sin" && v.t === "sin") return [mk("cos", u.a - v.a, u.b - v.b, 0.5), mk("cos", u.a + v.a, u.b + v.b, -0.5)];
    if (u.t === "cos" && v.t === "cos") return [mk("cos", u.a - v.a, u.b - v.b, 0.5), mk("cos", u.a + v.a, u.b + v.b, 0.5)];
    const [S, C] = u.t === "sin" ? [u, v] : [v, u];
    return [mk("sin", S.a + C.a, S.b + C.b, 0.5), mk("sin", S.a - C.a, S.b - C.b, 0.5)];
  };
  const isTrig = f => f && (f.t === "sin" || f.t === "cos");
  const mulTerm = (s, t) => isTrig(s.f) && isTrig(t.f) ? trigProduct(s, t) : [mulTermSingle(s, t)];
  const mul = (A, B) => simplify(A.flatMap(s => B.flatMap(t => mulTerm(s, t))));

  // S = a x + b ?
  const linear = S => {
    let a = 0, b = 0;
    for (const t of S) {
      if (t.f) return null;
      if (t.p === 0) b += t.c; else if (t.p === 1) a += t.c; else return null;
    }
    return { a, b };
  };

  // a polynomial that is a perfect power of a straight line, e.g. 9x^2 - 6x + 1 = (3x - 1)^2
  const perfectPower = A => {
    const co = [];
    for (const t of A) {
      if (t.f || !isInt(t.p) || t.p < 0) return null;
      co[Math.round(t.p)] = (co[Math.round(t.p)] || 0) + t.c;
    }
    const m = co.length - 1;
    if (m < 2) return null;
    for (let j = 0; j <= m; j++) co[j] = co[j] || 0;
    const cm = co[m], beta = co[m - 1] / (m * cm);
    let binom = 1;
    for (let j = m; j >= 0; j--) {
      if (Math.abs(co[j] - cm * binom * beta ** (m - j)) > 1e-9 * (1 + Math.abs(co[j]))) return null;
      binom = binom * j / (m - j + 1);
    }
    const sign = cm < 0 ? -1 : 1, r = Math.abs(cm) ** (1 / m);
    if (sign < 0 && m % 2 === 0) return null;
    const nice = fraction(r);
    return nice && Math.abs(r - nice[0] / nice[1]) < 1e-9 ? { c: sign, a: r, b: r * beta, m } : { c: cm, a: 1, b: beta, m };
  };

  const raise = (A, E) => {
    if (!isConst(E)) {
      if (!isConst(A)) fail("x in both the base and the power");
      const base = constValue(A), lin = linear(E);
      if (base <= 0 || !lin) fail("this kind of power");
      const k = Math.log(base);
      return lin.a === 0 ? constant(Math.exp(k * lin.b)) : [{ c: 1, p: 0, f: { t: "exp", a: k * lin.a, b: k * lin.b } }];
    }
    const e = constValue(E);
    if (Math.abs(e) < 1e-12) return constant(1);
    if (isInt(e) && e > 0) {
      if (e > 50) fail("a power bigger than 50");
      let R = A;
      for (let i = 1; i < Math.round(e); i++) R = mul(R, A);
      return R;
    }
    if (A.length === 1) {
      const t = A[0];
      if (!t.f) {
        if (t.c < 0 && !isInt(e)) fail("a negative number to a fractional power");
        return [{ c: t.c ** e, p: t.p * e, f: null }];
      }
      if (t.p === 0 && t.f.t === "exp") return [{ c: t.c ** e, p: 0, f: { t: "exp", a: t.f.a * e, b: t.f.b * e } }];
      if (t.p === 0 && t.f.t === "lin") return [{ c: t.c ** e, p: 0, f: { ...t.f, n: t.f.n * e } }];
    }
    const lin = linear(A);
    if (lin && lin.a !== 0) return [{ c: 1, p: 0, f: { t: "lin", a: lin.a, b: lin.b, n: e } }];
    const pp = perfectPower(A);
    if (pp) {
      if (pp.c < 0 && !isInt(e)) fail("a negative number to a fractional power");
      return [{ c: pp.c ** e, p: 0, f: { t: "lin", a: pp.a, b: pp.b, n: pp.m * e } }];
    }
    return fail("a power or fraction whose base is not a straight line (a x + b)");
  };

  const applyFunction = (name, A) => {
    if (name === "Sqrt") return raise(A, constant(0.5));
    if (!["Sin", "Cos", "Exp"].includes(name)) fail(name + " is not supported");
    if (isConst(A)) {
      const v = constValue(A);
      return constant({ Sin: Math.sin, Cos: Math.cos, Exp: Math.exp }[name](v));
    }
    const lin = linear(A);
    if (!lin) fail(name + " of something that is not a straight line (a x + b)");
    return [{ c: 1, p: 0, f: { t: name.toLowerCase(), a: lin.a, b: lin.b } }];
  };

  function parse(tokens, name) {
    let i = 0;
    const peek = () => tokens[i] && tokens[i].v;
    const expect = v => { if (peek() !== v) throw new Error('Missing "' + v + '"'); i++; };
    function primary() {
      const t = peek();
      if (t === undefined) throw new Error("Incomplete expression");
      i++;
      if (/^\d/.test(t)) return constant(Number(t));
      if (t === "(") { const v = sum(); expect(")"); return v; }
      if (/^[A-Za-z]/.test(t)) {
        if (peek() === "[") {
          i++;
          const arg = sum();
          if (peek() === ",") fail(t + " with more than one value");
          expect("]");
          if (typeof funcs !== "undefined" && funcs[t]) {
            if (!(arg.length === 1 && arg[0].p === 1 && arg[0].c === 1 && !arg[0].f)) fail(t + "[...] only works as " + t + "[" + name + "]");
            return parse(tokenize(funcs[t].body), funcs[t].param);
          }
          return applyFunction(t, arg);
        }
        if (t === name) return [{ c: 1, p: 1, f: null }];
        if (Object.hasOwn(vars, t) && typeof vars[t] === "number") return constant(vars[t]);
        throw new Error("Unknown symbol: " + t + " (only " + name + " and numbers can be used)");
      }
      throw new Error("Unexpected: " + t);
    }
    function powerNode() {
      const base = primary();
      if (peek() === "^") { i++; return raise(base, unary()); }
      return base;
    }
    function unary() {
      if (peek() === "-") { i++; return scale(unary(), -1); }
      if (peek() === "+") { i++; return unary(); }
      return powerNode();
    }
    function term() {
      let v = unary();
      for (;;) {
        const t = peek();
        if (t === "*") { i++; v = mul(v, unary()); }
        else if (t === "/") { i++; v = mul(v, raise(unary(), constant(-1))); }
        else if (t && /^[\dA-Za-z(]/.test(t)) v = mul(v, unary());
        else return v;
      }
    }
    function sum() {
      let v = term();
      while (peek() === "+" || peek() === "-") {
        const op = tokens[i++].v, r = term();
        v = add(v, op === "+" ? r : scale(r, -1));
      }
      return v;
    }
    const result = sum();
    if (i < tokens.length) throw new Error("Unexpected: " + tokens[i].v);
    return result;
  }

  // j-th antiderivative of Exp / Sin / Cos (before dividing by a^j): [sign, kind]
  const step = (kind, j) => {
    if (kind === "exp") return [1, "exp"];
    const table = kind === "sin" ? [[1, "sin"], [-1, "cos"], [-1, "sin"], [1, "cos"]]
                                 : [[1, "cos"], [1, "sin"], [-1, "cos"], [-1, "sin"]];
    return table[j % 4];
  };

  const antiderivative = S => {
    const out = [];
    S.forEach(t => {
      if (!t.f) {
        if (same(t.p, -1)) out.push({ c: t.c, p: 0, f: { t: "log", a: 1, b: 0 } });
        else out.push({ c: t.c / (t.p + 1), p: t.p + 1, f: null });
      } else if (t.f.t === "lin") {
        const { a, b, n } = t.f;
        if (same(n, -1)) out.push({ c: t.c / a, p: 0, f: { t: "log", a, b } });
        else out.push({ c: t.c / (a * (n + 1)), p: 0, f: { t: "lin", a, b, n: n + 1 } });
      } else {
        // integration by parts, repeated: x^k * F(a x + b)
        const { t: kind, a, b } = t.f, k = t.p;
        let fact = 1;
        for (let m = 0; m <= k; m++) {
          const [sign, type] = step(kind, m + 1);
          out.push({ c: t.c * (m % 2 ? -1 : 1) * fact * sign / a ** (m + 1), p: k - m, f: { t: type, a, b } });
          fact *= k - m;
        }
      }
    });
    return simplify(out);
  };

  // ---- writing the answer ----
  const fraction = v => {
    for (let d = 1; d <= 1000; d++) {
      const n = Math.round(v * d);
      if (n !== 0 && Math.abs(v - n / d) < 1e-9) return [n, d];
    }
    return null;
  };
  const plain = v => {
    const f = fraction(Math.abs(v));
    return f ? (f[1] === 1 ? String(f[0]) : f[0] + "/" + f[1]) : num(Math.abs(v));
  };
  const argText = (name, a, b) => {
    const fr = fraction(Math.abs(a)), sg = a < 0 ? "-" : "";
    let s;
    if (!fr) s = sg + num(Math.abs(a)) + name;
    else if (fr[1] === 1) s = sg + (fr[0] === 1 ? "" : fr[0]) + name;
    else s = fr[0] === 1 ? sg + name + "/" + fr[1] : sg + "(" + fr[0] + name + ")/" + fr[1];
    if (Math.abs(b) > 1e-12) s += (b < 0 ? " - " : " + ") + plain(b);
    return s;
  };
  const expText = q => {
    const fr = fraction(q);
    return "<sup>" + (fr ? (fr[1] === 1 ? String(fr[0]) : "(" + fr[0] + "/" + fr[1] + ")") : num(q)) + "</sup>";
  };
  const powered = (base, raw, q) => same(q, 1) ? base : same(q, 0.5) ? "Sqrt[" + raw + "]" : base + expText(q);

  const termText = (t, name) => {
    const nums = [], dens = [];
    const addFactor = (base, raw, q) => (q > 0 ? nums : dens).push(powered(base, raw, Math.abs(q)));
    if (t.f && t.f.t === "lin") {
      const arg = argText(name, t.f.a, t.f.b);
      addFactor("(" + arg + ")", arg, t.f.n);
    } else {
      if (Math.abs(t.p) > 1e-12) addFactor(name, name, t.p);
      if (t.f) {
        const arg = argText(name, t.f.a, t.f.b);
        nums.push(t.f.t === "exp" ? "E<sup>" + arg + "</sup>" : t.f.t[0].toUpperCase() + t.f.t.slice(1) + "[" + arg + "]");
      }
    }
    const fr = fraction(Math.abs(t.c));
    const n = fr ? String(fr[0]) : num(Math.abs(t.c)), d = fr ? fr[1] : 1;
    const top = [...(n !== "1" || !nums.length ? [n] : []), ...nums];
    const bottom = [...(d !== 1 ? [String(d)] : []), ...dens];
    const wrap = parts => parts.length > 1 ? "(" + parts.join(" ") + ")" : parts[0];
    return bottom.length ? wrap(top) + "/" + wrap(bottom) : top.join(" ");
  };

  const answer = (S, name) => {
    const terms = S.slice().sort((a, b) => (a.f ? 1 : 0) - (b.f ? 1 : 0) || a.p - b.p);
    const text = terms.map((t, i) => (t.c < 0 ? (i ? " - " : "-") : (i ? " + " : "")) + termText(t, name)).join("");
    return { symbol: text || "0", terms };
  };

  const integrateWithLimits = integrate;
  integrate = (body, ranges) => {
    if (ranges.length === 1 && ranges[0].length === 1 && /^[A-Za-z]/.test(ranges[0][0].v)) {
      const name = ranges[0][0].v;
      return answer(antiderivative(parse(body.map(t => ({ v: t.v })), name)), name);
    }
    if (ranges.length > 1 && ranges.every(r => r.length === 1)) fail("only one variable at a time, like Integrate[f, x]");
    return integrateWithLimits(body, ranges);
  };

  // show ∫ f dx in the input cell (no limits)
  const prettyBeforeIndefinite = pretty;
  pretty = s => {
    const saved = [];
    let out = "";
    for (let i = 0; i < s.length; ) {
      const m = /^N?Integrate\[/.exec(s.slice(i));
      const call = m && readCall(s, i);
      if (call && call.args.length === 2 && /^\s*[A-Za-z]\w*\s*$/.test(call.args[1])) {
        saved.push('<span class="int"><b>∫</b></span> ' + pretty(call.args[0].trim()) + " ⅆ" + call.args[1].trim());
        out += "\u00a7" + (saved.length - 1) + "\u00a7";
        i = call.end;
      } else out += s[i++];
    }
    return prettyBeforeIndefinite(out).replace(/\u00a7(\d+)\u00a7/g, (all, k) => saved[+k]);
  };
})();

symbols.push(["∫ dx", "Integrate[, x]", 4]);
menus.Insert.push(["Integral (no limits)", () => {
  insert("Integrate[, x]");
  const t = box();
  t.selectionStart = t.selectionEnd = t.selectionStart - 4;
}]);
commands.push("Integrate[x^2, x]", "Integrate[x Exp[x], x]");
// live preview: shows ∫, √, powers and matrices while you type
css.textContent += ".cell{flex-wrap:wrap}" +
  ".pv{order:9;flex:0 0 100%;box-sizing:border-box;padding:2px 0 0 80px;color:#333;white-space:pre-wrap;overflow-x:auto;font:bold 16px/24px 'Courier New',monospace}" +
  ".pv table{display:inline-table;vertical-align:middle;margin:4px 2px;border-left:2px solid;border-right:2px solid;border-radius:12px;padding:0 4px}" +
  ".pv td{padding:0 8px;text-align:center}";

function updatePreview(t) {
  const cell = t.closest(".cell");
  if (!cell) return;
  let html = "";
  if (document.activeElement === t && /Integrate\[|Sqrt\[|[√²³]|\^|\{\s*\{/.test(t.value)) {
    try { html = pretty(t.value).replace(matrixText, toTable); } catch (e) { html = ""; }
  }
  let pv = cell.querySelector(".pv");
  if (!html) { if (pv) pv.remove(); return; }
  if (!pv) {
    pv = document.createElement("div");
    pv.className = "pv";
    cell.append(pv);
  }
  pv.innerHTML = html;
}

notebook.addEventListener("input", e => { if (e.target.tagName === "TEXTAREA") updatePreview(e.target); });
notebook.addEventListener("focusin", e => { if (e.target.tagName === "TEXTAREA") updatePreview(e.target); });
notebook.addEventListener("focusout", e => {
  const cell = e.target.closest && e.target.closest(".cell");
  const pv = cell && cell.querySelector(".pv");
  if (pv) pv.remove();
});

const insertBeforePreview = insert;
insert = text => {
  insertBeforePreview(text);
  const t = box();
  if (document.activeElement === t) updatePreview(t);
};
// matrix preview while the matrix is still half typed
function closeForPreview(text) {
  let depth = 0;
  for (const c of text) {
    if (c === "{") depth++;
    else if (c === "}") depth--;
  }
  if (depth > 0) text += "}".repeat(depth);
  return text.replace(/,\s*\}/g, "}");
}

updatePreview = t => {
  const cell = t.closest(".cell");
  if (!cell) return;
  let html = "";
  if (document.activeElement === t && /Integrate\[|Sqrt\[|[√²³]|\^|\{\s*\{/.test(t.value)) {
    try { html = pretty(closeForPreview(t.value)).replace(matrixText, toTable); } catch (e) { html = ""; }
  }
  let pv = cell.querySelector(".pv");
  if (!html) { if (pv) pv.remove(); return; }
  if (!pv) {
    pv = document.createElement("div");
    pv.className = "pv";
    cell.append(pv);
  }
  pv.innerHTML = html;
};

// the book writes L.H.L and R.H.L : accept them as names, and "= =" as ==
const tokenizeBeforeLHL = tokenize;
tokenize = src => tokenizeBeforeLHL(src
  .replace(/\b([LR])[ \t]*\.[ \t]*H[ \t]*\.[ \t]*L\b/g, "$1HL")
  .replace(/=[ \t]+=/g, "=="));
// Sum, Product (exact big numbers), Factorial, Binomial
const MAX_SAFE = 9007199254740991n;
const fromBig = b => (b >= -MAX_SAFE && b <= MAX_SAFE ? Number(b) : { big: b.toString() });
const factorialBig = n => {
  if (n < 0n || n > 5000n) throw new Error("Factorial needs a whole number from 0 to 5000");
  let r = 1n;
  for (let k = 2n; k <= n; k++) r *= k;
  return r;
};
const binomialBig = (n, k) => {
  if (n < 0n || n > 5000n) throw new Error("Binomial needs a whole number n from 0 to 5000");
  if (k < 0n || k > n) return 0n;
  if (k > n - k) k = n - k;
  let r = 1n;
  for (let j = 1n; j <= k; j++) r = r * (n - k + j) / j;
  return r;
};
const wholeNumber = v => {
  if (typeof v !== "number" || !Number.isInteger(v)) throw new Error("A whole number is needed here");
  return BigInt(v);
};
M.Factorial = n => fromBig(factorialBig(wholeNumber(n)));
M.Binomial = (n, k) => fromBig(binomialBig(wholeNumber(n), wholeNumber(k)));

// big numbers: write with a space between every 3 digits
const groupDigits = s => s.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const showBeforeBig = show;
show = v => v && typeof v.big === "string" ? '<span style="white-space:normal">' + groupDigits(v.big) + "</span>" : showBeforeBig(v);

const scientific = s => {
  const neg = s[0] === "-", d = neg ? s.slice(1) : s;
  let exp = d.length - 1;
  let txt = Number((Number(d.slice(0, 12)) / 10 ** (Math.min(d.length, 12) - 1)).toPrecision(6));
  if (txt >= 10) { txt = 1; exp++; }
  return (neg ? "-" : "") + txt + "×10<sup>" + exp + "</sup>";
};
const numericBeforeBig = M.N;
M.N = v => v && typeof v.big === "string" ? { symbol: scientific(v.big) } : numericBeforeBig(v);

// exact whole-number calculation (BigInt). Anything else -> not exact.
const NOT_EXACT = { notExact: true };
function exactValue(tokens, scope) {
  let i = 0;
  const peek = () => tokens[i] && tokens[i].v;
  const no = () => { throw NOT_EXACT; };
  const expect = v => { if (peek() !== v) no(); i++; };
  function args() {
    const list = [];
    while (peek() !== "]") {
      list.push(sum());
      if (peek() === ",") i++; else break;
    }
    expect("]");
    return list;
  }
  function primary() {
    const t = peek();
    if (t === undefined) no();
    i++;
    if (/^\d+$/.test(t)) return BigInt(t);
    if (/^\d/.test(t)) no();
    if (t === "(") { const v = sum(); expect(")"); return v; }
    if (/^[A-Za-z]/.test(t)) {
      if (peek() === "[") {
        i++;
        const a = args();
        if (t === "Factorial" && a.length === 1) return factorialBig(a[0]);
        if (t === "Binomial" && a.length === 2) return binomialBig(a[0], a[1]);
        if (typeof funcs !== "undefined" && funcs[t] && a.length === 1)
          return exactValue(tokenize(funcs[t].body), { ...scope, [funcs[t].param]: a[0] });
        no();
      }
      if (Object.hasOwn(scope, t)) return scope[t];
      if (Object.hasOwn(vars, t) && Number.isSafeInteger(vars[t])) return BigInt(vars[t]);
      no();
    }
    no();
  }
  function powerNode() {
    const base = primary();
    if (peek() !== "^") return base;
    i++;
    const e = unary();
    if (e < 0n) no();
    const size = base < 0n ? (-base).toString(2).length : base.toString(2).length;
    if (base > 1n || base < -1n) {
      if (e > 100000n || size * Number(e) > 4e6) throw new Error("The number is too large");
    }
    return base ** e;
  }
  function unary() {
    if (peek() === "-") { i++; return -unary(); }
    if (peek() === "+") { i++; return unary(); }
    return powerNode();
  }
  function term() {
    let v = unary();
    for (;;) {
      const t = peek();
      if (t === "*") { i++; v *= unary(); }
      else if (t === "/") {
        i++;
        const d = unary();
        if (d === 0n) throw new Error("Division by zero");
        if (v % d !== 0n) no();
        v /= d;
      } else if (t && /^[\dA-Za-z(]/.test(t)) v *= unary();
      else return v;
    }
  }
  function sum() {
    let v = term();
    while (peek() === "+" || peek() === "-") {
      const op = tokens[i++].v, r = term();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  }
  const result = sum();
  if (i < tokens.length) no();
  return result;
}

const plainNumber = tokens => {
  const v = run(tokens.map(t => ({ v: t.v, newLine: false })))[0];
  if (typeof v !== "number") throw new Error("Sum and Product need numbers here");
  return v;
};

function readRange(r) {
  const bad = new Error("Use: Sum[f, {i, 1, 100}]  (or {i, 1, 100, 2} to jump by 2)");
  if (!r.length || r[0].v !== "{" || r[r.length - 1].v !== "}") throw bad;
  if (r.some(t => t.v === "Infinity")) throw new Error("Infinite sums are not supported yet");
  const parts = splitArgs(r.slice(1, -1));
  if (parts.length < 2 || parts.length > 4 || parts[0].length !== 1 || !/^[A-Za-z]/.test(parts[0][0].v)) throw bad;
  return parts.length === 2
    ? { name: parts[0][0].v, from: [{ v: "1" }], to: parts[1], step: null }
    : { name: parts[0][0].v, from: parts[1], to: parts[2], step: parts[3] || null };
}

function sumOrProduct(kind, body, ranges) {
  const limits = ranges.map(readRange);
  const isSum = kind === "Sum";
  const counter = { n: 0 };
  const tick = () => { if (++counter.n > 200000) throw new Error("Too many terms (more than 200000)"); };

  const exact = (level, scope) => {
    if (level === limits.length) return exactValue(body, scope);
    const L = limits[level];
    const a = exactValue(L.from, scope), b = exactValue(L.to, scope), s = L.step ? exactValue(L.step, scope) : 1n;
    if (s === 0n) throw new Error("The step cannot be 0");
    const had = Object.hasOwn(scope, L.name), old = scope[L.name];
    let acc = isSum ? 0n : 1n;
    for (let k = a; s > 0n ? k <= b : k >= b; k += s) {
      tick();
      scope[L.name] = k;
      const v = exact(level + 1, scope);
      acc = isSum ? acc + v : acc * v;
    }
    if (had) scope[L.name] = old; else delete scope[L.name];
    return acc;
  };

  const decimal = level => {
    if (level === limits.length) return plainNumber(body);
    const L = limits[level];
    const a = plainNumber(L.from), b = plainNumber(L.to), s = L.step ? plainNumber(L.step) : 1;
    if (s === 0) throw new Error("The step cannot be 0");
    const count = Math.floor((b - a) / s + 1e-9) + 1;
    const had = Object.hasOwn(vars, L.name), old = vars[L.name];
    let acc = isSum ? 0 : 1;
    try {
      for (let j = 0; j < count; j++) {
        tick();
        vars[L.name] = a + j * s;
        const v = decimal(level + 1);
        acc = isSum ? acc + v : acc * v;
      }
    } finally {
      if (had) vars[L.name] = old; else delete vars[L.name];
    }
    return acc;
  };

  try {
    return fromBig(exact(0, {}));
  } catch (e) {
    if (e !== NOT_EXACT) throw e;
  }
  counter.n = 0;
  const r = decimal(0);
  if (!Number.isFinite(r)) throw new Error("The result is too large for decimal numbers");
  return clean(r);
}

function sumPass(tokens) {
  for (let i = 0; i < tokens.length; i++) {
    const kind = tokens[i].v;
    if ((kind !== "Sum" && kind !== "Product") || !tokens[i + 1] || tokens[i + 1].v !== "[") continue;
    let depth = 1, j = i + 2;
    for (; j < tokens.length; j++) {
      if (tokens[j].v === "[") depth++;
      if (tokens[j].v === "]" && --depth === 0) break;
    }
    if (depth) throw new Error('Missing "]"');
    const [body, ...ranges] = splitArgs(tokens.slice(i + 2, j));
    if (!ranges.length) throw new Error("Use: " + kind + "[f, {i, 1, 100}]");
    const id = "sumResult" + tableId++;
    Object.defineProperty(vars, id, { get: () => sumOrProduct(kind, body, ranges), configurable: true });
    tokens.splice(i, j - i + 1, { v: id, newLine: tokens[i].newLine });
  }
}

const runBeforeSum = run;
run = tokens => {
  sumPass(tokens);
  return runBeforeSum(tokens);
};

// show Σ and Π with the limits, as in the notebook
css.textContent += ".sumsign{display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;margin:4px 4px;font-size:12px;line-height:16px}" +
  ".sumsign b{font:36px/1 serif}";

const prettyBeforeSum = pretty;
pretty = s => {
  const saved = [];
  let out = "";
  for (let i = 0; i < s.length; ) {
    const m = /^(Sum|Product)\[/.exec(s.slice(i));
    const call = m && (i === 0 || !/\w/.test(s[i - 1])) && readCall(s, i);
    if (call && call.args.length >= 2) {
      const ranges = call.args.slice(1).map(r => readCall("r[" + r.trim().slice(1, -1) + "]", 0));
      if (ranges.every(r => r && r.args.length >= 2 && r.args.length <= 4)) {
        const sign = m[1] === "Sum" ? "∑" : "∏";
        const signs = ranges.map(r => {
          const a = r.args.map(x => x.trim());
          const upper = a.length === 2 ? a[1] : a[2], from = a.length === 2 ? "1" : a[1];
          return '<span class="sumsign"><span>' + pretty(upper) + "</span><b>" + sign + "</b><span>" + pretty(a[0]) + "=" + pretty(from) + "</span></span>";
        }).join("");
        saved.push(signs + " " + pretty(call.args[0].trim()));
        out += "\u00a4" + (saved.length - 1) + "\u00a4";
        i = call.end;
        continue;
      }
    }
    out += s[i++];
  }
  return prettyBeforeSum(out).replace(/\u00a4(\d+)\u00a4/g, (all, k) => saved[+k]);
};

const showMatrixBeforeSum = showMatrix;
showMatrix = t => {
  showMatrixBeforeSum(t);
  if (/\b(Sum|Product)\[/.test(t.value) && !t.parentElement.querySelector(".view")) {
    const v = document.createElement("div");
    v.className = "view";
    v.innerHTML = pretty(t.value).replace(matrixText, toTable);
    v.onclick = () => { showText(t); t.focus(); };
    t.after(v);
    t.style.display = "none";
  }
};

updatePreview = t => {
  const cell = t.closest(".cell");
  if (!cell) return;
  let html = "";
  if (document.activeElement === t && /Integrate\[|Sqrt\[|Sum\[|Product\[|[√²³]|\^|\{\s*\{/.test(t.value)) {
    try {
      const text = typeof closeForPreview === "function" ? closeForPreview(t.value) : t.value;
      html = pretty(text).replace(matrixText, toTable);
    } catch (e) { html = ""; }
  }
  let pv = cell.querySelector(".pv");
  if (!html) { if (pv) pv.remove(); return; }
  if (!pv) {
    pv = document.createElement("div");
    pv.className = "pv";
    cell.append(pv);
  }
  pv.innerHTML = html;
};

commands.push("Sum[i^2, {i, 1, 10}]", "Product[i, {i, 1, 10}]", "Factorial[20]", "Binomial[10, 3]");
symbols.push(["∑", "Sum[, {i, 1, 10}]", 14], ["∏", "Product[, {i, 1, 10}]", 14]);
// book examples 31-33: comparisons, f[i_,j_] with conditions, Array, A[[i,j]], Random, If, Table with 2 ranges
const rules = {};

const DEFINITION = /(^|[;\n])[ \t]*([A-Za-z]\w*)\[\s*((?:[A-Za-z]\w*_\s*,\s*)*[A-Za-z]\w*_)\s*\]\s*:?=([^\n]*)/g;

const tokenizeBeforeRules = tokenize;
tokenize = src => {
  src = src.replace(/→/g, "->").replace(/≥/g, ">=").replace(/≤/g, "<=").replace(/≠/g, "!=").replace(/->/g, " To ");
  src = src.replace(DEFINITION, (all, lead, name, plist, rest) => {
    const params = plist.split(",").map(s => s.trim().replace(/_$/, ""));
    const text = rest.trim();
    if (params.length === 1 && !text.includes("/;")) return all; // simple f[x_] = ... is handled elsewhere
    const k = text.indexOf("/;");
    const clean = s => s.trim().replace(/;$/, "").trim();
    const body = clean(k >= 0 ? text.slice(0, k) : text);
    const cond = k >= 0 ? clean(text.slice(k + 2)) : null;
    if (!body) throw new Error("Write the formula after := for " + name);
    if (cond === "") throw new Error("Write the condition after /; for " + name);
    const list = rules[name] || (rules[name] = []);
    const sig = params.length + "|" + cond;
    const rule = { sig, params, cond, body };
    const at = list.findIndex(r => r.sig === sig);
    if (at >= 0) list[at] = rule; else list.push(rule);
    list.sort((a, b) => (a.cond === null) - (b.cond === null));
    return lead;
  });
  src = src.replace(/<=/g, " Le ").replace(/>=/g, " Ge ").replace(/!=/g, " Ne ")
    .replace(/</g, " Lt ").replace(/>/g, " Gt ").replace(/&&/g, " And ").replace(/\|\|/g, " Or ");
  return tokenizeBeforeRules(src);
};

const callBeforeRules = call;
call = (name, args) => {
  const list = rules[name];
  if (!list) return callBeforeRules(name, args);
  for (const rule of list) {
    if (rule.params.length !== args.length) continue;
    const saved = rule.params.map(p => [Object.hasOwn(vars, p), vars[p]]);
    rule.params.forEach((p, k) => { vars[p] = args[k]; });
    try {
      if (rule.cond !== null) {
        const c = run(tokenize(rule.cond))[0];
        if (!(c && c.symbol === "True")) continue;
      }
      return run(tokenize(rule.body))[0];
    } finally {
      rule.params.forEach((p, k) => { if (saved[k][0]) vars[p] = saved[k][1]; else delete vars[p]; });
    }
  }
  throw new Error(name + " is not defined for these values");
};

// ---- commands ----
const buildArray = (fn, dims) => {
  const name = fn && fn.symbol;
  if (!name) throw new Error("Use: Array[f, {4, 4}]");
  const d = [].concat(dims);
  if (!d.length || d.some(n => !Number.isInteger(n) || n < 1 || n > 1000)) throw new Error("Array sizes must be whole numbers from 1 to 1000");
  const build = (level, idx) => level === d.length
    ? call(name, idx.slice())
    : Array.from({ length: d[level] }, (_, k) => build(level + 1, [...idx, k + 1]));
  return build(0, []);
};
M.Array = buildArray;
M.Length = v => {
  const list = v && v.form ? v.form : v;
  if (!Array.isArray(list)) throw new Error("Length needs a list or matrix");
  return list.length;
};
M.Part = (list, ...idx) => {
  let v = list && list.form ? list.form : list;
  for (const k of idx) {
    if (!Array.isArray(v)) throw new Error("[[ ]] needs a list or matrix");
    if (!Number.isInteger(k) || k === 0 || Math.abs(k) > v.length) throw new Error("Part " + show(k) + " does not exist");
    v = v[k > 0 ? k - 1 : v.length + k];
  }
  return v;
};

const randomShape = (count, make) => count === undefined ? make()
  : Array.isArray(count) ? (count.length ? Array.from({ length: count[0] }, () => randomShape(count.length > 1 ? count.slice(1) : undefined, make)) : make())
  : Array.from({ length: count }, make);
const bounds = (range, isInt) => {
  const [a, b] = Array.isArray(range) ? range : range === undefined ? [0, 1] : [0, range];
  if (typeof a !== "number" || typeof b !== "number" || (isInt && (!Number.isInteger(a) || !Number.isInteger(b))) || b < a)
    throw new Error("Use a range like {0, 9}");
  return [a, b];
};
M.RandomInteger = (range, count) => {
  const [a, b] = bounds(range, true);
  return randomShape(count, () => a + Math.floor(Math.random() * (b - a + 1)));
};
M.RandomReal = (range, count) => {
  const [a, b] = bounds(range, false);
  return randomShape(count, () => clean(+(a + Math.random() * (b - a)).toFixed(6)));
};
M.Random = (type, range) => {
  if (type === undefined) return M.RandomReal();
  if (type.symbol === "Integer") return M.RandomInteger(range === undefined ? [0, 1] : range);
  if (type.symbol === "Real") return M.RandomReal(range);
  throw new Error("Use: Random[Integer, {0, 9}]");
};

// ---- True / False ----
const RELATIONS = ["Lt", "Gt", "Le", "Ge", "Ne", "Eq"];
function truth(seg) {
  const ors = splitTop(seg, "Or");
  if (ors.length > 1) return ors.some(p => truth(p));
  const ands = splitTop(seg, "And");
  if (ands.length > 1) return ands.every(p => truth(p));
  let depth = 0, k = -1;
  for (let n = 0; n < seg.length; n++) {
    const v = seg[n].v;
    if ("([{".includes(v)) depth++;
    else if (")]}".includes(v)) depth--;
    else if (depth === 0 && RELATIONS.includes(v)) { k = n; break; }
  }
  if (k >= 0) {
    const op = seg[k].v, left = seg.slice(0, k), right = seg.slice(k + 1);
    if (!left.length || !right.length) throw new Error("A value is missing next to the comparison");
    if (op === "Eq" || op === "Ne") {
      const same = equalValue([left, right]).symbol === "True";
      return op === "Eq" ? same : !same;
    }
    const a = run(left.slice())[0], b = run(right.slice())[0];
    if (typeof a !== "number" || typeof b !== "number") throw new Error("Only numbers can be compared with < > <= >=");
    const tol = 1e-9 * (1 + Math.abs(a) + Math.abs(b));
    return op === "Lt" ? a < b - tol : op === "Gt" ? a > b + tol : op === "Le" ? a <= b + tol : a >= b - tol;
  }
  const v = run(seg.slice())[0];
  if (v && v.symbol === "True") return true;
  if (v && v.symbol === "False") return false;
  throw new Error("A True or False value is needed here");
}

function boolPass(tokens) {
  const isOp = v => /^[-+*\/^.=,]$|^(Eq|To|Lt|Gt|Le|Ge|Ne|And|Or|\/\/)$/.test(v);
  const triggers = ["Lt", "Gt", "Le", "Ge", "Ne", "And", "Or"];
  const out = [];
  let seg = [], depth = 0;
  const flush = () => {
    if (!seg.length) return;
    const assign = seg.length > 2 && /^[A-Za-z]/.test(seg[0].v) && seg[1].v === "=";
    const body = assign ? seg.slice(2) : seg;
    let d = 0, found = false;
    for (const t of body) {
      if ("([{".includes(t.v)) d++;
      else if (")]}".includes(t.v)) d--;
      else if (d === 0 && triggers.includes(t.v)) { found = true; break; }
    }
    if (found) {
      const id = "boolResult" + tableId++;
      const copy = body.map(t => ({ v: t.v, newLine: false }));
      Object.defineProperty(vars, id, { get: () => ({ symbol: truth(copy) ? "True" : "False" }), configurable: true });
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

const closingBracket = (tokens, from) => {
  let depth = 1;
  for (let j = from; j < tokens.length; j++) {
    if (tokens[j].v === "[") depth++;
    if (tokens[j].v === "]" && --depth === 0) return j;
  }
  throw new Error('Missing "]"');
};

function ifPass(tokens) {
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].v !== "If" || !tokens[i + 1] || tokens[i + 1].v !== "[") continue;
    const j = closingBracket(tokens, i + 2);
    const args = splitArgs(tokens.slice(i + 2, j));
    if (args.length < 2 || args.length > 3) throw new Error("Use: If[condition, value if true, value if false]");
    const id = "ifResult" + tableId++;
    Object.defineProperty(vars, id, {
      get: () => truth(args[0]) ? run(args[1].slice())[0] : args[2] ? run(args[2].slice())[0] : { symbol: "Null" },
      configurable: true
    });
    tokens.splice(i, j - i + 1, { v: id, newLine: tokens[i].newLine });
  }
}

// A[[1, j]]  ->  Part[A, 1, j]
function partPass(tokens) {
  for (let i = 0; i < tokens.length - 2; i++) {
    if (!/^[A-Za-z]/.test(tokens[i].v) || tokens[i + 1].v !== "[" || tokens[i + 2].v !== "[") continue;
    const j = closingBracket(tokens, i + 3);
    if (!tokens[j + 1] || tokens[j + 1].v !== "]") throw new Error('Missing "]" after [[ ]]');
    const inner = tokens.slice(i + 3, j), name = tokens[i].v, newLine = tokens[i].newLine;
    tokens.splice(i, j + 2 - i, { v: "Part", newLine }, { v: "[" }, { v: name }, { v: "," }, ...inner, { v: "]" });
  }
}

// Table[f, {i, 1, 5}, {j, 1, 5}]  ->  Table[Table[f, {j, 1, 5}], {i, 1, 5}]
function tablePass(tokens) {
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].v !== "Table" || !tokens[i + 1] || tokens[i + 1].v !== "[") continue;
    const j = closingBracket(tokens, i + 2);
    const args = splitArgs(tokens.slice(i + 2, j));
    if (args.length <= 2) continue;
    const t = v => ({ v, newLine: false });
    const inner = [t("Table"), t("["), ...args[0], ...args.slice(2).flatMap(a => [t(","), ...a]), t("]")];
    const outer = [t("Table"), t("["), ...inner, t(","), ...args[1], t("]")];
    outer[0].newLine = tokens[i].newLine;
    tokens.splice(i, j - i + 1, ...outer);
  }
}

const runBeforeBook = run;
run = tokens => {
  partPass(tokens);
  tablePass(tokens);
  ifPass(tokens);
  return runBeforeBook(boolPass(tokens));
};

commands.push("Array[f, {4, 4}]", "Table[Random[Integer, {0, 9}], {i, 1, 5}, {j, 1, 5}]", "A[[1, 2]]", "If[x > 0, 1, 0]", "Length[A]");
// CircleThrough[{{x1,y1},{x2,y2},{x3,y3}}] : circle through three points
const numText = v => String(clean(+v.toFixed(8)));
const shifted = (name, c) => {
  const k = clean(+(-c).toFixed(8));
  return k === 0 ? name : name + (k > 0 ? "+" : "-") + Math.abs(k);
};
M.CircleThrough = pts => {
  const p = pts && pts.form ? pts.form : pts;
  if (!Array.isArray(p) || p.length !== 3 || p.some(r => !Array.isArray(r) || r.length !== 2 || r.some(n => typeof n !== "number")))
    throw new Error("Use: CircleThrough[{{x1, y1}, {x2, y2}, {x3, y3}}] with 3 points");
  const [[x1, y1], [x2, y2], [x3, y3]] = p;
  const d = 2 * (x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2));
  if (Math.abs(d) < 1e-12) throw new Error("These 3 points are on one straight line, so there is no circle");
  const s1 = x1 * x1 + y1 * y1, s2 = x2 * x2 + y2 * y2, s3 = x3 * x3 + y3 * y3;
  const cx = (s1 * (y2 - y3) + s2 * (y3 - y1) + s3 * (y1 - y2)) / d;
  const cy = (s1 * (x3 - x2) + s2 * (x1 - x3) + s3 * (x2 - x1)) / d;
  const r2 = (x1 - cx) ** 2 + (y1 - cy) ** 2;
  const r = Math.sqrt(r2);
  const D = -2 * cx, E = -2 * cy, F = cx * cx + cy * cy - r2;
  const sign = (v, t) => (v < 0 ? " - " : " + ") + (Math.abs(v) === 1 ? "" : numText(Math.abs(v))) + t;
  const general = "x^2 + y^2" + (Math.abs(D) > 1e-12 ? sign(D, "x") : "") + (Math.abs(E) > 1e-12 ? sign(E, "y") : "")
    + (Math.abs(F) > 1e-12 ? (F < 0 ? " - " : " + ") + numText(Math.abs(F)) : "") + " == 0";
  return { symbol: "Center = {" + numText(cx) + ", " + numText(cy) + "}   Radius = " + numText(r)
    + "\n(" + shifted("x", cx) + ")^2 + (" + shifted("y", cy) + ")^2 == " + numText(r2)
    + "\n" + general };
};
commands.push("CircleThrough[{{2, 1}, {10, 1}, {2, -5}}]");
// Plot[{f1[x], f2[x]}, {x, 0, 2 Pi}, PlotStyle -> {RGBColor[1,0,0], ...}]  -> drawn graph
const PLOT_COLORS = ["#5e81b5", "#e19c24", "#8fb032", "#eb6235", "#8778b3", "#c56e1a"];
const COLOR_NAMES = { Red: "#e00000", Green: "#00a000", Blue: "#0000e0", Black: "#000000", Orange: "#ff8000", Purple: "#8000c0", Gray: "#808080", Brown: "#8b4513", Yellow: "#d4b800", Cyan: "#00b0c0", Magenta: "#d000d0", Pink: "#ff60a0" };
const LOWER_NAMES = { sin: "Sin", cos: "Cos", tan: "Tan", cot: "Cot", sec: "Sec", csc: "Csc", exp: "Exp", log: "Log", sqrt: "Sqrt", abs: "Abs", sinh: "Sinh", cosh: "Cosh", tanh: "Tanh" };

const showBeforePlot = show;
show = v => (v && typeof v === "object" && v.svg) ? v.svg : showBeforePlot(v);

const niceStep = range => {
  const raw = range / 5, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
  return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
};
const tickList = (lo, hi) => {
  const step = niceStep(hi - lo), out = [];
  for (let k = Math.ceil(lo / step - 1e-9); k * step <= hi + step * 1e-9; k++) if (Math.abs(k) > 0) out.push(clean(+(k * step).toFixed(10)));
  return out;
};

const colorOf = seg => {
  const first = seg[0] ? seg[0].v : "";
  if (first === "RGBColor") {
    const args = splitArgs(seg.slice(2, seg.length - 1)).map(a => run(a.slice())[0]);
    if (args.length < 3 || args.some(n => typeof n !== "number")) throw new Error("Use: RGBColor[r, g, b] with numbers from 0 to 1");
    return "rgb(" + args.slice(0, 3).map(n => Math.round(255 * Math.min(1, Math.max(0, n)))).join(",") + ")";
  }
  return COLOR_NAMES[first] || null;
};

function drawPlot(curves, xa, xb, colors, userRange) {
  const W = 420, H = 280, L = 40, R = 14, T = 12, B = 24;
  const finite = curves.flatMap(c => c.filter(p => p.y !== null).map(p => p.y));
  if (!finite.length) throw new Error("The function has no real values in this range");
  let ya, yb;
  if (userRange) [ya, yb] = userRange;
  else {
    const s = finite.slice().sort((a, b) => a - b);
    const q = f => s[Math.min(s.length - 1, Math.floor(f * (s.length - 1)))];
    ya = s[0]; yb = s[s.length - 1];
    const lo = q(0.02), hi = q(0.98);
    if (yb - ya > 10 * (hi - lo) + 1e-9) { const pad = (hi - lo) * 0.1; ya = lo - pad; yb = hi + pad; }
    if (yb - ya < 1e-12) { ya -= 1; yb += 1; }
    const pad = (yb - ya) * 0.03; ya -= pad; yb += pad;
  }
  const sx = x => L + (x - xa) / (xb - xa) * (W - L - R), sy = y => T + (yb - y) / (yb - ya) * (H - T - B);
  const axisY = ya <= 0 && yb >= 0 ? sy(0) : H - B, axisX = xa <= 0 && xb >= 0 ? sx(0) : L;
  const f = n => n.toFixed(1);
  let g = '<line x1="' + L + '" y1="' + f(axisY) + '" x2="' + (W - R) + '" y2="' + f(axisY) + '" stroke="#000"/>'
    + '<line x1="' + f(axisX) + '" y1="' + T + '" x2="' + f(axisX) + '" y2="' + (H - B) + '" stroke="#000"/>';
  tickList(xa, xb).forEach(t => {
    g += '<line x1="' + f(sx(t)) + '" y1="' + f(axisY - 3) + '" x2="' + f(sx(t)) + '" y2="' + f(axisY + 3) + '" stroke="#000"/>'
      + '<text x="' + f(sx(t)) + '" y="' + f(axisY + 15) + '" font-size="11" text-anchor="middle">' + t + "</text>";
  });
  tickList(ya, yb).forEach(t => {
    g += '<line x1="' + f(axisX - 3) + '" y1="' + f(sy(t)) + '" x2="' + f(axisX + 3) + '" y2="' + f(sy(t)) + '" stroke="#000"/>'
      + '<text x="' + f(axisX - 6) + '" y="' + f(sy(t) + 4) + '" font-size="11" text-anchor="end">' + t + "</text>";
  });
  const jump = 0.5 * (yb - ya);
  curves.forEach((pts, k) => {
    let d = "", pen = false, prev = null;
    pts.forEach(p => {
      const ok = p.y !== null && p.y >= ya - (yb - ya) && p.y <= yb + (yb - ya);
      if (!ok || (prev !== null && Math.abs(p.y - prev) > jump)) pen = false;
      if (ok) { d += (pen ? "L" : "M") + f(sx(p.x)) + " " + f(Math.max(T, Math.min(H - B, sy(p.y)))) + " "; pen = true; }
      prev = ok ? p.y : null;
    });
    g += '<path d="' + d + '" fill="none" stroke="' + colors[k % colors.length] + '" stroke-width="1.8" stroke-linejoin="round"/>';
  });
  return { svg: '<svg viewBox="0 0 ' + W + " " + H + '" style="width:100%;max-width:560px;height:auto;background:#fff;display:block;font-family:Arial,sans-serif">' + g + "</svg>" };
}

function plotPass(tokens) {
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].v !== "Plot" || !tokens[i + 1] || tokens[i + 1].v !== "[") continue;
    const j = closingBracket(tokens, i + 2);
    const args = splitArgs(tokens.slice(i + 2, j));
    if (args.length < 2) throw new Error("Use: Plot[f[x], {x, 0, 10}]");
    const rangeSeg = args[1];
    if (rangeSeg[0].v !== "{" || rangeSeg[rangeSeg.length - 1].v !== "}") throw new Error("Use a range like {x, 0, 10}");
    const rp = splitArgs(rangeSeg.slice(1, -1));
    if (rp.length !== 3 || rp[0].length !== 1) throw new Error("Use a range like {x, 0, 10}");
    const name = rp[0][0].v;
    const braceEnd = seg => { let d = 0; for (let n = 0; n < seg.length; n++) { if ("([{".includes(seg[n].v)) d++; else if (")]}".includes(seg[n].v) && --d === 0) return n; } return -1; };
    const isList = args[0][0].v === "{" && braceEnd(args[0]) === args[0].length - 1;
    const exprs = isList ? splitArgs(args[0].slice(1, -1)) : [args[0]];
    const options = args.slice(2);
    const id = "plotResult" + tableId++;
    Object.defineProperty(vars, id, {
      get: () => {
        const xa = run(rp[1].slice())[0], xb = run(rp[2].slice())[0];
        if (typeof xa !== "number" || typeof xb !== "number" || !(xb > xa)) throw new Error("The range needs two numbers, like {x, 0, 10}");
        let colors = PLOT_COLORS, userRange = null;
        options.forEach(o => {
          const at = o.findIndex(t => t.v === "To");
          if (at < 1) return;
          const key = o[0].v, val = o.slice(at + 1);
          if (key === "PlotStyle") {
            const items = val[0] && val[0].v === "{" ? splitArgs(val.slice(1, -1)) : [val];
            const found = items.map(colorOf).filter(Boolean);
            if (found.length) colors = found;
          } else if (key === "PlotRange" && val[0] && val[0].v === "{") {
            const r = run(val.slice())[0];
            if (Array.isArray(r) && r.length === 2 && r.every(n => typeof n === "number")) userRange = r;
          }
        });
        const had = Object.hasOwn(vars, name), old = vars[name];
        const N = 300, curves = exprs.map(() => []);
        try {
          for (let n = 0; n <= N; n++) {
            const x = xa + (xb - xa) * n / N;
            vars[name] = x;
            exprs.forEach((e, k) => {
              let y = null;
              try { const r = run(e.map(t => ({ v: t.v, newLine: false })))[0]; if (typeof r === "number" && Number.isFinite(r)) y = r; } catch (err) { y = null; }
              curves[k].push({ x, y });
            });
          }
        } finally { if (had) vars[name] = old; else delete vars[name]; }
        return drawPlot(curves, xa, xb, colors, userRange);
      },
      configurable: true
    });
    tokens.splice(i, j - i + 1, { v: id, newLine: tokens[i].newLine });
  }
}

const runBeforePlot = run;
run = tokens => {
  tokens.forEach((t, k) => { if (LOWER_NAMES[t.v] && tokens[k + 1] && tokens[k + 1].v === "[") t.v = LOWER_NAMES[t.v]; });
  plotPass(tokens);
  return runBeforePlot(tokens);
};
commands.push("Plot[Sin[x], {x, 0, 2 Pi}]", "Plot[{Sin[x], Cos[x]}, {x, 0, 2 Pi}, PlotStyle -> {RGBColor[1, 0, 0], RGBColor[0, 0, 1]}]");
// Question 1: Solve (up to x^2, exact roots), GoldenRatio, Cos[15 Degree], N[x, 25], Print, x /. rule, Simplify
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const exactObj = (terms, display) => ({ exact: { terms, display } });
const exactDouble = e => e.terms.reduce((s, [p, q, n]) => s + p / q * Math.sqrt(n), 0);
const copyTokens = seg => seg.map(t => ({ v: t.v, newLine: false }));

if (!Object.hasOwn(vars, "Degree")) Object.defineProperty(vars, "Degree", { value: Math.PI / 180 });
Object.defineProperty(vars, "GoldenRatio", { value: exactObj([[1, 2, 1], [1, 2, 5]], "GoldenRatio") });

// ---- showing ----
const showBeforeExact = show;
show = v => {
  if (v && typeof v === "object") {
    if (v.exact) return v.exact.display;
    if (v.rule) return v.rule.name + " -&gt; " + show(v.rule.value);
    if (typeof v.print === "string") return "\u0001" + v.print;
  }
  return showBeforeExact(v);
};
const addOutputBeforePrint = addOutput;
addOutput = (after, label, html) => html.startsWith("\u0001") ? addOutputBeforePrint(after, "", html.slice(1)) : addOutputBeforePrint(after, label, html);

M.Print = (...items) => ({ print: items.map(v => show(v)).join("") });
M.ClearAll = () => null;
M.Clear = () => null;
M.Remove = () => null;

// ---- exact roots ----
const squareFree = D => {
  let f = 1, n = D;
  for (let k = 2; k * k <= n; k++) while (n % (k * k) === 0) { n /= k * k; f *= k; }
  return [f, n];
};
const surdText = (p, q, n, d) => {
  const body = Math.abs(q) === 1 ? "Sqrt[" + n + "]" : Math.abs(q) + " Sqrt[" + n + "]";
  if (p === 0) {
    const t = d > 1 ? body + "/" + d : body;
    return q < 0 ? (d > 1 ? "-(" + t + ")" : "-" + t) : t;
  }
  const top = p + (q < 0 ? " - " : " + ") + body;
  return d > 1 ? "(" + top + ")/" + d : top;
};
const rootValue = (p, q, n, d) => {
  const g = gcd(gcd(p, q), d) || 1;
  p /= g; q /= g; d /= g;
  if (d < 0) { p = -p; q = -q; d = -d; }
  const terms = p === 0 ? [[q, d, n]] : [[p, d, 1], [q, d, n]];
  return exactObj(terms, surdText(p, q, n, d));
};
const ratNumber = (p, q) => p / q;

function solveEquation(eq, name) {
  const had = Object.hasOwn(vars, name), old = vars[name];
  const f = t => {
    vars[name] = t;
    const l = run(copyTokens(eq[0]))[0], r = run(copyTokens(eq[1]))[0];
    if (typeof l !== "number" || typeof r !== "number") throw new Error("Solve needs an equation with numbers and " + name + " only");
    return l - r;
  };
  let a, b, c;
  try {
    const f0 = f(0), f1 = f(1), f2 = f(2);
    a = (f2 - 2 * f1 + f0) / 2; b = f1 - f0 - a; c = f0;
    for (const t of [-1, 3, 5]) {
      const got = f(t), want = a * t * t + b * t + c;
      if (Math.abs(got - want) > 1e-7 * (1 + Math.abs(got))) throw new Error("Solve works for equations up to " + name + "^2 for now");
    }
  } finally { if (had) vars[name] = old; else delete vars[name]; }
  let k = 0;
  for (let m = 1; m <= 1000 && !k; m++) if ([a, b, c].every(v => Math.abs(v * m - Math.round(v * m)) < 1e-7)) k = m;
  if (!k) throw new Error("Use whole numbers or simple fractions as coefficients");
  [a, b, c] = [a, b, c].map(v => Math.round(v * k));
  const rule = value => [{ rule: { name, value } }];
  if (a === 0) {
    if (b === 0) throw new Error(c === 0 ? "Every value of " + name + " is a solution" : "There is no solution");
    return [rule(ratNumber(-c, b))];
  }
  const D = b * b - 4 * a * c;
  if (D < 0) throw new Error("The roots are complex numbers; this site gives only real roots for now");
  const s = Math.round(Math.sqrt(D));
  if (s * s === D) {
    const r1 = ratNumber(-b - s, 2 * a), r2 = ratNumber(-b + s, 2 * a);
    return (r1 === r2 ? [r1] : [Math.min(r1, r2), Math.max(r1, r2)]).map(rule);
  }
  const [fq, n] = squareFree(D);
  const roots = [rootValue(-b, -fq, n, 2 * a), rootValue(-b, fq, n, 2 * a)];
  roots.sort((u, v) => exactDouble(u.exact) - exactDouble(v.exact));
  return roots.map(rule);
}

// ---- N[x, digits] with many digits ----
const bigSqrt = n => {
  if (n < 2n) return n;
  let x = 1n << BigInt((n.toString(2).length + 1) >> 1);
  for (;;) { const y = (x + n / x) >> 1n; if (y >= x) return x; x = y; }
};
function manyDigits(e, digits) {
  const approx = exactDouble(e);
  if (approx === 0) return "0";
  const mag = Math.floor(Math.log10(Math.abs(approx)));
  const P = digits + 25 + Math.max(0, -mag);
  const scale = 10n ** BigInt(P);
  let total = 0n;
  e.terms.forEach(([p, q, n]) => {
    const root = n === 1 ? scale : bigSqrt(BigInt(n) * scale * scale);
    total += BigInt(p) * root / BigInt(q);
  });
  const negative = total < 0n;
  if (negative) total = -total;
  const e10 = total.toString().length - 1 - P;
  const decimals = Math.max(0, digits - 1 - e10);
  const drop = BigInt(P - decimals);
  const half = 5n * 10n ** (drop - 1n);
  let r = ((total + half) / 10n ** drop).toString().padStart(decimals + 1, "0");
  if (decimals > 0) r = r.slice(0, r.length - decimals) + "." + r.slice(r.length - decimals);
  return (negative ? "-" : "") + r;
}
const nBeforeExact = M.N;
M.N = (v, digits) => {
  if (v && v.exact) {
    if (digits === undefined) return { symbol: String(Number(exactDouble(v.exact).toPrecision(6))) };
    if (!Number.isInteger(digits) || digits < 1 || digits > 500) throw new Error("Use N[value, 25] with a whole number from 1 to 500");
    return { symbol: manyDigits(v.exact, digits) };
  }
  return nBeforeExact(v);
};

// ---- equality with exact values ----
const equalBeforeExact = equalValue;
equalValue = parts => {
  const values = parts.map(p => {
    if (!p.length) throw new Error("A value is missing next to ==");
    return run(copyTokens(p))[0];
  });
  if (!values.some(v => v && v.exact)) return equalBeforeExact(parts);
  const asNumber = v => v && v.exact ? exactDouble(v.exact) : v;
  const first = asNumber(values[0]);
  const same = values.every(v => {
    const x = asNumber(v);
    return typeof x === "number" && typeof first === "number" && Math.abs(x - first) <= 1e-12 * (1 + Math.abs(first));
  });
  return { symbol: same ? "True" : "False" };
};

// ---- exact Sin, Cos, Tan of multiples of 15 degrees ----
const COS_TABLE = {
  0: 1, 15: exactObj([[1, 4, 6], [1, 4, 2]], "(1 + Sqrt[3])/(2 Sqrt[2])"), 30: exactObj([[1, 2, 3]], "Sqrt[3]/2"),
  45: exactObj([[1, 2, 2]], "1/Sqrt[2]"), 60: 0.5, 75: exactObj([[1, 4, 6], [-1, 4, 2]], "(-1 + Sqrt[3])/(2 Sqrt[2])"), 90: 0
};
const TAN_TABLE = {
  0: 0, 15: exactObj([[2, 1, 1], [-1, 1, 3]], "2 - Sqrt[3]"), 30: exactObj([[1, 3, 3]], "1/Sqrt[3]"),
  45: 1, 60: exactObj([[1, 1, 3]], "Sqrt[3]"), 75: exactObj([[2, 1, 1], [1, 1, 3]], "2 + Sqrt[3]")
};
const negate = v => typeof v === "number" ? (v === 0 ? 0 : -v)
  : exactObj(v.exact.terms.map(([p, q, n]) => [-p, q, n]), "-(" + v.exact.display + ")");
const cosDeg = a => {
  a = ((a % 360) + 360) % 360;
  if (a <= 90) return COS_TABLE[a];
  if (a <= 180) return negate(cosDeg(180 - a));
  if (a <= 270) return negate(cosDeg(a - 180));
  return cosDeg(360 - a);
};
const tanDeg = a => {
  a = ((a % 180) + 180) % 180;
  if (a === 90) throw new Error("Tan[90 Degree] is infinite");
  return a > 90 ? negate(tanDeg(180 - a)) : TAN_TABLE[a];
};
function degreePass(tokens) {
  for (let i = 0; i < tokens.length; i++) {
    const fn = tokens[i].v;
    if (!["Sin", "Cos", "Tan"].includes(fn) || !tokens[i + 1] || tokens[i + 1].v !== "[") continue;
    const j = closingBracket(tokens, i + 2);
    let inner = tokens.slice(i + 2, j).map(t => t.v), sign = 1;
    if (inner[0] === "-") { sign = -1; inner = inner.slice(1); }
    if (inner.length === 3 && inner[1] === "*") inner.splice(1, 1);
    if (inner.length !== 2 || !/^\d+$/.test(inner[0]) || inner[1] !== "Degree") continue;
    const angle = sign * Number(inner[0]);
    if (angle % 15 !== 0) continue;
    const value = fn === "Cos" ? cosDeg(angle) : fn === "Sin" ? cosDeg(angle - 90) : tanDeg(angle);
    const id = "degreeResult" + tableId++;
    Object.defineProperty(vars, id, { get: () => value, configurable: true });
    tokens.splice(i, j - i + 1, { v: id, newLine: tokens[i].newLine });
  }
}

// ---- Solve[...], Simplify[...], x /. rule, Print[...]; ----
function solvePass(tokens) {
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].v !== "Solve" || !tokens[i + 1] || tokens[i + 1].v !== "[") continue;
    const j = closingBracket(tokens, i + 2);
    const args = splitArgs(tokens.slice(i + 2, j));
    if (args.length !== 2) throw new Error("Use: Solve[x^2 - x - 1 == 0, x]");
    const eq = splitTop(args[0], "Eq");
    if (eq.length !== 2) throw new Error("Write the equation with ==, like Solve[x^2 - x - 1 == 0, x]");
    let unknown = args[1];
    if (unknown[0] && unknown[0].v === "{") unknown = unknown.slice(1, -1);
    if (unknown.length !== 1 || !/^[A-Za-z]/.test(unknown[0].v)) throw new Error("Solve one unknown at a time: Solve[equation, x]");
    const id = "solveResult" + tableId++, name = unknown[0].v;
    Object.defineProperty(vars, id, { get: () => solveEquation(eq, name), configurable: true });
    tokens.splice(i, j - i + 1, { v: id, newLine: tokens[i].newLine });
  }
}
function simplifyPass(tokens) {
  for (let i = 0; i < tokens.length; i++) {
    if (!["Simplify", "FullSimplify"].includes(tokens[i].v) || !tokens[i + 1] || tokens[i + 1].v !== "[") continue;
    const j = closingBracket(tokens, i + 2);
    const inner = tokens.slice(i + 2, j);
    const id = "simplifyResult" + tableId++;
    const parts = splitTop(inner, "Eq");
    Object.defineProperty(vars, id, {
      get: () => parts.length > 1 ? equalValue(parts) : run(copyTokens(inner))[0],
      configurable: true
    });
    tokens.splice(i, j - i + 1, { v: id, newLine: tokens[i].newLine });
  }
}
function replaceAllPass(tokens) {
  for (let i = 1; i < tokens.length; i++) {
    if (tokens[i].v !== "ReplaceAll") continue;
    const left = tokens[i - 1];
    if (!/^[A-Za-z]/.test(left.v)) throw new Error("Use: x /. rule  (a name on the left of /.)");
    let depth = 0, e = i + 1;
    for (; e < tokens.length; e++) {
      const v = tokens[e].v;
      if (depth === 0 && (v === ";" || v === "," || (tokens[e].newLine && e > i + 1))) break;
      if ("([{".includes(v)) depth++;
      if (")]}".includes(v)) { if (depth === 0) break; depth--; }
    }
    const right = tokens.slice(i + 1, e);
    if (!right.length) throw new Error("Write the rule after /.");
    const id = "replaceResult" + tableId++, name = left.v;
    Object.defineProperty(vars, id, {
      get: () => {
        const found = [].concat(run(copyTokens(right))[0]).flat(5).find(r => r && r.rule && r.rule.name === name);
        return found ? found.rule.value : { symbol: name };
      },
      configurable: true
    });
    tokens.splice(i - 1, e - i + 1, { v: id, newLine: left.newLine });
    i = i - 1;
  }
}
function printPass(tokens) {
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].v !== "Print" || !tokens[i + 1] || tokens[i + 1].v !== "[") continue;
    const j = closingBracket(tokens, i + 2);
    if (tokens[j + 1] && tokens[j + 1].v === ";") tokens.splice(j + 1, 1);
  }
}

// ---- "text" strings and /. in the typed text ----
let stringCount = 0;
const tokenizeBeforeStrings = tokenize;
tokenize = src => {
  src = src.replace(/"([^"\n]*)"/g, (all, text) => {
    const id = "textPiece" + stringCount++;
    vars[id] = { symbol: text.replace(/&/g, "&amp;").replace(/</g, "&lt;") };
    return " " + id + " ";
  });
  src = src.replace(/\/\.(?=\s*[A-Za-z{(])/g, " ReplaceAll ");
  return tokenizeBeforeStrings(src);
};

const runBeforeSolve = run;
run = tokens => {
  replaceAllPass(tokens);
  solvePass(tokens);
  simplifyPass(tokens);
  degreePass(tokens);
  printPass(tokens);
  return runBeforeSolve(tokens);
};
commands.push("Solve[x^2 - x - 1 == 0, x]", "N[Cos[15 Degree], 25]", "Print[\"Roots: \", roots]", "x /. roots[[2]]", "N[GoldenRatio, 25]");
// Do, For, While loops, n++, n--, n += 1, Break[]
let loopOutput = null;
const LOOP_LIMIT = 1000000;
const BREAK_SIGNAL = { loopBreak: true };
M.Break = () => { throw BREAK_SIGNAL; };

const printBeforeLoops = M.Print;
M.Print = (...items) => {
  const r = printBeforeLoops(...items);
  if (loopOutput) { loopOutput.push(r.print); return null; }
  return r;
};

const bodyCopy = seg => seg.map((t, k) => ({ v: t.v, newLine: k === 0 ? false : t.newLine }));
const loopNumber = (seg, what) => {
  const v = run(bodyCopy(seg))[0];
  if (typeof v !== "number") throw new Error(what + " must be a number");
  return v;
};
function runLoop(work) {
  const outer = loopOutput === null;
  if (outer) loopOutput = [];
  let lines = [];
  try {
    try { work(); } catch (e) { if (e !== BREAK_SIGNAL) throw e; }
  } finally {
    lines = loopOutput;
    if (outer) loopOutput = null;
  }
  return outer && lines.length ? { print: lines.join("<br>") } : null;
}

function iteratorOf(seg) {
  if (!seg.length) throw new Error("Write the range, like {k, 1, 10}");
  if (seg[0].v !== "{") return { name: null, from: 1, to: loopNumber(seg, "The number of repeats"), step: 1 };
  const p = splitArgs(seg.slice(1, -1));
  if (p.length === 1) return { name: null, from: 1, to: loopNumber(p[0], "The number of repeats"), step: 1 };
  if (p[0].length !== 1 || !/^[A-Za-z]/.test(p[0][0].v)) throw new Error("Write the range like {k, 1, 10}");
  const name = p[0][0].v;
  if (p.length === 2) return { name, from: 1, to: loopNumber(p[1], "The last value"), step: 1 };
  if (p.length > 4) throw new Error("Write the range like {k, 1, 10} or {k, 1, 10, 2}");
  return { name, from: loopNumber(p[1], "The first value"), to: loopNumber(p[2], "The last value"), step: p.length === 4 ? loopNumber(p[3], "The step") : 1 };
}

function doLoop(body, iterSegs) {
  const levels = iterSegs.map(iteratorOf);
  let guard = 0;
  const step = level => {
    if (level === levels.length) { run(bodyCopy(body)); return; }
    const { name, from, to, step: by } = levels[level];
    if (by === 0) throw new Error("The step cannot be 0");
    const count = Math.floor((to - from) / by + 1e-9) + 1;
    const had = name !== null && Object.hasOwn(vars, name), old = name !== null ? vars[name] : undefined;
    try {
      for (let n = 0; n < count; n++) {
        if (++guard > LOOP_LIMIT) throw new Error("The loop ran more than 1,000,000 times. Maybe it never stops?");
        if (name !== null) vars[name] = clean(from + n * by);
        step(level + 1);
      }
    } finally { if (name !== null) { if (had) vars[name] = old; else delete vars[name]; } }
  };
  return runLoop(() => step(0));
}

function loopPass(tokens) {
  for (let i = 0; i < tokens.length; i++) {
    const name = tokens[i].v;
    if (!["Do", "For", "While"].includes(name) || !tokens[i + 1] || tokens[i + 1].v !== "[") continue;
    const j = closingBracket(tokens, i + 2);
    const args = splitArgs(tokens.slice(i + 2, j));
    let work;
    if (name === "Do") {
      if (args.length < 2) throw new Error("Use: Do[expression, {k, 1, 10}]");
      work = () => doLoop(args[0], args.slice(1));
    } else if (name === "For") {
      if (args.length < 3 || args.length > 4) throw new Error("Use: For[start, test, increment, body]");
      work = () => {
        let guard = 0;
        return runLoop(() => {
          run(bodyCopy(args[0]));
          while (truth(bodyCopy(args[1]))) {
            if (++guard > LOOP_LIMIT) throw new Error("The loop ran more than 1,000,000 times. Maybe it never stops?");
            if (args[3]) run(bodyCopy(args[3]));
            run(bodyCopy(args[2]));
          }
        });
      };
    } else {
      if (args.length < 1 || args.length > 2) throw new Error("Use: While[test, body]");
      work = () => {
        let guard = 0;
        return runLoop(() => {
          while (truth(bodyCopy(args[0]))) {
            if (++guard > LOOP_LIMIT) throw new Error("The loop ran more than 1,000,000 times. Maybe it never stops?");
            if (args[1]) run(bodyCopy(args[1]));
          }
        });
      };
    }
    const id = "loopResult" + tableId++;
    Object.defineProperty(vars, id, { get: work, configurable: true });
    tokens.splice(i, j - i + 1, { v: id, newLine: tokens[i].newLine });
  }
}

// n++  n--  n += 1  n -= 1  n *= 2  n /= 2
function stepPass(tokens) {
  const isEnd = t => !t || t.newLine || [",", ";", "]", ")", "}"].includes(t.v);
  for (let i = 0; i < tokens.length - 2; i++) {
    if (!/^[A-Za-z]/.test(tokens[i].v) || (tokens[i].v === "Eq")) continue;
    const a = tokens[i + 1].v, b = tokens[i + 2].v, name = tokens[i].v, newLine = tokens[i].newLine;
    if ((a === "+" || a === "-") && b === a && isEnd(tokens[i + 3])) {
      tokens.splice(i, 3, { v: name, newLine }, { v: "=" }, { v: name }, { v: a }, { v: "1" });
    } else if ("+-*/".includes(a) && a.length === 1 && b === "=") {
      let depth = 0, e = i + 3;
      for (; e < tokens.length; e++) {
        const v = tokens[e].v;
        if (depth === 0 && (v === ";" || v === "," || (tokens[e].newLine && e > i + 3))) break;
        if ("([{".includes(v)) depth++;
        if (")]}".includes(v)) { if (depth === 0) break; depth--; }
      }
      const rhs = tokens.slice(i + 3, e);
      if (!rhs.length) throw new Error("Write a value after " + a + "=");
      tokens.splice(i, e - i, { v: name, newLine }, { v: "=" }, { v: name }, { v: a }, { v: "(" }, ...rhs, { v: ")" });
    }
  }
}

const runBeforeLoops = run;
run = tokens => {
  stepPass(tokens);
  loopPass(tokens);
  return runBeforeLoops(tokens);
};
commands.push("Do[fact = fact*k, {k, n}]", "For[fact = 1; n = 1, n <= 15, n++, fact = n*fact]", "While[n > 0, fact = fact*n; n--]");
