// The renderer. Plain WebGL 1, so it runs on old phones, and nothing is downloaded: textures, light and shapes are all worked out here.
//
// What keeps it cheap: the yard's shadows are drawn once and kept, only nearby bodies cast moving ones, every body is a single
// draw call, and the picture gets smaller by itself when a phone can't keep up (see Pace at the end).
import { WIDE, M } from './geo.js';
import { camera, lens, joint, clamp, seeded, smooth } from './math.js';
import { PAL } from './body.js';
import { LAMPS, ROOMS, LEVEL } from './level.js';
import { Lawn, REACH } from './lawn.js';

const BARE = { print: new Float32Array(4), stain: new Float32Array(4) }, MINE = { dye: new Float32Array(24), ink: new Float32Array(3), print: new Float32Array(4), stain: new Float32Array([0, 0, 0, 2]) };
const NEAR = 4; // how many rooms with their own light are known at a time

export const SUN = (() => { const v = [-0.62, 0.42, 0.5], l = Math.hypot(...v); return v.map(q => q / l); })(); // where the light comes from: low, behind your left shoulder
export const SKY = { top: [0.035, 0.055, 0.12], mid: [0.2, 0.15, 0.2], low: [0.62, 0.3, 0.15] };

const VERT = `
attribute vec3 p, n, c; attribute vec4 m; uniform mat4 vp; varying vec3 vP, vN, vC, vL; varying float vM;
#ifdef SKIN
uniform vec4 bone[${PAL * 3}]; uniform vec3 dye[8]; varying vec2 vS;
#endif
#ifdef WIND
uniform vec2 wind; uniform vec3 near;
#endif
void main() {
  vC = c; vM = m.x; vL = p; vec3 q = p, k = n;
#ifdef SKIN
  vec3 z = step(c, vec3(-1e-5)); float slot = z.x + z.y * 2. + z.z * 4.; vS = vec2(slot, max(max(-c.r, -c.g), -c.b)); if (slot > .5) vC = dye[int(slot + .5)] * vS.y; /* below zero: not a color but which of this body's own colors, and how bright */
  int a = int(m.y + .5) * 3, b = int(m.z + .5) * 3; float w = m.w; vec4 v = vec4(p, 1.);
  vec4 r0 = mix(bone[a], bone[b], w), r1 = mix(bone[a + 1], bone[b + 1], w), r2 = mix(bone[a + 2], bone[b + 2], w);
  q = vec3(dot(r0, v), dot(r1, v), dot(r2, v)); k = vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n));
#endif
#ifdef WIND
  float s = m.w; q.x += (sin(wind.x + p.x * .7 + p.z * .4) + .5 * sin(wind.x * 2.3 + p.z * 1.7)) * s * .16; q.z += cos(wind.x * .8 + p.x * .5) * s * .07;
  vec2 away = q.xz - near.xz; float d = length(away); q.xz += away / max(d, .05) * s * .5 * max(0., 1. - d); q.y -= s * .4 * max(0., 1. - d);
#endif
#ifdef WIND
  if (near.y > 0.) q.y = min(q.y, m.w * smoothstep(near.y, near.y * .55, d)); // shorter and shorter toward the edge, so you never see it end
#endif
  vP = q; vN = k; gl_Position = vp * vec4(q, 1.);
}`;

