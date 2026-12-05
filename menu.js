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
