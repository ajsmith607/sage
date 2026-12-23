// Shared drawing helpers for SAGE pieces. Published work depends on this file:
// keep existing functions behaving as they do, and add a new function for
// different behavior. Each call draws into the element holding its <script>.
(function () {

// Grid lines every n units across the viewBox, numbered if labels is true.
// origin, such as [3, 6], is the point to count from: a line passes through it
// in each direction, and the labels there read 0. Only the grid changes, not
// the drawing. Without an origin, the labels are the piece's own coordinates.
function grid(n, labels = false, origin = null) {
  const g  = document.currentScript.parentNode;
  const NS = "http://www.w3.org/2000/svg";
  const vb = g.ownerSVGElement.viewBox.baseVal;
  const x0 = vb.x, y0 = vb.y;
  const x1 = x0 + vb.width, y1 = y0 + vb.height;
  const [ox, oy] = origin ?? [0, 0];
  // The first line inside the viewBox, counted from the origin if there is one.
  const first = (min, o) => origin ? o + (Math.floor((min - o) / n) + 1) * n : min + n;
  const padx = vb.width  * .03, pady = vb.height * .03;
  const line = (xa, ya, xb, yb) => {
    const el = document.createElementNS(NS, "line");
    el.setAttribute("x1", xa); el.setAttribute("y1", ya);
    el.setAttribute("x2", xb); el.setAttribute("y2", yb);
    g.appendChild(el);
  };
  const label = (x, y, v) => {
    const el = document.createElementNS(NS, "text");
    el.setAttribute("x", x); el.setAttribute("y", y);
    el.setAttribute("class", "axis");
    el.textContent = +v.toFixed(2);
    g.appendChild(el);
  };
  for (let x = first(x0, ox); x < x1; x += n) {
    line(x, y0, x, y1);
    if (labels) label(x, y1 - pady, x - ox);
  }
  for (let y = first(y0, oy); y < y1; y += n) {
    line(x0, y, x1, y);
    if (labels) label(x1 - padx, y, y - oy);
  }
}

// The path command that continues from start to end along the circle through
// peak, any point on the way: an A, or an L if the three are in line.
function through([sx, sy], [px, py], [ex, ey]) {
  const n = v => +v.toFixed(4);

  // Twice the signed area of the triangle. Zero means the points are
  // collinear (no circle through them), so fall back to a straight line.
  // Its sign is also the turn direction, which is the sweep flag.
  const d = 2 * (sx * (py - ey) + px * (ey - sy) + ex * (sy - py));
  if (Math.abs(d) < 1e-9) return `L${n(ex)} ${n(ey)}`;

  // Circumcentre, and the radius from it.
  const s2 = sx * sx + sy * sy;
  const p2 = px * px + py * py;
  const e2 = ex * ex + ey * ey;
  const cx = (s2 * (py - ey) + p2 * (ey - sy) + e2 * (sy - py)) / d;
  const cy = (s2 * (ex - px) + p2 * (sx - ex) + e2 * (px - sx)) / d;
  const r  = Math.hypot(sx - cx, sy - cy);

  // Sweep the way the peak turns; large-arc if that way round is > 180°.
  const sweep = d > 0 ? 1 : 0;
  const a0 = Math.atan2(sy - cy, sx - cx);
  const a1 = Math.atan2(ey - cy, ex - cx);
  const TAU = 2 * Math.PI;
  const span = ((sweep ? a1 - a0 : a0 - a1) % TAU + TAU) % TAU;
  const large = span > Math.PI ? 1 : 0;

  return `A${n(r)} ${n(r)} 0 ${large} ${sweep} ${n(ex)} ${n(ey)}`;
}

// Appends a <path> that begins at start and follows the commands given.
function path([x, y], ...commands) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", "path");
  el.setAttribute("d", [`M${+x.toFixed(4)} ${+y.toFixed(4)}`, ...commands].join(" "));
  document.currentScript.parentNode.appendChild(el);
  return el;
}

// Circular arc through three points: start, peak (any point on the way), end.
// arc([0,0], [12,-2], [24,0]) -> appends a <path> to the enclosing element.
// Pass true as a fourth argument to close the path back to the start.
function arc(start, peak, end, close = false) {
  return path(start, through(start, peak, end), ...(close ? ["Z"] : []));
}

// A thick-and-thin stroke: a shape with two curved edges that meet in points at
// start and end. One edge passes through outer and the other through inner, so
// the gap between those two is the thickness there.
// swell([0,-2], [1,-1], [.5,-1], [0,0]) -> the bowl of a b, .5 thick.
// It is an area, not a line: color it with fill, and set stroke to none.
function swell(start, outer, inner, end) {
  return path(start, through(start, outer, end), through(end, inner, start), "Z");
}

// Quarter circle between two points, worked out from the endpoints alone: the
// peak is the midpoint of the chord pushed perpendicular by 0.20711 of its
// length (the sagitta ratio of a 90-degree arc). It bows a quarter-turn
// anticlockwise off the line start -> end; swap the two to bow the other way.
function quarter(start, end, close = false) {
  const dx = end[0] - start[0], dy = end[1] - start[1];
  const s  = (1 - Math.SQRT1_2) / Math.SQRT2;   // 0.20711
  const peak = [(start[0] + end[0]) / 2 + dy * s,
                (start[1] + end[1]) / 2 - dx * s];
  return arc(start, peak, end, close);
}

window.draw = { grid, arc, swell, quarter };
})();
