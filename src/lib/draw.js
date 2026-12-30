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

// The circle through three points: its center, its radius, and sweep, the SVG
// flag for going round from a through b to c. Null if the three are in line.
function circle([ax, ay], [bx, by], [cx, cy]) {
  // Zero means the points are in line, and its sign is the turn direction.
  const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  if (Math.abs(d) < 1e-9) return null;

  const a2 = ax * ax + ay * ay;
  const b2 = bx * bx + by * by;
  const c2 = cx * cx + cy * cy;
  const x = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d;
  const y = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
  return { x, y, r: Math.hypot(ax - x, ay - y), sweep: d > 0 ? 1 : 0 };
}

// The angle at the circle's center from start to end, going round its way:
// 0 to a whole turn, in radians.
function span({ x, y, sweep }, [sx, sy], [ex, ey]) {
  const a0 = Math.atan2(sy - y, sx - x);
  const a1 = Math.atan2(ey - y, ex - x);
  const TAU = 2 * Math.PI;
  return ((sweep ? a1 - a0 : a0 - a1) % TAU + TAU) % TAU;
}

// The path command that continues from start to end along the circle through
// peak, any point on the way: an A, or an L if the three are in line.
function through(start, peak, end) {
  const n = v => +v.toFixed(4);
  const [ex, ey] = end;
  const c = circle(start, peak, end);
  if (!c) return `L${n(ex)} ${n(ey)}`;
  const large = span(c, start, end) > Math.PI ? 1 : 0;
  return `A${n(c.r)} ${n(c.r)} 0 ${large} ${c.sweep} ${n(ex)} ${n(ey)}`;
}

// Appends a <path> that begins at start and follows the commands given.
function path([x, y], ...commands) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", "path");
  el.setAttribute("d", [`M${+x.toFixed(4)} ${+y.toFixed(4)}`, ...commands].join(" "));
  document.currentScript.parentNode.appendChild(el);
  return el;
}

// The middle of a curve from start to end. A peak given as a point is used as it
// is. Given as a number, it is a bend: how far the curve bows from the straight
// line, as a fraction of the distance between the ends. 0 is straight, .1
// gentle, .5 a half circle. It bows up when drawn left to right; a negative
// bend bows the other way.
function middle(start, peak, end) {
  if (typeof peak !== "number") return peak;
  const dx = end[0] - start[0], dy = end[1] - start[1];
  return [(start[0] + end[0]) / 2 + dy * peak,
          (start[1] + end[1]) / 2 - dx * peak];
}

// Circular arc through three points: start, peak (any point on the way), end.
// arc([0,0], [12,-2], [24,0]) -> appends a <path> to the enclosing element.
// The peak can be a bend instead (see middle): arc([0,0], .1, [24,0]).
// Pass true as a fourth argument to close the path back to the start.
function arc(start, peak, end, close = false) {
  peak = middle(start, peak, end);
  return path(start, through(start, peak, end), ...(close ? ["Z"] : []));
}

// A thick-and-thin stroke: a shape with two curved edges that meet in points at
// start and end. One edge passes through outer and the other through inner, so
// the gap between those two is the thickness there.
// swell([0,-2], [1,-1], [.5,-1], [0,0]) -> the bowl of a b, .5 thick.
// It is an area, not a line: color it with fill, and set stroke to none.
function swell(start, outer, inner, end) {
  const el = path(start, through(start, outer, end), through(end, inner, start), "Z");
  el.setAttribute("class", "swell");   // so a piece's CSS can fill it
  return el;
}

// A tapered stroke: width thick at start, narrowing evenly to tip at end, along
// the arc through peak, any point on the way. The three points are the middle
// of the stroke, the same ones arc takes. Put the wide end first.
// taper([0,0], [2,-1], [4,0])         -> a tenth as thick as the ends are apart
// taper([0,0], [2,-1], [4,0], .5, .1) -> .5 thick, narrowing to .1
// The peak can be a bend instead (see middle): taper([0,0], .1, [3,1], .25).
// It is an area, not a line: color it with fill, and set stroke to none.
function taper(start, peak, end, width = null, tip = 0) {
  peak = middle(start, peak, end);
  const [sx, sy] = start, [ex, ey] = end;
  const length = Math.hypot(ex - sx, ey - sy);
  const full = width ?? length / 10;
  const half = t => (full + (tip - full) * t) / 2;
  const c = circle(start, peak, end);

  // A point on an edge: a fraction t of the way along, then half the thickness
  // to one side (1) or the other (-1).
  const onLine = (t, side) => [
    sx + (ex - sx) * t - (ey - sy) / length * side * half(t),
    sy + (ey - sy) * t + (ex - sx) / length * side * half(t)];
  const onArc = (t, side) => {
    const angle = Math.atan2(sy - c.y, sx - c.x)
                + span(c, start, end) * t * (c.sweep ? 1 : -1);
    const r = c.r + side * half(t);
    return [c.x + r * Math.cos(angle), c.y + r * Math.sin(angle)];
  };
  const point = c ? onArc : onLine;

  // An edge that narrows evenly is a spiral, not an arc, so each is drawn as
  // eight short arcs. With one arc, the edges of a deep curve would cross.
  const steps = 8;
  const out = [], back = [];
  for (let i = 0; i < steps; i++) {
    const [a, b, c] = [i / steps, (i + .5) / steps, (i + 1) / steps];
    out.push(through(point(a, 1), point(b, 1), point(c, 1)));
    back.unshift(through(point(c, -1), point(b, -1), point(a, -1)));
  }
  const [x, y] = point(1, -1);
  const el = path(point(0, 1), ...out, `L${+x.toFixed(4)} ${+y.toFixed(4)}`, ...back, "Z");
  el.setAttribute("class", "taper");   // so a piece's CSS can fill it
  return el;
}

// Quarter circle between two points, worked out from the endpoints alone: the
// peak is the midpoint of the chord pushed perpendicular by 0.20711 of its
// length (the sagitta ratio of a 90-degree arc). It bows a quarter-turn
// anticlockwise off the line start -> end; swap the two to bow the other way.
function quarter(start, end, close = false) {
  const bend = (1 - Math.SQRT1_2) / Math.SQRT2;   // 0.20711
  return arc(start, bend, end, close);
}

window.draw = { grid, arc, swell, taper, quarter };
})();