// The last touch, the same for everything: a little more color, cooler shadows, and darker toward the corners
const FILM = `uniform vec2 frame; vec3 film(vec3 o) { float l = dot(o, vec3(.3, .55, .15)); o = mix(vec3(l), o, 1.14); o += vec3(-.012, .002, .02) * (1. - l) * (1. - l); vec2 q = gl_FragCoord.xy * frame - .5; return o * (1. - .5 * dot(q, q)); }
`;
const FRAG = `
precision highp float;
${FILM}
varying vec3 vP, vN, vC, vL; varying float vM;
uniform sampler2D grain, still, moving; uniform mat4 stillVP, movingVP; uniform vec3 eye, look, sun, fogA, fogB; uniform vec4 lampP[5], lampC[5], room[${NEAR}]; uniform float roof[${NEAR}]; uniform vec4 flash; uniform vec3 flashC; uniform vec2 held; uniform vec4 opt; uniform vec4 night; // night: how dark, how wet, how much mist on the ground and where it has drifted to. held: 1 for what's in your own hands, and how much sun you stand in. opt: torch, moving shadows, detail, brightness
#ifdef SKIN
uniform vec4 print, stain; uniform vec3 ink; varying vec2 vS;
float cloth(vec2 u, float k) { // the print on somebody's shirt: how much of the other color
  vec2 q = u * k; if (k < 0.) return 0.; float t = print.x;
  if (t < 1.5) return step(.5, fract(q.y)); if (t < 2.5) return .5 * step(.62, fract(q.x)) + .5 * step(.62, fract(q.y)); if (t < 3.5) { vec2 g = q + vec2(.5 * mod(floor(q.y), 2.), 0.); return step(length(fract(g) - .5), .27); } if (t < 4.5) return step(.8, fract(q.x));
  if (t < 5.5) return step(.52, texture2D(grain, u * k * .06 + print.w).r); if (t < 6.5) { vec2 g = floor(q), f = fract(q) - .5; float h = fract(sin(dot(g, vec2(12.9, 78.2)) + print.w) * 43758.5); f += (vec2(h, fract(h * 7.3)) - .5) * .45; float a = atan(f.y, f.x); return step(length(f), .24 + .1 * cos(a * 5. + h * 6.)) * step(.2, h); }
  if (t < 7.5) return mod(floor(q.x) + floor(q.y), 2.); return step(1.2, u.y) * step(u.y, 1.31);
}
#endif
float depth(vec4 c) { return dot(c, vec4(1., 1. / 255., 1. / 65025., 0.)); }
float sees(sampler2D t, vec3 q, float px, float bias) {
  if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1. || q.z > 1.) return 1.;
  float z = q.z - bias; vec2 g = q.xy / px - .5, f = fract(g), b = (floor(g) + .5) * px;
  float a = step(z, depth(texture2D(t, b))), c = step(z, depth(texture2D(t, b + vec2(px, 0.)))), d = step(z, depth(texture2D(t, b + vec2(0., px)))), e = step(z, depth(texture2D(t, b + vec2(px, px))));
  return mix(mix(a, c, f.x), mix(d, e, f.x), f.y);
}
void main() {
  vec3 N = vN / max(length(vN), 1e-4), V = eye - vP; float far = length(V); V /= far; vec3 c = vC; float m = floor(vM + .5);
#ifdef SKIN
  if (print.x > .5 && (vS.x > .5 && vS.x < 1.5 || print.z > .5 && vS.x > 1.5 && vS.x < 2.5)) { float k = cloth(vec2(vL.x + vL.z * .8, vL.y), print.y); c = mix(c, ink * vS.y, k * mix(1., .55, smoothstep(9., 24., far))); }
#endif
  if (m == 1.) { c *= 1.7; }
  vec3 an = abs(N); vec2 uv = an.y > .6 ? vL.xz : an.x > an.z ? vL.zy : vL.xy; float shine = 0., gloss = 24., soft = 0.;
  if (opt.z > 0. || m == 4. || m == 5. || m == 6. || m == 15.) {
    vec4 a = texture2D(grain, uv * .11), b = texture2D(grain, uv * .9);
    if (m == 3.) { c *= .45 + .75 * a.r + .55 * b.g; c = mix(c, c * vec3(1.35, 1.12, .7), smoothstep(.45, .7, a.g)); soft = .2; }
    else if (m == 2.) { c *= .55 + .5 * a.r + .4 * b.g; c *= 1. - .22 * smoothstep(.56, .68, texture2D(grain, uv * .031).r); c *= 1. - .5 * smoothstep(.02, .004, abs(texture2D(grain, uv * .055 + .3).r - .47)) * smoothstep(.4, .6, texture2D(grain, uv * .023).g); shine = .12; if (night.y > 0.) { c *= 1. - .35 * night.y; float pool = smoothstep(.42, .66, texture2D(grain, uv * .045 + .17).r); shine += night.y * (.35 + 1.1 * pool); gloss = 60.; } }
    else if (m == 12.) { c *= .5 + .6 * a.r + .4 * b.g; }
    else if (m == 4.) { float y = fract(vL.y / .17); c *= mix((.62 + .38 * smoothstep(0., .16, y)) * (.95 + .1 * y), .97, smoothstep(12., 38., far)); /* the lines fade out before they get finer than a dot and start to crawl */ c *= .68 + .3 * a.r + .25 * texture2D(grain, uv * vec2(.12, 1.6)).b; c = mix(c, c * vec3(.62, .6, .5), smoothstep(.7, .0, vL.y) * .7 * a.g); }
    else if (m == 5.) { vec2 s = vec2(vL.x / .34, vL.y / .13); float row = floor(s.y); s.x += mod(row, 2.) * .5; vec2 f = fract(s); c *= mix((.55 + .45 * smoothstep(0., .2, f.y)) * (.8 + .2 * smoothstep(.0, .06, f.x)) * (.7 + .6 * fract(sin(dot(floor(s), vec2(12.9, 78.2))) * 43.7)), .94, smoothstep(12., 38., far)); c *= .7 + .5 * b.g; }
    else if (m == 6.) { float k = uv.y / .16, l = fract(k); c *= .72 + .28 * smoothstep(0., .07, l) * smoothstep(1., .93, l); c *= .6 + .45 * texture2D(grain, vec2(uv.x * .35 + floor(k) * .37, uv.y * 3.)).b + .25 * a.r; shine = .1; }
    else if (m == 15.) { vec2 s = uv / .46, f = abs(fract(s) - .5); float k = mod(floor(s.x) + floor(s.y), 2.), h = fract(sin(dot(floor(s), vec2(12.9, 78.2))) * 43.7); c *= mix(.42, 1., k) * (.92 + .1 * h) * (1. - .5 * smoothstep(.485, .496, max(f.x, f.y))) * (.72 + .35 * a.r); c = mix(c, c * vec3(.6, .5, .36), smoothstep(.5, .72, a.g) * .6); shine = .3; gloss = 40.; }
    else if (m == 10.) { c *= .78 + .2 * a.r + .14 * b.g; c = mix(c, c * vec3(.7, .62, .45), smoothstep(.55, .75, a.g) * .5); }
    else if (m == 8.) { vec2 q = vec2(vL.x + vL.z, vL.y); c *= .66 + .34 * texture2D(grain, q * vec2(1.2, .5)).r + .3 * texture2D(grain, q * 5.).g; }
    else if (m == 7.) { c *= .74 + .5 * texture2D(grain, vL.xy * 2.2 + vL.z).r; shine = .16; gloss = 14.; }
    else if (m == 11.) { c *= .35 + 1.1 * texture2D(grain, uv * .7).g; soft = .35; }
    else if (m == 13.) { shine = .3; gloss = 30.; }
  }
#ifdef SKIN
  if (stain.w > .5 && stain.w < 1.5 && m == 7. && far < 30.) { // skin that's been dead a while: blotches, veins, and a face with everything sunk in. How much of each depends on whose it is
    float id = stain.x, h1 = fract(id * 7.31), h2 = fract(id * 3.77), h3 = fract(id * 11.9); vec2 q = vL.xy + vL.z * vec2(.7, -.5); float rot = texture2D(grain, q * .9 + id).r, vein = texture2D(grain, q * 1.7 - id).g;
    c = mix(c, c * mix(vec3(.62, .5, .72), vec3(.55, .66, .38), h1), smoothstep(.5, .68, rot) * (.4 + .5 * h2)); c = mix(c, c * vec3(.45, .42, .6), smoothstep(.022, .006, abs(vein - .5)) * (.25 + .5 * h3) * smoothstep(12., 5., far));
    if (vL.y > 1.5 && vL.z < 0.02 && abs(vL.x) < .11) { float x = abs(vL.x); vec2 e = vec2(x - .034, (vL.y - 1.643) * 1.15), k = vec2(x - .058, (vL.y - 1.588) * .8), l = vec2(vL.x * .8, vL.y - 1.555); float raw = texture2D(grain, q * 4.3 + id * 2.).b, side = smoothstep(-.005, .02, vL.x * sign(h1 - .5) - .028 + (rot - .5) * .22 + (raw - .5) * .05) * step(.74, h2);
      c *= mix(vec3(1.), vec3(.34, .24, .3), smoothstep(.046, .014, length(e)) * (.6 + .4 * h2)); c *= 1. - .42 * smoothstep(.034, .008, length(k)) * (.4 + .6 * h3); c = mix(c, vec3(.16, .02, .015), smoothstep(.004, -.008, length(l) - .034 + (raw - .5) * .11) * step(.45, h3) * .8); c = mix(c, mix(vec3(.13, .02, .014), vec3(.05, .006, .005), smoothstep(.4, .6, raw)), side * .92); } }
  if (stain.w > 1.5 && stain.w < 2.5) { // your own hands and what's in them: worn metal, and everything that came flying at you
    vec2 q = vL.xy + vL.zx * vec2(.9, .7); if (m == 9.) { float scratch = texture2D(grain, vec2(dot(vL, vec3(3., 2., .4)), dot(vL, vec3(.7, 9., 11.)))).b, worn = texture2D(grain, q * 6.).g; c *= .82 + .3 * worn; c += vec3(.16, .155, .15) * smoothstep(.66, .76, scratch) * .5; }
    float n = texture2D(grain, q * 2.6 + stain.x).r * .6 + texture2D(grain, q * 9. - stain.x).g * .5, b = smoothstep(.0, .05, n - 1.01 + .52 * sqrt(stain.y) * step(.02, stain.y)); c = mix(c, vec3(.1, .006, .005) * (.45 + n * .7), b * .92); shine = mix(shine, .5, b); gloss = mix(gloss, 40., b); }
  if ((stain.w > 2.5 || stain.w > .5 && stain.w < 1.5) && m != 1. && m != 13.) { // dirt from the ground up, and what's left of somebody else down the front. Different on everybody
    vec2 q = vL.xy + vL.z * vec2(.6, .3); float n = texture2D(grain, q * .8 + stain.x).r * .65 + texture2D(grain, q * 3.1 + stain.x).g * .45, front = exp(-pow((vL.y - 1.34) * 3.2, 2.)) * smoothstep(.12, -.1, vL.z), w = .3 + .7 * front; float b = smoothstep(.0, .09, n - 1.06 + .5 * stain.y * w); c = mix(c, vec3(.085, .007, .005) * (.5 + n * .7), b * .9); shine = mix(shine, .14, b); gloss = mix(gloss, 18., b);
    c = mix(c, vec3(.055, .042, .03), stain.z * .75 * smoothstep(.75, .05, vL.y + (n - .5) * .5)); }
#endif
  if (m == 14.) { float a = texture2D(grain, vP.xz * vec2(.05, .11) + vec2(night.w * 9., night.w * 4.)).r, b = texture2D(grain, vP.xz * vec2(.21, .33) + vec2(night.w * 21., -night.w * 7.)).g; float up = pow(1. - clamp(V.y, 0., 1.), 3.); N = normalize(N + vec3(a - .5, 0., b - .5) * .5); c = mix(vec3(.012, .05, .058) * (.4 + 1.3 * a) * (1. - .8 * max(0., night.x)), fogA * 1.1 + vec3(.02, .05, .08) * (1. - max(0., night.x)), .08 + .8 * up * (.55 + .9 * b)); c += .05 * smoothstep(.5, .8, a * .55 + b * .45) * (1. - .8 * max(0., night.x)); shine = 1.4; gloss = 60.; }
  vec3 mirror = vec3(0.);
  if (m == 9.) { shine = .55; gloss = 30.; float dark = 1. - smoothstep(.03, .14, max(c.r, max(c.g, c.b))); c *= .8 + .35 * texture2D(grain, uv * .5).r; // glass is the dark kind of metal. Both show some of the sky
    vec3 q = normalize(N + dark * .07 * (texture2D(grain, uv * .3).rgb - .5)), r = reflect(-V, q); float edge = pow(1. - clamp(dot(q, V), 0., 1.), 4.), s = max(0., dot(r, sun)); mirror = mix(mix(fogA, fogB, s * s) * 1.5, vec3(.05, .07, .17) * (1. - .8 * max(0., night.x)), smoothstep(.02, .55, r.y)); mirror = mix(vec3(.03, .028, .03), mirror, smoothstep(-.12, .04, r.y)) * mix(.07 + .5 * edge, .3 + .7 * edge, dark) * (held.x > .5 ? .5 : 1.); }
  if (m == 2. && night.y > 0.) { float p = smoothstep(.55, .66, texture2D(grain, vP.xz * .043).g * .7 + texture2D(grain, vP.xz * .011).r * .4) * night.y, e = 1. - clamp(dot(N, V), 0., 1.); vec3 r = reflect(-V, vec3(0., 1., 0.)); mirror = mix(fogA * 2.2, vec3(.05, .07, .17), smoothstep(0., .5, r.y)) * e * e * e * (.25 * night.y + .9 * p); c *= 1. - .45 * p; } // puddles
  vec3 at = held.x > .5 ? eye : vP; float in_ = 0.; for (int i = 0; i < ${NEAR}; i++) { vec4 r = room[i]; in_ = mix(in_, float(i + 1), step(r.x, at.x) * step(at.x, r.z) * step(r.y, at.z) * step(at.z, r.w) * step(at.y, roof[i])); } if (m == 5.) in_ = 0.; float inside = min(1., in_); // shingles are always outside
 
  vec3 light = mix(vec3(.2, .15, .13), vec3(.3, .32, .5), N.y * .5 + .5) * mix(1., .42, inside) * mix(vec3(1.), vec3(.2, .25, .34) * (1. + .5 * inside), night.x);
  float d = dot(N, sun); d = max(0., mix(d, d * .5 + .5, soft));
  if (held.x > .5) d *= held.y; // no shadow maps on your own hands: this close, their dots are as big as the gun, and they swim over it when you turn
  else if (d > 0.) { vec4 q = stillVP * vec4(vP + N * .05, 1.); d *= sees(still, q.xyz * .5 + .5, ${(1 / 2048).toFixed(8)}, .0012); if (opt.y > 0. && d > 0.) { q = movingVP * vec4(vP + N * .03, 1.); d *= sees(moving, q.xyz * .5 + .5, ${(1 / 512).toFixed(8)}, .004); } }
  vec3 sunC = mix(vec3(2.1, 1.22, .62), vec3(.1, .15, .27), night.x); light += sunC * d; vec3 mid = V + sun; vec3 spec = sunC * d * pow(clamp(dot(N, mid / max(length(mid), .05)), 0., 1.), gloss) * (held.x > .5 ? .3 : 1.);
  for (int i = 0; i < 5; i++) { float own = lampC[i].w > .5 ? 1. - min(1., abs(lampC[i].w - in_)) : 1. - inside * .96; vec3 L = lampP[i].xyz - vP; float q = dot(L, L), f = max(0., 1. - q / (lampP[i].w * lampP[i].w)); if (f > 0.) { vec3 D = L / sqrt(q + .001); light += lampC[i].rgb * f * f * own * (.35 + .65 * max(0., dot(N, D))) * (1.5 + night.x); if (m == 2. && night.y > 0.) spec += lampC[i].rgb * f * pow(max(0., dot(N, normalize(D + V))), 90.) * night.y * (.5 + 5. * pow(1. - clamp(dot(N, V), 0., 1.), 2.)); } }
  { float a = dot(-V, look), n0 = max(0., night.x), f = mix(smoothstep(.8, .97, a), smoothstep(.86, .955, a) * 3.6 * min(1., .06 + far * .115) + .16 * smoothstep(.6, .9, a), n0) * opt.x / (1. + far * far * mix(.012, .006, n0)); light += vec3(1., .96, .85) * f * (.3 + .7 * max(0., dot(N, V))); spec += vec3(.8) * f * pow(clamp(dot(N, V), 0., 1.), gloss); }
  if (flash.w > 0.) { vec3 L = flash.xyz - vP; float q = dot(L, L), f = max(0., 1. - q / (flash.w * flash.w)); light += flashC * f * f * (.4 + .6 * max(0., dot(N, L / sqrt(q + .001)))); }
  if (m == 7. || m == 8. || m == 13.) light += vec3(.4, .3, .32) * mix(1., .25, night.x) * pow(1. - clamp(dot(N, V), 0., 1.), 3.) * (1. - inside * .7);
  vec3 o = m == 1. ? c : m == 14. ? c * (.55 + .45 * min(1., light.r)) + spec * shine : c * light + spec * shine + mirror * (1. - .85 * inside);
  float haze = 1. - exp(-max(0., far - 6.) * .013); float s = max(0., dot(-V, sun)); o = mix(o, mix(fogA, fogB, s * s), haze * (1. - inside));
  if (night.z > 0. && held.x < .5 && m != 14.) { float g = texture2D(grain, vP.xz * .021 + night.w).g * .6 + texture2D(grain, vP.xz * .057 - night.w * 2.).r * .4; o = mix(o, fogA * 2. + light * .07, night.z * (1. - inside) * exp(-max(0., vP.y) * 1.5) * (1. - exp(-far * .11)) * smoothstep(.3, .62, g)); }
  o = clamp(o * opt.w, 0., 50.); o = o * (2.51 * o + .03) / (o * (2.43 * o + .59) + .14); gl_FragColor = vec4(film(pow(clamp(o, .0001, 1.), vec3(.4545))), 1.);
}`;
const SHADE = `precision highp float; varying vec3 vP, vN, vC, vL; varying float vM; uniform sampler2D grain; void main() { if (abs(vM - 11.) < .4 && texture2D(grain, gl_FragCoord.xy / 64.).r > .575) discard; /* sun through the leaves. The holes stay put when the map moves along, because it moves in steps of 64 */ float z = gl_FragCoord.z; vec3 e = fract(z * vec3(1., 255., 65025.)); e -= e.yzz * vec3(1. / 255., 1. / 255., 0.); gl_FragColor = vec4(e, 1.); }`;
const SKYV = `attribute vec2 p; uniform vec4 lensV; uniform vec3 right, up, look; varying vec3 vD; void main() { vD = look + right * p.x * lensV.x + up * (p.y - lensV.z) * lensV.y; gl_Position = vec4(p, .99999, 1.); }`;
const SKYF = `precision highp float; ${FILM} varying vec3 vD; uniform sampler2D grain; uniform vec3 sun, top, mid, low; uniform vec2 time; uniform float dark;
void main() { vec3 d = normalize(vD); float h = max(0., d.y), s = max(0., dot(d, sun)); vec3 c = mix(mix(low, mid, smoothstep(0., .22, h)), top, smoothstep(.1, .62, h)); c = mix(c * vec3(.62, .66, .85), c, .35 + .65 * smoothstep(-.6, .8, dot(normalize(d.xz + 1e-4), normalize(sun.xz))));
  c += (vec3(1.3, .62, .2) * pow(s, 10.) * .5) * (1. - dark) + mix(vec3(3.4, 1.7, .7), vec3(.5, .55, .62) * (.5 + .9 * smoothstep(.36, .6, texture2D(grain, (d.xz - sun.xz) * 5.5 + .31).r)), dark) * smoothstep(.99925, .99948, s) * (1. - .6 * dark) + vec3(1.5, .62, .16) * (1. - dark) * (pow(s, 420.) * .75 + pow(s, 60.) * .16) + vec3(.09, .1, .13) * dark * (pow(s, 60.) + .5 * pow(s, 9.)); // the moon has a ring around it
  if (d.y > .01) { vec2 u = d.xz / (d.y + .16); float a = texture2D(grain, u * .085 + time * .0007).r, b = texture2D(grain, u * vec2(.13, .2) - time * .0004).r, k = smoothstep(.5, .8, a * .72 + b * .4) * smoothstep(.0, .16, d.y) * smoothstep(.8, .3, d.y); vec3 lit = mix(vec3(.4, .24, .28), vec3(1.5, .75, .42), pow(s, 2.)) * mix(vec3(1.), vec3(.06, .075, .1), dark); c = mix(c, lit * (.65 + .6 * b), k * .8); vec2 g = d.xz / (d.y + .4) * 60.; float t = fract(sin(dot(floor(g), vec2(12.98, 78.23))) * 43758.5); c += step(.993, t) * smoothstep(.3, .7, h) * (1. - k) * .5 * smoothstep(.35, .1, length(fract(g) - .5)); }
  if (d.y > -.05 && d.y < .62) { vec2 r = normalize(d.xz); // far away: things are still burning, and there are hills behind it all
    for (int i = 0; i < 3; i++) { float tm = time.x, n = float(i), w = n * 2.3 + .75, u = r.x * cos(w) + r.y * sin(w); if (u < .7) continue; float x = r.x * sin(w) - r.y * cos(w), y = max(0., h - .02), top2 = .34 + .1 * n; if (y > top2) continue; float puff = texture2D(grain, vec2(x * .9 + n * .3, y * .55 - tm * .0035)).r, puff2 = texture2D(grain, vec2(x * 2.6 - n * .2, y * 1.9 - tm * .009)).g; x += y * y * (.9 - .5 * n) + (puff - .5) * (.03 + y * .3); float wide = .012 + y * .2, k = smoothstep(wide, wide * .25, abs(x) + (puff2 - .5) * wide * .8) * smoothstep(top2, top2 * .3, y); c = mix(c, mix(low * .22 + .012, mid * .5, smoothstep(0., top2, y)) * (.7 + .6 * puff2), k * .8); c += vec3(1.1, .34, .06) * exp(-y * 26.) * smoothstep(.09, .0, abs(x)) * (.25 + .5 * dark) * (.8 + .2 * sin(tm * 7. + n * 2.)); }
    float hill = .018 + .15 * max(0., texture2D(grain, r * .13 + .37).r * .75 + texture2D(grain, r * .5).g * .25 - .36), far = .008 + .09 * max(0., texture2D(grain, r * .21 + .1).g - .3); c = mix(c, mix(low, mid, .55) * .62, smoothstep(.0035, -.001, h - far - .02)); c = mix(c, mix(low, mid, .72) * .42, smoothstep(.003, -.001, h - hill + texture2D(grain, r * 7.).r * .008)); }
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); gl_FragColor = vec4(film(pow(c, vec3(.4545))), 1.); }`;
const FXV = `attribute vec3 p; attribute vec2 u; attribute vec4 c; attribute float k; uniform mat4 vp; varying vec2 vU; varying vec4 vC; varying float vK; void main() { vU = u; vC = c; vK = k; gl_Position = vp * vec4(p, 1.); }`;
const FXF = `precision mediump float; varying vec2 vU; varying vec4 vC; varying float vK; uniform sampler2D grain; void main() { float r = length(vU), a; if (vK < .5) a = smoothstep(1., .2, r); else if (vK < .8) { a = smoothstep(1., .0, r); a *= a; } else if (vK < .95) a = smoothstep(1., .85, r) * smoothstep(.5, .85, r); else if (vK < 1.5) a = smoothstep(1., .75, r); else if (vK < 1.8) { float t = atan(vU.y, vU.x) + vC.a * 6.; a = pow(max(0., 1. - r), 1.4) * (.3 + 1.5 * pow(abs(cos(t * 2.5)), 8.)); gl_FragColor = vec4(vC.rgb * a, 0.); return; }
  else if (vK < 2.5) { float n = texture2D(grain, vU * .13 + (vK > 2.2 ? vC.gb : vC.rg)).r; a = smoothstep(1., .1, r + (n - .5) * (vK > 2.2 ? 1.6 : 1.2)) * smoothstep(1., .72, r);
    if (vK > 2.2) { float t = a * 1.35 * vC.r + (n - .5) * .9 * vC.r; vec3 q = mix(vec3(.035, .028, .025), vec3(.95, .2, .025), smoothstep(.1, .42, t)); q = mix(q, vec3(1.25, .72, .16), smoothstep(.4, .75, t)); q = mix(q, vec3(1.4, 1.3, 1.), smoothstep(.8, 1.15, t)); a *= vC.a; gl_FragColor = vec4(q * a, a * mix(1., .45, smoothstep(.2, .7, t))); return; } // fire: white inside, then yellow and red, and soot where it's cold
    a *= vC.a; gl_FragColor = vec4(vC.rgb * a * (.72 + .7 * smoothstep(-.9, .9, vU.y + (n - .5) * 1.4)), a); return; } else if (vK < 3.5) { float n = texture2D(grain, vU * .17 + vC.a * .7).r; a = smoothstep(.72, .6, r + (n - .5) * 1.2); }
  else if (vK > 4.5) { if (vK < 5.5) { float s = vU.x + vU.y * .8; a = vC.a + .16 * smoothstep(.28, .2, abs(s - .35)) + .1 * smoothstep(.1, .06, abs(s + .1)); } else { float t = atan(vU.y, vU.x), j = texture2D(grain, vec2(t * .7, vC.a)).r + .35 * texture2D(grain, vec2(t * 2.3, vC.a + .4)).g, e = max(abs(vU.x), abs(vU.y)), k = .55 + .5 * j; if (e < k) discard; a = .24 + .5 * smoothstep(k + .035, k, e); } gl_FragColor = vec4(vC.rgb * a, a); return; }
  else { r += (texture2D(grain, vU * .19 + vC.a * 7.).r - .5) * .7; float core = smoothstep(.5, .34, r); a = max(core, smoothstep(.92, .62, r) * .85); gl_FragColor = vec4(mix(vC.rgb, vec3(.02, .012, .01), core) * a, a); return; }
  a *= vK > 2.5 ? .85 : 1.; a *= vC.a; gl_FragColor = vec4(vC.rgb * a, vK < .5 ? 0. : a); }`;

