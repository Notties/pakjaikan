/**
 * The fog is a small fluid simulation. Each step moves the air (FLOW), removes
 * the pressure it built up (DIVERGENCE, PRESSURE, RELAX), carries fog and ink
 * along with it (CARRY), and paints the result (SHOW).
 *
 * In the carried texture, red is fog and green is ink.
 */

export const VERTEX = `#version 300 es
in vec2 corner;
out vec2 uv;
void main() {
  uv = corner * .5 + .5;
  gl_Position = vec4(corner, 0., 1.);
}`;

export const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
out vec4 o;
uniform sampler2D noise;
float grain(vec2 p) {
  p = p * 256. - .5;
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return texture(noise, (i + f + .5) / 256.).r;
}
float cloud(vec2 p) {
  return grain(p) * .5 + grain(p * 2.03 + .31) * .25 + grain(p * 4.01 + .67) * .125
    + grain(p * 8.05 + .13) * .0625 + .03;
}
`;

/** Speeds are in screen heights per second. */
export const FLOW = `
uniform sampler2D air, carried;
uniform vec2 cell;
uniform float dt, t, aspect, wild, pace;
uniform vec4 at[4], push[4];
vec2 speed(vec2 p) { return texture(air, p).xy; }
float curl(vec2 p) {
  return speed(p + vec2(cell.x, 0)).y - speed(p - vec2(cell.x, 0)).y
    - speed(p + vec2(0, cell.y)).x + speed(p - vec2(0, cell.y)).x;
}
void main() {
  vec2 v = speed(uv - dt * speed(uv) * vec2(1. / aspect, 1.));
  vec2 x = vec2(cell.x, 0), y = vec2(0, cell.y);
  vec2 g = vec2(abs(curl(uv + y)) - abs(curl(uv - y)), abs(curl(uv - x)) - abs(curl(uv + x)));
  g /= length(g) + 1e-4;
  v += g * curl(uv) * dt * (1.2 + wild * 1.6);

  vec2 p = uv * vec2(aspect, 1.), d = vec2(.0012, 0);
  vec2 k = p * .010 + vec2(t * .0009, -t * .0013), k2 = p * .075 + vec2(t * .002, -t * .006);
  vec2 swirl = vec2(cloud(k + d.yx) - cloud(k - d.yx), cloud(k - d.xy) - cloud(k + d.xy)) / d.x;
  v += swirl * dt * mix(.0009 * pace, .0016, wild);
  vec2 small = vec2(cloud(k2 + d.yx) - cloud(k2 - d.yx), cloud(k2 - d.xy) - cloud(k2 + d.xy)) / d.x;
  v += small * dt * .0062 * wild;

  float ink = texture(carried, uv).g;
  v += vec2(.12 * sin(t * .7 + uv.y * 7.), .34) * min(ink, .8) * dt * wild;
  for (int i = 0; i < 4; i++) {
    vec2 e = p - at[i].xy;
    float f = exp(-dot(e, e) / max(at[i].z, 1e-5));
    v += push[i].xy * f + normalize(e + 1e-5) * f * push[i].z;
  }
  v *= 1. - dt * mix(1.15 - .32 * pace, 1.5, wild);
  vec2 b = smoothstep(vec2(0), cell * 3., uv) * smoothstep(vec2(0), cell * 3., 1. - uv);
  o = vec4(v * b.x * b.y, 0, 1);
}`;

export const DIVERGENCE = `
uniform sampler2D air;
uniform vec2 cell;
void main() {
  o = vec4(.5 * (texture(air, uv + vec2(cell.x, 0)).x - texture(air, uv - vec2(cell.x, 0)).x
    + texture(air, uv + vec2(0, cell.y)).y - texture(air, uv - vec2(0, cell.y)).y), 0, 0, 1);
}`;

export const PRESSURE = `
uniform sampler2D pressure, divergence;
uniform vec2 cell;
void main() {
  o = vec4((texture(pressure, uv + vec2(cell.x, 0)).x + texture(pressure, uv - vec2(cell.x, 0)).x
    + texture(pressure, uv + vec2(0, cell.y)).x + texture(pressure, uv - vec2(0, cell.y)).x
    - texture(divergence, uv).x) * .25, 0, 0, 1);
}`;

export const RELAX = `
uniform sampler2D pressure, air;
uniform vec2 cell;
void main() {
  o = vec4(texture(air, uv).xy - .5 * vec2(
    texture(pressure, uv + vec2(cell.x, 0)).x - texture(pressure, uv - vec2(cell.x, 0)).x,
    texture(pressure, uv + vec2(0, cell.y)).x - texture(pressure, uv - vec2(0, cell.y)).x), 0, 1);
}`;

export const CARRY = `
uniform sampler2D air, carried, words;
uniform vec2 cell;
uniform float dt, t, aspect, pour, fade, fill, spread;
uniform vec4 at[4];
void main() {
  vec2 q = uv - dt * texture(air, uv).xy * vec2(1. / aspect, 1.);
  vec2 d = texture(carried, q).rg;
  vec2 around = (texture(carried, q + vec2(cell.x, 0) * 1.5).rg + texture(carried, q - vec2(cell.x, 0) * 1.5).rg
    + texture(carried, q + vec2(0, cell.y) * 1.5).rg + texture(carried, q - vec2(0, cell.y) * 1.5).rg) * .25;
  d = mix(d, around, vec2(.10, spread));

  vec2 p = uv * vec2(aspect, 1.);
  float wide = cloud(p * .012 + vec2(-t * .0010, t * .0007)), close = cloud(p * .03 + vec2(t * .0008, 3.));
  float want = smoothstep(.38, .62, wide * .7 + close * .3 + (.5 - uv.y) * .16);
  d.r += (want - d.r) * min(1., dt * fill);
  // Fog opens where a finger has been, and closes again slowly.
  for (int i = 0; i < 4; i++) {
    vec2 e = p - at[i].xy;
    d.r *= 1. - at[i].w * exp(-dot(e, e) / max(at[i].z, 1e-5));
  }
  d.g = max(d.g * (1. - dt * fade), texture(words, vec2(uv.x, 1. - uv.y)).a * pour);
  d.r = min(1., d.r + d.g * dt * .5);
  o = vec4(d, 0, 1);
}`;

export const SHOW = `
uniform sampler2D carried, words;
uniform float crisp, veil, t, aspect, breath, warm, shut;
uniform vec4 shade, sky;
// Fog has no edges, so read it through a wide, round blur.
float soften(vec2 p, float size) {
  float sum = texture(carried, p).r;
  for (int i = 1; i < 15; i++) {
    float a = float(i) * 2.39996, l = sqrt(float(i) / 14.) * size;
    sum += texture(carried, p + vec2(cos(a) * l / aspect, sin(a) * l)).r;
  }
  return sum / 15.;
}
void main() {
  float ink = 1. - exp(-texture(carried, uv).g * 2.1);
  vec2 b = (uv - vec2(.5, .45)) * (1. - .055 * breath) + vec2(.5, .45);
  float near = soften(b, .022), far = soften(b + vec2(.04, .055), .075) * (.80 + .42 * breath);
  vec3 c = mix(sky.rgb, shade.rgb, smoothstep(.02, .95, far) * .72);
  c = mix(c, sky.rgb - .008, smoothstep(.45, 1., near) * .5);
  c -= clamp(far - near, -.3, .5) * vec3(.15, .115, .095);
  c = mix(c, sky.rgb, veil);

  // Morning light, after a letter has gone.
  vec2 w = (uv - vec2(.5, .80)) * vec2(aspect, 1.);
  float sun = exp(-dot(w, w) * 3.2);
  c = mix(c, c * mix(vec3(1.006, .978, .955), vec3(1.012, .945, .875), sun), warm);
  c += sun * warm * vec3(.02, .015, .005);
  c = mix(c, vec3(1., .972, .938), warm * .42);

  c = mix(c, sky.rgb, smoothstep(0., .55, shut * 1.35 - .5 * cloud(uv * .02 * vec2(aspect, 1.) + .2)));
  c = mix(c, mix(vec3(.62, .68, .72), vec3(.20, .225, .25), ink), ink);
  c = mix(c, vec3(.137, .157, .176), texture(words, vec2(uv.x, 1. - uv.y)).a * crisp);
  // Grain hides the bands a smooth gradient would show.
  c += (grain(uv * 3.7 + t) - .5) * .010;
  o = vec4(c, 1);
}`;
