// The marks beside Antigravity in Buzz: an orb lifting off a bold upward
// chevron, in the plugin's own indigo to coral, with a cyan orb. Alone beside each model;
// with a "+" badge beside "Antigravity (ACP)" in the Harness picker, so it
// reads as Antigravity, extended, at 20 px.

const gradient = (id, x1, y1, x2, y2) =>
  `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#5B5BF0"/><stop offset="0.4" stop-color="#9A5CF2"/><stop offset="0.72" stop-color="#D452D9"/><stop offset="1" stop-color="#FF7A8A"/></linearGradient>`;
const orbFill = (id, cx, cy, r) =>
  `<radialGradient id="${id}" cx="${cx - r * 0.35}" cy="${cy - r * 0.35}" r="${r * 1.4}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#9FF3FF"/><stop offset="1" stop-color="#1E9BD8"/></radialGradient>`;

/** The chevron from (x0, y) up to the apex and down to (x1, y), and the orb
 * floating above the apex. */
function glyph(prefix, x0, x1, y, apexY, orb) {
  const mid = (x0 + x1) / 2;
  // The orb hovers: lift streaks under it, its shadow on the chevron below.
  const gap = apexY - (orb.cy + orb.r);
  const streak = (dx, len) =>
    `<path d="M${mid + dx} ${orb.cy + orb.r + 1.1} v${len}" stroke="#7FD9F5" stroke-opacity="0.8" stroke-width="1.2" stroke-linecap="round"/>`;
  return `<ellipse cx="${mid}" cy="${apexY - 1.9}" rx="${orb.r * 0.75}" ry="0.75" fill="#3A2C8F" fill-opacity="0.3"/>
  <path d="M${x0} ${y} L${mid} ${apexY} L${x1} ${y}" fill="none" stroke="url(#${prefix}-arc)" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>
  ${streak(-2.3, gap * 0.22)}${streak(0, gap * 0.32)}${streak(2.3, gap * 0.22)}
  <circle cx="${mid}" cy="${orb.cy}" r="${orb.r}" fill="url(#${prefix}-orb)"/>`;
}

/** The model mark: the glyph alone. */
export function modelMark() {
  const orb = { cy: 6.2, r: 4.4 };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <defs>${gradient("am-arc", 4, 0, 28, 0)}${orbFill("am-orb", 16, orb.cy, orb.r)}</defs>
  ${glyph("am", 3.5, 28.5, 25.5, 17, orb)}
</svg>`;
}

/** The harness mark: the glyph, cut around a "+" badge. */
export function harnessMark() {
  const [bx, by, br] = [25.3, 25.3, 5.9];
  const orb = { cy: 5.8, r: 4.2 };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <defs>
    ${gradient("ah-arc", 2, 0, 26, 0)}${orbFill("ah-orb", 14, orb.cy, orb.r)}
    <mask id="ah-cut"><rect width="32" height="32" fill="#fff"/><circle cx="${bx}" cy="${by}" r="${br + 1.25}" fill="#000"/></mask>
  </defs>
  <g mask="url(#ah-cut)">${glyph("ah", 2.5, 25.5, 24.5, 16.5, orb)}</g>
  <circle cx="${bx}" cy="${by}" r="${br}" fill="#5B5BF0"/>
  <g transform="translate(${bx} ${by})"><path d="M0 -2.85 V2.85 M-2.85 0 H2.85" stroke="#F5F8FF" stroke-width="1.6" stroke-linecap="round"/></g>
</svg>`;
}