export class Gfx {
  constructor(gl) {
    this.gl = gl; this.draws = 0; this.detail = 1; this.shadows = true; this.grass = 1; this.bright = 0.78;
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL);
    this.solid = this.program(VERT, FRAG); this.skin = this.program('#define SKIN\n' + VERT, '#define SKIN\n' + FRAG); this.blades = this.program('#define WIND\n' + VERT, FRAG);
    this.solidS = this.program(VERT, SHADE); this.skinS = this.program('#define SKIN\n' + VERT, SHADE); this.sky = this.program(SKYV, SKYF); this.fx = this.program(FXV, FXF);
    this.grain = this.makeGrain(); this.still = this.target(2048); this.moving = this.target(512);
    this.tri = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.tri); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.fxV = gl.createBuffer(); this.fxMax = 760; this.fxD = new Float32Array(this.fxMax * 4 * 10); gl.bindBuffer(gl.ARRAY_BUFFER, this.fxV); gl.bufferData(gl.ARRAY_BUFFER, this.fxD.byteLength, gl.DYNAMIC_DRAW);
    const ix = new Uint16Array(this.fxMax * 6); for (let k = 0; k < this.fxMax; k++) ix.set([0, 1, 2, 0, 2, 3].map(q => q + k * 4), k * 6); this.fxI = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.fxI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    this.vp = new Float32Array(16); this.stillVP = sunView(0, 0, 34, 70); this.movingVP = new Float32Array(16); 
    this.lampP = new Float32Array(20); this.lampC = new Float32Array(20); this.room = new Float32Array(NEAR * 4); this.roof = new Float32Array(NEAR); this.flash = [0, 0, 0, 0]; this.flashC = [0, 0, 0];
  }
  program(v, f) {
    const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, 'precision highp float;\n' + v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('shader: ' + gl.getShaderInfoLog(q)); gl.attachShader(p, q); }
    ['p', 'n', 'c', 'm', 'u', 'k'].forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('link: ' + gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k.replace('[0]', '')] = gl.getUniformLocation(p, k); } return { p, u };
  }
  mesh(g) { // to the graphics chip
    const gl = this.gl, m = { n: g.i.length, v: gl.createBuffer(), i: gl.createBuffer() }; if (g.n > 65535) throw new Error('too many corners: ' + g.n);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.bufferData(gl.ARRAY_BUFFER, g.v instanceof Float32Array ? g.v : new Float32Array(g.v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(g.i), gl.STATIC_DRAW); return m;
  }
  makeGrain() { // one small picture of noise in four flavors, repeated everywhere: clouds, speckle, wood
    const gl = this.gl, S = 256, d = new Uint8Array(S * S * 4), layer = (seed, fx, fy) => { const R = seeded(seed), g = Float32Array.from({ length: fx * fy }, R); return (x, y) => { const u = x / S * fx, v = y / S * fy, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), q = (p, r) => g[(r % fy) * fx + p % fx]; return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t; }; };
    const a = [4, 8, 16, 32, 64].map((f, i) => layer(11 + i, f, f)), b = [16, 32, 64, 128].map((f, i) => layer(31 + i, f, f)), c = [[4, 64], [8, 128], [16, 128]].map((f, i) => layer(51 + i, ...f)), sum = (l, x, y, k) => { let s = 0, w = 1, t = 0; for (const f of l) { s += f(x, y) * w; t += w; w *= k; } return s / t; };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = (y * S + x) * 4, st = v => clamp((v - 0.5) * 1.7 + 0.5, 0, 1) * 255; d[o] = st(sum(a, x, y, 0.55)); d[o + 1] = st(sum(b, x, y, 0.8)); d[o + 2] = st(sum(c, x, y, 0.7)); d[o + 3] = 255; }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return t;
  }
  target(S) { const gl = this.gl, t = gl.createTexture(), f = gl.createFramebuffer(), r = gl.createRenderbuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, S, S); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { t, f, S }; }

  level(l) { // every part goes to the graphics chip, and says from how far away it's still drawn
    const gl = this.gl; for (const p of this.parts || []) { gl.deleteBuffer(p.m.v); gl.deleteBuffer(p.m.i); } this.parts = l.parts.map(p => ({ ...p, m: this.mesh(p.g) })); this.sunAt = null; this.bound = null;
  }
  // The parts in front of you, nearest first, so what's hidden behind a house costs less
  seen(cam, aspect) {
    const L = lens(aspect), s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), wide = L.tanX * (1 + Math.abs(cam.pitch)) + Math.abs(Math.sin(cam.pitch)) * 1.2, out = []; for (const p of this.parts) { const [x0, z0, x1, z1] = p.box, d = Math.hypot(Math.max(x0 - cam.x, 0, cam.x - x1), Math.max(z0 - cam.z, 0, cam.z - z1)); if (d > p.reach) continue; let l = 0, r = 0, b = 0; for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { const X = x - cam.x, Z = z - cam.z, a = X * s - Z * c, q = X * c + Z * s; if (a < -1) b++; if (q < -a * wide - 1) l++; if (q > a * wide + 1) r++; } if (d > 0 && (b > 3 || l > 3 || r > 3)) continue; p.d = d; out.push(p); } return out.sort((a, b) => a.d - b.d);
  }
  // The shadows of things that never move are drawn once for the part of the map you're in, and again when you've gone far enough
  settle(x, z) {
    if (this.sunAt && Math.abs(x - this.sunAt[0]) < 9 && Math.abs(z - this.sunAt[1]) < 9) return; const q = 68 / 2048 * 64; this.sunAt = [Math.round(x / q) * q, Math.round(z / q) * q]; sunView(...this.sunAt, 34, 70, this.stillVP); const gl = this.gl; this.bound = null; this.into(this.still); this.use(this.solidS, this.stillVP); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.grain); gl.disable(gl.CULL_FACE); for (const p of this.parts) if (!p.grass && !p.bare && p.box[0] < x + 46 && p.box[2] > x - 46 && p.box[1] < z + 46 && p.box[3] > z - 46) this.put(p.m); gl.enable(gl.CULL_FACE); gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.draws = 0;
  }
  // The five lamps that matter most. The last in line fades out before another takes its place, so nothing snaps on or off when you turn or walk
  lamps(x, z, cam) {
    const far = r => Math.hypot(Math.max(r.x0 - cam.x, 0, cam.x - r.x1), Math.max(r.z0 - cam.z, 0, cam.z - r.z1)), near = ROOMS.length > NEAR ? [...ROOMS].sort((a, b) => far(a) - far(b)).slice(0, NEAR) : ROOMS; this.room.fill(9e3); near.forEach((r, i) => { this.room.set([r.x0, r.z0, r.x1, r.z1], i * 4); this.roof[i] = (r.top || r.h) + 0.02; });
    const l = (this.extra?.length ? LAMPS.concat(this.extra) : LAMPS).map(l => [Math.hypot(l[0] - x, l[2] - z) - l[3], l]).sort((a, b) => a[0] - b[0]), next = l[5][0];
    for (let i = 0; i < 5; i++) { const [d, q] = l[i], home = q[7] ??= 1 + ROOMS.findIndex(r => q[0] > r.x0 && q[0] < r.x1 && q[2] > r.z0 && q[2] < r.z1 && q[1] < (r.top || r.h) + 0.1), at = home && 1 + near.indexOf(ROOMS[home - 1]), k = home && !at ? 0 : smooth((next - d) / 3); this.lampP.set(q.slice(0, 4), i * 4); this.lampC.set([q[4] * k, q[5] * k, q[6] * k, at], i * 4); }
  }
  into(t) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.viewport(0, 0, t.S, t.S); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
  use(q, vp) { this.gl.useProgram(q.p); this.now = q; this.gl.uniformMatrix4fv(q.u.vp, false, vp); return q.u; }
  put(m, part = 1) { const gl = this.gl; if (this.bound !== m) { this.bound = m; gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); const W = WIDE * 4; for (const [i, n, o] of [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 4, 36]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, W, o); } } gl.drawElements(gl.TRIANGLES, part === 1 ? m.n : Math.floor(m.n * part / 3) * 3, gl.UNSIGNED_SHORT, 0); this.draws++; }
  body(m, pal, o) { // o: what they're wearing, from outfits.js. Everybody else has their colors in the shape itself
    const gl = this.gl, u = this.now.u; gl.uniform4fv(u.bone, pal); if (this.now === this.skin && o !== this.worn) { this.worn = o; const w = o || BARE; if (o) { gl.uniform3fv(u.dye, w.dye); gl.uniform3fv(u.ink, w.ink); } gl.uniform4fv(u.print, w.print); gl.uniform4fv(u.stain, w.stain); } this.put(m); }

  // One picture. o: { cam, w, h, time, bodies: [[mesh, palette, x, z, worn, slight: too small to cast a shadow of its own]], hand: [[mesh, palette]], fx: Fx, torch }
  frame(o) {
    const gl = this.gl, { cam, w, h } = o, aspect = w / h; this.draws = 0; this.bound = null;
    const cp = Math.cos(cam.pitch), look = [Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), -Math.cos(cam.yaw) * cp]; camera(this.vp, cam, aspect); this.settle(cam.x + look[0] * 8, cam.z + look[2] * 8); this.lamps(cam.x + look[0] * 5, cam.z + look[2] * 5, cam);
    if (this.shadows) { const R = 13, q = R * 2 / 512, X = Math.round((cam.x + look[0] * 8) / q / 4) * q * 4, Z = Math.round((cam.z + look[2] * 8) / q / 4) * q * 4; sunView(X, Z, R, 40, this.movingVP); this.into(this.moving); this.use(this.skinS, this.movingVP); for (const [m, pal, x, z, , slight] of o.bodies) if (!slight && Math.abs(x - X) < R + 2 && Math.abs(z - Z) < R + 2) this.body(m, pal); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
    gl.viewport(0, 0, w, h); gl.clearColor(0.1, 0.08, 0.12, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.grain); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.still.t); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.moving.t); gl.activeTexture(gl.TEXTURE0);
    const lit = (q, hand = false) => { const u = this.use(q, this.vp); gl.uniform2f(u.frame, 1 / w, 1 / h); gl.uniform1i(u.grain, 0); gl.uniform1i(u.still, 1); gl.uniform1i(u.moving, 2); gl.uniformMatrix4fv(u.stillVP, false, this.stillVP); gl.uniformMatrix4fv(u.movingVP, false, this.movingVP); gl.uniform3f(u.eye, cam.x, cam.y, cam.z); gl.uniform3fv(u.look, look); gl.uniform3fv(u.sun, SUN); const n = this.dark || 0; gl.uniform4f(u.night, n, this.wet || 0, this.mist || 0, (o.time || 0) * 0.0035 % 1); gl.uniform3f(u.fogA, 0.2 - 0.178 * n, 0.16 - 0.132 * n, 0.2 - 0.155 * n); gl.uniform3f(u.fogB, 0.8 - 0.77 * n, 0.4 - 0.365 * n, 0.2 - 0.145 * n); gl.uniform4fv(u.lampP, this.lampP); gl.uniform4fv(u.lampC, this.lampC); gl.uniform4fv(u.room, this.room); gl.uniform1fv(u.roof, this.roof); gl.uniform4fv(u.flash, this.flash); gl.uniform3fv(u.flashC, this.flashC); gl.uniform2f(u.held, hand ? 1 : 0, o.sunny ?? 1); gl.uniform4f(u.opt, o.torch ?? 1, this.shadows ? 1 : 0, this.detail, this.bright); return u; };
    // Your own hands come first, in a thin slice of depth nothing else uses. So nothing can cover them, and they're there even in a picture that isn't finished
    if (o.hand?.length) { gl.depthRange(0, 0.1); lit(this.skin, true); this.worn = null; MINE.stain[0] = (this.smearAt || 0) * 0.37; MINE.stain[1] = o.smear || 0; for (const [m, pal] of o.hand) this.body(m, pal, MINE); } gl.depthRange(0.1, 1);
    lit(this.skin); this.worn = null; for (const [m, pal, x, z, worn] of o.bodies) if ((x - cam.x) * look[0] + (z - cam.z) * look[2] > -2.2) this.body(m, pal, worn);
    const seen = this.seen(cam, aspect); lit(this.solid); for (const p of seen) if (!p.grass) this.put(p.m);
    if (this.grass > 0) { gl.disable(gl.CULL_FACE); const u = lit(this.blades); gl.uniform2f(u.wind, o.time * 1.6, 0); gl.uniform3f(u.near, cam.x, 0, cam.z); for (const p of seen) if (p.grass) this.put(p.m, this.grass); if ((this.lawn ||= new Lawn(gl)).follow(LEVEL.lawn?.(), cam, look)) { gl.uniform3f(u.near, cam.x, REACH, cam.z); this.bound = null; this.put(this.lawn.m, this.grass); } gl.enable(gl.CULL_FACE); }
    { const q = this.sky, u = q.u, L = lens(aspect), cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), sp = Math.sin(cam.pitch); gl.useProgram(q.p); gl.uniform2f(u.frame, 1 / w, 1 / h); this.bound = null; gl.bindBuffer(gl.ARRAY_BUFFER, this.tri); gl.enableVertexAttribArray(0); for (const i of [1, 2, 3, 4, 5]) gl.disableVertexAttribArray(i); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.uniform4f(u.lensV, L.tanX, L.tanY, cam.shift || 0, 0); gl.uniform3f(u.right, cy, 0, sy); gl.uniform3f(u.up, -sy * sp, cp, cy * sp); gl.uniform3fv(u.look, look); gl.uniform3fv(u.sun, SUN); { const n = this.dark || 0, N = [[0.006, 0.009, 0.02], [0.014, 0.018, 0.034], [0.03, 0.032, 0.05]], b = (a, c) => a.map((v, i) => v + (c[i] - v) * n); gl.uniform3fv(u.top, b(SKY.top, N[0])); gl.uniform3fv(u.mid, b(SKY.mid, N[1])); gl.uniform3fv(u.low, b(SKY.low, N[2])); gl.uniform1f(u.dark, n); } gl.uniform1i(u.grain, 0); gl.uniform2f(u.time, o.time, o.time); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 3); this.draws++; }
    if (o.fx) this.sparks(o.fx.fill(this.fxD, this.fxMax, cam, look)); gl.depthMask(true);
    if (o.hand?.length) { if (o.fx?.near) { gl.depthRange(0, 0.1); gl.depthMask(false); this.sparks(o.fx.near(this.fxD, cam, look)); gl.depthMask(true); } } gl.depthRange(0, 1);
  }
  sparks(n) { if (!n) return; const gl = this.gl, u = this.use(this.fx, this.vp); gl.uniform1i(u.grain, 0); this.bound = null; gl.bindBuffer(gl.ARRAY_BUFFER, this.fxV); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.fxD.subarray(0, n * 40)); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.fxI); for (const i of [1, 3]) gl.disableVertexAttribArray(i); for (const [i, s, o] of [[0, 3, 0], [4, 2, 12], [2, 4, 20], [5, 1, 36]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 40, o); } gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE); gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, 0); this.draws++; gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); for (const i of [4, 5]) gl.disableVertexAttribArray(i); }
}
// The world as the sun sees it: a flat square of R meters around x, z
export function sunView(x, z, R, deep, out = new Float32Array(16)) {
  const [a, b, c] = SUN, l = Math.hypot(a, c), r = [c / l, 0, -a / l], u = [-a * b / l, l, -c * b / l], D = -(a * x + c * z); const rows = [[r[0] / R, r[1] / R, r[2] / R, -(r[0] * x + r[2] * z) / R], [u[0] / R, u[1] / R, u[2] / R, -(u[0] * x + u[2] * z) / R], [-a / deep, -b / deep, -c / deep, -D / deep], [0, 0, 0, 1]];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) out[i * 4 + j] = rows[j][i]; return out;
}

