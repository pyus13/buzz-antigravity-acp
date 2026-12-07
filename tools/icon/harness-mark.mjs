// The marks beside Antigravity in Buzz: a bell-curve arch, thick at its peak
// and flaring into curved feet, slate blue below and a softly tinted crown in
// muted hues, with a small orb floating above it. Alone beside
// each model; with a "+" badge beside "Antigravity (ACP)" in the Harness
// picker, so it reads as Antigravity, extended, at 20 px.

const f = (n) => Number(n.toFixed(2));

/** The arch in a box from (x, y), `w` wide and `h` tall. */
export function archPath(x, y, w, h) {
  const p = (u, v) => `${f(x + u * w)} ${f(y + v * h)}`;
  return [
    `M${p(0.02, 1)}`,
    `C${p(0.16, 0.86)} ${p(0.3, 0)} ${p(0.5, 0)}`,
    `C${p(0.7, 0)} ${p(0.84, 0.86)} ${p(0.98, 1)}`,
    `C${p(0.9, 1.03)} ${p(0.8, 0.98)} ${p(0.76, 0.9)}`,
    `C${p(0.66, 0.66)} ${p(0.6, 0.38)} ${p(0.5, 0.38)}`,
    `C${p(0.4, 0.38)} ${p(0.34, 0.66)} ${p(0.24, 0.9)}`,
    `C${p(0.2, 0.98)} ${p(0.1, 1.03)} ${p(0.02, 1)}`,
    "Z",
  ].join(" ");
}

/** Blue below, a crown of shifted hues on top that fades into it. */
const fills = (id, x, y, w, h) => `
    <linearGradient id="${id}-base" x1="0" y1="${y + h}" x2="0" y2="${y}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#5F72A0"/><stop offset="1" stop-color="#7C8DB8"/></linearGradient>
    <linearGradient id="${id}-crown" x1="${x + w * 0.22}" y1="0" x2="${x + w * 0.82}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#8CB5A4"/><stop offset="0.35" stop-color="#D6C392"/><stop offset="0.65" stop-color="#CF9A8E"/><stop offset="1" stop-color="#A79BCF"/></linearGradient>
    <linearGradient id="${id}-fade" x1="0" y1="${y}" x2="0" y2="${y + h * 0.62}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="0.9"/><stop offset="0.55" stop-color="#fff" stop-opacity="0.6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="${id}-top"><rect width="32" height="32" fill="url(#${id}-fade)"/></mask>`;

function arch(id, x, y, w, h) {
  const d = archPath(x, y, w, h);
  return `<path d="${d}" fill="url(#${id}-base)"/><path d="${d}" fill="url(#${id}-crown)" mask="url(#${id}-top)"/>`;
}

/** The model mark: the arch and its orb. */
export function modelMark() {
  const [x, y, w, h] = [5, 8.5, 22, 20];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <defs>${fills("am", x, y, w, h)}</defs>
  ${arch("am", x, y, w, h)}
  <circle cx="16" cy="3.6" r="2.4" fill="#A9B7D6"/>
</svg>`;
}

/** The harness mark: the arch and orb, cut around a "+" badge. */
export function harnessMark() {
  const [x, y, w, h] = [3, 8, 22, 19.5];
  const [bx, by, br] = [25.3, 25.3, 5.9];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <defs>
    ${fills("ah", x, y, w, h)}
    <mask id="ah-cut"><rect width="32" height="32" fill="#fff"/><circle cx="${bx}" cy="${by}" r="${br + 1.25}" fill="#000"/></mask>
  </defs>
  <g mask="url(#ah-cut)">${arch("ah", x, y, w, h)}</g>
  <circle cx="14" cy="3.2" r="2.3" fill="#A9B7D6"/>
  <circle cx="${bx}" cy="${by}" r="${br}" fill="#5F72A0"/>
  <g transform="translate(${bx} ${by})"><path d="M0 -2.85 V2.85 M-2.85 0 H2.85" stroke="#F5F8FF" stroke-width="1.6" stroke-linecap="round"/></g>
</svg>`;
}
