import { MAX_STAINS } from "./signal";

export const VERTEX_SHADER = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

export const FRAGMENT_SHADER = `
precision highp float;

uniform vec2 size;
uniform float ratio;
uniform float time;
uniform vec3 tint;
uniform float worn;
uniform float snow;
uniform float degauss;
uniform vec3 magnet;
uniform vec3 stains[${MAX_STAINS}];

const float TAU = 6.2831853;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec3 rainbow(float t) {
  return 0.5 + 0.5 * cos(TAU * (t + vec3(0.0, 0.33, 0.67)));
}

vec4 blotch(vec2 px, vec2 at, float strength, float radius) {
  vec2 offset = px - at;
  float d = length(offset) / radius;
  float amount = strength * exp(-d * d * 1.6);
  return vec4(rainbow(d * 0.9 + atan(offset.y, offset.x) / TAU) * amount, amount);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, size.y * ratio - gl_FragCoord.y) / ratio;
  vec2 centered = px / size * 2.0 - 1.0;
  vec2 curved = centered * (1.0 + 0.045 * centered.yx * centered.yx);
  float y = (curved.y * 0.5 + 0.5) * size.y;

  vec4 colour = blotch(px, magnet.xy, magnet.z * 0.62, 150.0);
  y += magnet.z * 26.0 * exp(-pow(length(px - magnet.xy) / 120.0, 2.0));
  for (int i = 0; i < ${MAX_STAINS}; i++) {
    colour += blotch(px, stains[i].xy, stains[i].z * 0.34, 120.0);
  }
  float swirl = length(centered) * 1.4 - time * 2.5;
  colour += vec4(rainbow(swirl), 1.0) * degauss * 0.4;
  colour = min(colour, vec4(0.75));

  float line = 0.5 + 0.5 * cos(y * TAU / 3.0);
  float dark = line * mix(0.13, 0.3, worn);
  float edge = dot(centered * centered, centered * centered);
  dark += smoothstep(0.45, 1.9, edge) * 0.62;

  float frame = floor(time * 24.0);
  float grain = hash(floor(px * 1.0) + frame * 17.0);
  float light = worn * (grain - 0.5) * 0.09;

  float period = size.y / 100.0 + 2.0;
  float sweep = fract(time / period) * (size.y + 160.0) - 80.0;
  float band = (y - sweep) / 22.0;
  light += worn * 0.17 * exp(-band * band);

  float hum = 0.5 + 0.5 * sin(y / size.y * TAU - time * 0.7);
  light += worn * hum * 0.022;

  vec2 glare = (centered - vec2(-0.62, -0.78)) * vec2(0.9, 1.7);
  vec3 lit = tint * max(light, 0.0) + vec3(0.035) * exp(-dot(glare, glare) * 2.2);
  dark += max(-light, 0.0);

  vec4 result = vec4(lit, clamp(dark, 0.0, 0.92));
  result = vec4(result.rgb * (1.0 - colour.a) + colour.rgb, result.a * (1.0 - colour.a) + colour.a);

  float row = floor(y / 3.0);
  float speck = hash(vec2(floor(px.x / 2.0) + frame * 31.0, row + frame * 7.0));
  float tear = step(0.93, hash(vec2(floor(y / 14.0), frame)));
  float flake = pow(speck, 2.2) * (0.75 + 0.5 * tear) * (0.75 + 0.25 * line);
  result = mix(result, vec4(mix(tint, vec3(1.0), 0.25) * flake, 1.0), snow);

  result.rgb = clamp(result.rgb, 0.0, 1.0);
  result.a = max(result.a, max(result.r, max(result.g, result.b)));
  gl_FragColor = result;
}
`;