// Keeps the game smooth. When pictures take too long the screen is drawn with fewer dots, and after that the extras go.
export class Pace {
  constructor(gfx, o = {}) { this.g = gfx; this.scale = o.scale || 1; this.level = 0; this.sum = 0; this.n = 0; this.slow = 0; this.good = 0; this.fps = 60; this.top = this.best = this.scale; }
  frame(ms) { // time since the last picture
    if (ms > 250) return false; this.sum += ms; this.n++; if (this.sum < 1000) return false; const avg = this.sum / this.n; this.fps = Math.round(1000 / avg); this.sum = this.n = 0;
    if (this.capped && avg < 20) this.capped = false; if (avg > (this.capped ? 36 : 19.5)) { this.good = 0; if (++this.slow < 2) return false; this.slow = 0; this.top = Math.min(this.top, this.scale * 0.97); /* what was too much once isn't tried again, so the size can't swing */ return this.lower(avg); } this.slow = 0; if (avg < 17.6 && ++this.good > 20 && this.scale < this.top * 0.98) { this.good = 0; this.scale = Math.min(this.top, this.scale * 1.08); return true; } return false;
  }
  lower(avg) {
    const g = this.g; if (this.scale > 0.72) { this.scale = Math.max(0.7, this.scale * clamp(Math.sqrt(16.7 / avg), 0.78, 0.94)); return true; }
    if (this.level > 3 && this.scale <= 0.5) { if (avg < 36 && avg > 31 && (this.again = (this.again || 0) + 1) < 3) { this.capped = true; this.scale = this.top = this.best; this.level = 0; g.grass = g.detail = 1; g.shadows = true; return true; } return false; } /* the lowest there is, and still exactly half speed: the phone is saving its battery. Then it might as well look good */
    this.level++; if (this.level === 1) g.grass = 0.45; else if (this.level === 2) { g.shadows = false; } else if (this.level === 3) { g.grass = 0.15; g.detail = 0; } else if (this.scale > 0.5) this.scale = 0.5; return true;
  }
}
