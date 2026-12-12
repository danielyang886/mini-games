export function area(poly) {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x, y] = poly[i],
      [u, v] = poly[(i + 1) % poly.length];
    s += x * v - y * u;
  }
  return Math.abs(s / 2);
}
// 用有向直线裁剪。凹形的分离部分在切线上连接，对面积没有贡献。
export function clip(poly, n, d) {
  const out = [];
  const dist = ([x, y]) => x * n[0] + y * n[1] - d;
  let a = poly.at(-1),
    u = dist(a);
  for (const b of poly) {
    const v = dist(b);
    if (u > 0 != v > 0)
      out.push(a.map((x, i) => x + ((b[i] - x) * u) / (u - v)));
    if (v > 0) out.push(b);
    a = b;
    u = v;
  }
  return out;
}
export function shape(seed, i) {
  let state = (seed + i * 71237) >>> 0;
  const rand = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const phase = rand() * 6.28,
    tilt = rand() * 6.28,
    lobes = [3, 4, 3, 5, 4][i];
  const p = Array.from({ length: 360 }, (_, j) => {
    const a = (j * Math.PI) / 180;
    const r =
      1 +
      (0.08 + i * 0.046) * Math.cos(lobes * a + phase) +
      (0.04 + 0.02 * i) * Math.sin((lobes - 1) * a + tilt) +
      0.047 * Math.cos(2 * a - tilt);
    return [r * Math.cos(a) * 1.12, r * Math.sin(a)];
  });
  const bounds = [0, 1].map((k) => {
    const v = p.map((a) => a[k]);
    return [Math.min(...v), Math.max(...v)];
  });
  const scale = Math.min(
    ...bounds.map(([a, b], k) => (k ? 273 : 331) / (b - a)),
  );
  return p.map((point) =>
    point.map(
      (x, k) => +(scale * (x - (bounds[k][0] + bounds[k][1]) / 2)).toFixed(2),
    ),
  );
}
