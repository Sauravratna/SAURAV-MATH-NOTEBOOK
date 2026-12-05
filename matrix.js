// matrix.js : matrix calculations
const EPS = 1e-9;
const clean = v => Math.abs(v - Math.round(v)) < 1e-8 ? Math.round(v) + 0 : v;
const tidy = a => a.map(r => r.map(clean));

function need(a, square) {
  const ok = Array.isArray(a) && a.length && a.every(r => Array.isArray(r) &&
    r.length === a[0].length && r.every(v => typeof v === "number"));
  if (!ok) throw new Error("A matrix is required");
  if (square && a.length !== a[0].length) throw new Error("A square matrix is required");
}

const M = {
  Dimensions(a) { need(a); return [a.length, a[0].length]; },
  IdentityMatrix(n) {
    return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => +(i === j)));
  },
  DiagonalMatrix(d) { return d.map((v, i) => d.map((_, j) => i === j ? v : 0)); },
  ConstantArray(v, [r, c]) { return Array.from({ length: r }, () => Array(c).fill(v)); },
  Transpose(a) { need(a); return a[0].map((_, j) => a.map(r => r[j])); },
  ConjugateTranspose(a) { return M.Transpose(a); }, // real matrices only
  Tr(a) { need(a, true); return clean(a.reduce((s, r, i) => s + r[i], 0)); },
  Dot(a, b) {
    need(a);
    const vector = !Array.isArray(b[0]);
    const B = vector ? b.map(v => [v]) : b;
    need(B);
    if (a[0].length !== B.length) throw new Error("Dimensions do not match");
    const p = tidy(a.map(r => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0))));
    return vector ? p.map(r => r[0]) : p;
  },
  Det(a) {
    need(a, true);
    const m = a.map(r => [...r]);
    let d = 1;
    for (let c = 0; c < m.length; c++) {
      let p = c;
      for (let r = c + 1; r < m.length; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
      if (Math.abs(m[p][c]) < EPS) return 0;
      if (p !== c) { [m[p], m[c]] = [m[c], m[p]]; d = -d; }
      d *= m[c][c];
      for (let r = c + 1; r < m.length; r++) {
        const f = m[r][c] / m[c][c];
        m[r] = m[r].map((v, j) => v - f * m[c][j]);
      }
    }
    return clean(d);
  },
  RowReduce(a, tol = EPS) {
    need(a);
    const m = a.map(r => [...r]);
    let row = 0;
    for (let c = 0; c < m[0].length && row < m.length; c++) {
      let p = row;
      for (let r = row + 1; r < m.length; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
      if (Math.abs(m[p][c]) < tol) { for (let r = row; r < m.length; r++) m[r][c] = 0; continue; }
      [m[p], m[row]] = [m[row], m[p]];
      const lead = m[row][c];
      m[row] = m[row].map(v => v / lead);
      for (let r = 0; r < m.length; r++) {
        if (r === row) continue;
        const f = m[r][c];
        m[r] = m[r].map((v, j) => v - f * m[row][j]);
      }
      row++;
    }
    return tidy(m);
  },
  MatrixRank(a) { return M.RowReduce(a).filter(r => r.some(v => Math.abs(v) > EPS)).length; },
  NullSpace(a, tol = EPS) {
    const R = M.RowReduce(a, tol), n = a[0].length, pivots = [];
    R.forEach(r => { const j = r.findIndex(v => Math.abs(v) > tol); if (j >= 0) pivots.push(j); });
    const basis = [];
    for (let f = n - 1; f >= 0; f--) {
      if (pivots.includes(f)) continue;
      const v = Array(n).fill(0);
      v[f] = 1;
      pivots.forEach((p, i) => v[p] = clean(-R[i][f]));
      basis.push(v);
    }
    return basis;
  },
  Inverse(a) {
    need(a, true);
    const n = a.length, I = M.IdentityMatrix(n);
    if (M.MatrixRank(a) < n) throw new Error("Matrix is singular, no inverse");
    return M.RowReduce(a.map((r, i) => [...r, ...I[i]])).map(r => r.slice(n));
  },
  LinearSolve(a, b) {
    need(a);
    if (b.length !== a.length) throw new Error("Dimensions do not match");
    const n = a[0].length, x = Array(n).fill(0);
    M.RowReduce(a.map((r, i) => [...r, b[i]])).forEach(r => {
      const j = r.findIndex(v => Math.abs(v) > EPS);
      if (j === n) throw new Error("No solution");
      if (j >= 0) x[j] = r[n];
    });
    return x;
  },
  MatrixPower(a, k) {
    need(a, true);
    if (!Number.isInteger(k)) throw new Error("Power must be an integer");
    const base = k < 0 ? M.Inverse(a) : a;
    let p = M.IdentityMatrix(a.length);
    for (let i = 0; i < Math.abs(k); i++) p = M.Dot(p, base);
    return p;
  },
  MatrixExp(a) {
    need(a, true);
    const mul = (x, y) => x.map(r => y[0].map((_, j) => r.reduce((t, v, k) => t + v * y[k][j], 0)));
    const norm = Math.max(...a.map(r => r.reduce((t, v) => t + Math.abs(v), 0)));
    const s = Math.max(0, Math.ceil(Math.log2(norm || 1)) + 1);
    const B = a.map(r => r.map(v => v / 2 ** s));
    let term = M.IdentityMatrix(a.length), sum = M.IdentityMatrix(a.length);
    for (let i = 1; i <= 20; i++) {
      term = mul(term, B).map(r => r.map(v => v / i));
      sum = sum.map((r, x) => r.map((v, y) => v + term[x][y]));
    }
    for (let i = 0; i < s; i++) sum = mul(sum, sum);
    return tidy(sum);
  },
  Minors(a) {
    need(a, true);
    const n = a.length, out = [];
    for (let i = n - 1; i >= 0; i--) {
      const row = [];
      for (let j = n - 1; j >= 0; j--)
        row.push(n === 1 ? 1 : M.Det(a.filter((_, r) => r !== i).map(r => r.filter((_, c) => c !== j))));
      out.push(row);
    }
    return out;
  },
  Adjugate(a) {
    const m = M.Minors(a), n = a.length;
    return a.map((_, i) => a.map((_, j) => (-1) ** (i + j) * m[n - 1 - j][n - 1 - i] + 0));
  },
  // coefficients of det(A - xI), constant term first
  CharCoefficients(a) {
    need(a, true);
    const n = a.length, c = Array(n + 1).fill(0);
    c[n] = 1;
    let B = M.IdentityMatrix(n);
    for (let k = 1; k <= n; k++) {
      const AB = M.Dot(a, B);
      c[n - k] = clean(-M.Tr(AB) / k);
      B = AB.map((r, i) => r.map((v, j) => v + (i === j ? c[n - k] : 0)));
    }
    return c.map(v => (-1) ** n * v + 0);
  },
  // real roots are numbers, complex roots are {re, im}
  Eigenvalues(a) {
    const c = M.CharCoefficients(a), n = a.length;
    let p = c.map(v => v / c[n]);
    const roots = [];
    // exact integer roots first, so repeated roots stay accurate
    const value = x => p.reduceRight((s, k) => s * x + k, 0);
    const bound = Math.min(1000, Math.ceil(1 + Math.max(...p.map(Math.abs))));
    for (let r = -bound; r <= bound; r++) {
      while (p.length > 1 && Math.abs(value(r)) < 1e-7) {
        const q = Array(p.length - 1);
        let carry = 0;
        for (let k = p.length - 1; k > 0; k--) { carry = p[k] + carry * r; q[k - 1] = carry; }
        p = q;
        roots.push(r);
      }
    }
    // remaining roots (Durand-Kerner method)
    const m = p.length - 1;
    const mul = (x, y) => [x[0] * y[0] - x[1] * y[1], x[0] * y[1] + x[1] * y[0]];
    const R = 1 + Math.max(...p.map(Math.abs));
    let z = Array.from({ length: m }, (_, i) =>
      [R * Math.cos(2 * Math.PI * i / m + 0.4), R * Math.sin(2 * Math.PI * i / m + 0.4)]);
    for (let it = 0; it < 1000; it++) {
      z.forEach((x, i) => {
        let val = [1, 0], den = [1, 0];
        for (let k = m - 1; k >= 0; k--) { val = mul(val, x); val[0] += p[k]; }
        z.forEach((y, j) => { if (i !== j) den = mul(den, [x[0] - y[0], x[1] - y[1]]); });
        const d = den[0] ** 2 + den[1] ** 2;
        if (!d) return;
        const q = mul(val, [den[0] / d, -den[1] / d]);
        z[i] = [x[0] - q[0], x[1] - q[1]];
      });
    }
    z.forEach(([re, im]) => roots.push(Math.abs(im) < 1e-6 ? clean(re) : { re: clean(re), im: clean(im) }));
    const size = v => typeof v === "number" ? Math.abs(v) : Math.hypot(v.re, v.im);
    return roots.sort((x, y) => size(y) - size(x) || (y.re ?? y) - (x.re ?? x));
  },
  Eigenvectors(a) {
    const values = M.Eigenvalues(a), out = [], done = [];
    if (values.some(v => typeof v !== "number")) throw new Error("Complex eigenvectors are not supported");
    values.forEach(l => {
      if (done.some(d => Math.abs(d - l) < 1e-6)) return;
      done.push(l);
      const count = values.filter(v => Math.abs(v - l) < 1e-6).length;
      const vecs = M.NullSpace(a.map((r, i) => r.map((v, j) => v - (i === j ? l : 0))), 1e-6);
      for (let k = 0; k < count; k++) out.push(vecs[k] || Array(a.length).fill(0));
    });
    return out;
  },
  Eigensystem(a) { return [M.Eigenvalues(a), M.Eigenvectors(a)]; }
};
