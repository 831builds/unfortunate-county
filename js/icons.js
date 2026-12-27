// Small drawings for the buttons.
const s = (box, d) => `<svg viewBox="0 0 ${box}" aria-hidden="true"><path fill-rule="evenodd" d="${d}"/></svg>`, gun = d => s('48 20', d);
export const ICON = {
  run: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="15.500" cy="3.800" r="2.300"/><path fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--amber)" d="M13.500 8.200L9 9.400 7.200 13M13.500 8.200L11 14l4 3-1 5M11 14l-2 4H4M13.500 8.200l2.500 3h4"/></svg>', ammo: s('24 24', 'M4 9l2-4 2 4v11H4zm6 0l2-4 2 4v11h-4zm6 0l2-4 2 4v11h-4z'),
  door: s('24 24', 'M4 21V2h12v2l4 1.5v15.5h2v1.5H2V21zm3-16.5V21h7V4.5zM11 12h2v2h-2zM16 6v15h2.5V6.9z'),
  bus: s('24 24', 'M3 5l2-2h14l2 2v13h-2v2h-3v-2H8v2H5v-2H3zm2 1v6h6V6zm8 0v6h6V6zM6 14v2h3v-2zm9 0v2h3v-2z'),
  paw: s('24 24', 'M12 11c3 0 6 3 6 6 0 2-1.500 3-3 3-1 0-2-.5-3-.5s-2 .5-3 .5c-1.500 0-3-1-3-3 0-3 3-6 6-6zM8.500 3c1.200 0 2 1.300 2 3s-.8 3-2 3-2-1.300-2-3 .8-3 2-3zm7 0c1.200 0 2 1.300 2 3s-.8 3-2 3-2-1.300-2-3 .8-3 2-3zM4 8c1.100 0 2 1.200 2 2.700S5.100 13.400 4 13.400s-2-1.200-2-2.700S2.900 8 4 8zm16 0c1.100 0 2 1.200 2 2.700s-.9 2.700-2 2.700-2-1.200-2-2.700.9-2.700 2-2.700z'),
  band: s('24 24', 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'),
  mounted: gun('M1 7h25v2h4V5h9v3h8v5h-8v2h-4l4 9h-4l-4-9h-1l-4 9h-4l4-9V10H1z'), pistol: gun('M13 4h24v6H25c0 3-3 3-5 3l-1 6h-7l2-9h-1z'), shotgun: gun('M1 11l12-4h33v3H33v3H20v-2h-5L3 17H1z'), rifle: gun('M1 8h15V6h13v2h17v2H29v2h-5l2 7h-4l-2-7h-3l-2 4h-4l1-4H9l-7 4H1z'), magnum: gun('M2 5h24v2h4l2-2h3l1 5c3 1 5 5 6 8h-7c-1-3-2-5-5-5h-3l-1 2h-4v-2h2v-2H16l-1-2H2z'), fifty: gun('M6 3h32v8H27c0 3-3 4-5 4v4h-9l2-8H6z'), smg: gun('M1 8h7V5h24v3h13v7h-3v-4H32v2h-5l1 6h-5l-1-6h-4v7h-5v-7H8V9H1z'),
  hammer: s('24 24', 'M3 7l5-4 8 3 1-2 3 1-2 6-3-1 1-2-4-1L7 21l-3-2L11 7 7 6 5 9z'), bat: s('24 24', 'M18 2c2-1 5 2 4 4L9 18l-3 1-2 3-2-2 3-2 1-3z'), crowbar: s('24 24', 'M15 2c4 0 7 3 6 7l-2 0c0-3-2-5-4-5-2 0-3 1-4 3L5 22l-3-1L9 6c1-3 3-4 6-4z'), axe: s('24 24', 'M14 3l2-1 1 2c3 0 5 2 5 5-2-1-4 0-5 2l-3-4L5 22l-3-1L13 6z'),
  lever: gun('M1 10l11-4h35v3H28v3H18l1 4h-5l-1-4h-2l-6 4H1z'), boomer: gun('M2 8h12V4h12v3h20v7H26v2H14l1 4h-5l-1-6H2z'),
  chainsaw: gun('M1 9h25V5h13l2 3h6v9h-6l-2-3H26v-1H1zM4 7h2v2H4zm5 0h2v2H9zm5 0h2v2h-2zm5 0h2v2h-2zM4 13h2v2H4zm5 0h2v2H9zm5 0h2v2h-2zm5 0h2v2h-2zM29 2h9v2h-9z'), nailer: gun('M10 3h24v7h-4l1 9h-8l-1-9h-4l-3 6h-5l1-6h-1V8H6V6h4z'), blower: gun('M1 7h6v1h18V4h4V2h12v2h3l2 5v6l-3 3H28l-3-4H7v1H1z'), tees: gun('M1 3h30v8H1zm32 0h9v8h-9zM14 13h20v3H14zm22 0h7l3 6h-6z'),
  hand: s('24 24', 'M8 11V4.500a1.500 1.500 0 013 0V10h.7V3a1.500 1.500 0 013 0v7h.7V4.500a1.500 1.500 0 013 0V15c0 4-2.600 7-6.400 7-3 0-4.600-1.300-6-4L3 13.600c-.7-1.500 1-2.700 2.200-1.600L8 14.500z'), nade: s('24 24', 'M10 2h7l3 6-1 1-3-4h-2v2c4 1 6 4 6 8 0 5-3 8-8 8s-8-3-8-8c0-4 2-7 6-8z'),
  down: s('24 24', 'M10 3h4v9h5l-7 8-7-8h5zM4 21h16v1.5H4z'),
  gen: s('24 24', 'M13 1L4 14h6l-2 9 11-14h-7l3-8z'),
  pry: s('24 24', 'M4 4h16v3H4zm0 6h7l-2 3H4zm9 0h7v3h-9zM4 17h16v3H4z'), out: s('24 24', 'M3 3h10v3H6v12h7v3H3zm11 4l7 5-7 5v-3H9v-4h5z'), in: s('24 24', 'M5 5l2-1h7l4 5 4 1v7h-2a3 3 0 01-6 0H10a3 3 0 01-6 0H2V10zm2 1L6 9h4V6zm5 0v3h4l-2-3z'), trade: s('24 24', 'M7 3l5 5H9v6H5V8H2zm10 18l-5-5h3v-6h4v6h3z'), wood: s('24 24', 'M2 8l14-4 6 2v4l-14 4-6-2zm0 6l6 2 14-4v4l-14 4-6-2z'),
};
