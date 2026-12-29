import type { MaskFinish } from "../../../lib/maskFinish";
import type { MaskPose } from "../revealMotion";
import { STRIDE, type ReliefMesh } from "./mesh";
import { DARK_SHAPE, EYE, HALF_VIEW, turnMatrix } from "./view";

// Draws a mask as blocks of its seven shades. Light never blends: it moves a pixel up or
// down the shades of its color, so a lit mask is still pixel art.

const VERTEX = `
attribute vec3 position, face, slope;
attribute vec2 pixel, paint;
uniform mat3 turn;
uniform float zoom, sweep, flash, time, finish, gone;
uniform vec3 light;
varying float vTone, vOrder, vShade;

float noise(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  // Fizzling away: from the top, block by block, each lets go, brightens, and shrinks to
  // nothing as it drifts up. Half of the time is one block's own.
  float starts = pixel.y / 31. * .6 + noise(pixel + 3.) * .4;
  float left = clamp((gone * 1.5 - starts) / .5, 0., 1.);
  vec3 middle = vec3(pixel.x - 15.5, 15.5 - pixel.y, 0.);
  vec3 block = mix(position, middle, left * left);
  block.x += sin(left * 5. + noise(pixel) * 6.3) * left * 1.2;
  block.y += left * left * (2.5 + noise(pixel + 5.) * 4.);

  vec3 at = turn * block;
  float near = ${EYE}. / (${EYE}. - at.z);
  gl_Position = vec4(at.xy * near * zoom / ${HALF_VIEW}, -at.z / 60. * near, 1.);

  float tone = paint.x, side = paint.y;
  float hold = tone < 1.5 ? .3 : 1.; // lines stay lines

  // Turning the surface toward the light or away. Face on, the drawing is untouched.
  float turned = dot(turn * slope, light) - dot(slope, light);
  float lit = tone + clamp(turned * (finish < .5 ? 2.6 : 3.), -2., 1.) * hold;

  // A streak that travels as the mask turns: a soft glint on metal, a clear band on plastic.
  float along = ((pixel.x - 15.5) * .86 - (pixel.y - 15.5) * .5 + position.z * .35) / 16.;
  float streak = mod(along - sweep + 1.7, 3.4) - 1.7;
  streak = abs(streak + (noise(pixel) - .5) * .03);
  float core = 0.;
  if (finish < .5) lit += (1. - smoothstep(.10, .42, streak)) * .8 * hold;
  else {
    lit += (streak < .26 ? .9 : 0.) * hold;
    core = streak < .075 ? 1. : 0.;
  }

  // Molten gold flows by itself.
  if (finish > 1.5) {
    float flow = sin(pixel.y * .42 + pixel.x * .16 - time * 1.1)
               + sin(pixel.x * .36 - pixel.y * .2 + time * .7);
    lit += clamp(flow * .62, -.9, 1.) * hold;
    if (flow > 1.75) core = 1.;
  }

  // One band crosses as the mask settles.
  float settling = abs(along - (flash * 3.6 - 1.8));
  if (settling < .3) lit += .9 * hold;
  if (settling < .09) core = 1.;

  // Light lifts paint to the light shade at most. Only a streak's core, and highlights that
  // are drawn, reach the shine.
  lit = min(lit, max(tone, 5.)) + core * hold;

  // 0 is a front and .3 a step in a curve, which both take their pixel's shade. The rest are edges.
  if (side > .5) {
    float facing = max(0., dot(turn * face, light));
    if (side < .9) lit -= .75 - facing * .5;
    else lit = min(tone, 4.) - 2.1 + facing * 2.2;
  }

  vTone = clamp(lit + left * 4., 0., 6.);
  vShade = side > .5 ? 0. : slope.z;
  vOrder = (31. - pixel.y) / 31. * .86 + noise(pixel + 7.) * .14; // chin first, a little ragged
}`;

const FRAGMENT = `
precision mediump float;
varying float vTone, vOrder, vShade;
uniform vec3 shades[7];
uniform vec3 dark;
uniform float flood;

void main() {
  float tone = floor(vTone + .5);
  vec3 color = shades[0];
  for (int i = 1; i < 7; i++) if (tone >= float(i) - .1) color = shades[i];
  float filled = flood * 1.15 - .001 - vOrder;
  if (filled < 0.) color = dark * (.84 + .2 * vShade);
  else if (filled < .07 && flood < 1.) color = mix(shades[6], vec3(1.), .6);
  gl_FragColor = vec4(color, 1.);
}`;

const ATTRIBUTES: Array<[name: string, size: number]> = [
  ["position", 3],
  ["face", 3],
  ["slope", 3],
  ["pixel", 2],
  ["paint", 2],
];

const UNIFORMS = [
  "turn", "zoom", "sweep", "flash", "time", "finish", "light", "shades", "dark", "flood", "gone",
] as const;

const FINISH_NUMBER: Record<MaskFinish, number> = { brushed: 0, glossy: 1, molten: 2 };

/** From the upper right, as on the drawings. */
const LIGHT = [0.5, 0.62, 0.6].map((v) => v / Math.hypot(0.5, 0.62, 0.6));

/** Sharper than this can't be seen, and costs phones a lot. */
const MOST_PIXELS_PER_PX = 3;

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

export interface ReliefRenderer {
  setMask(mesh: ReliefMesh, shades: readonly string[], finish: MaskFinish): void;
  /** `seconds` moves what flows by itself. `gone` is how far the mask has fizzled away, 0 to 1. */
  draw(pose: MaskPose, seconds: number, gone?: number): void;
  /** The canvas's width on the page. Clears it, so draw again after. */
  resize(width: number): void;
  dispose(): void;
}

/** Null if the browser can't draw it. `onLost` is called if it stops being able to. */
export function createReliefRenderer(
  canvas: HTMLCanvasElement,
  onLost: () => void,
): ReliefRenderer | null {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
  if (!gl) return null;

  const program = link(gl);
  if (!program) return null;
  gl.useProgram(program);

  const at = {} as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
  UNIFORMS.forEach((name) => {
    at[name] = gl.getUniformLocation(program, name);
  });
  gl.uniform3fv(at.light, LIGHT);
  gl.uniform3fv(at.dark, channels(DARK_SHAPE));
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);

  const buffers = new Map<ReliefMesh, WebGLBuffer | null>();
  let count = 0;

  const lost = () => onLost();
  canvas.addEventListener("webglcontextlost", lost);

  return {
    setMask(mesh, shades, finish) {
      const known = buffers.has(mesh);
      const buffer = known ? buffers.get(mesh)! : gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      if (!known) {
        buffers.set(mesh, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
      }
      let offset = 0;
      ATTRIBUTES.forEach(([name, size]) => {
        const location = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, size, gl.FLOAT, false, STRIDE * 4, offset * 4);
        offset += size;
      });
      count = mesh.count;
      gl.uniform3fv(at.shades, shades.reduce<number[]>((all, hex) => all.concat(channels(hex)), []));
      gl.uniform1f(at.finish, FINISH_NUMBER[finish]);
    },

    draw(pose, seconds, gone = 0) {
      gl.uniformMatrix3fv(at.turn, false, turnMatrix(pose));
      gl.uniform1f(at.zoom, pose.zoom);
      gl.uniform1f(at.sweep, (pose.yaw - pose.pitch * 0.7) * 5 + 1.35);
      gl.uniform1f(at.flash, pose.flash);
      gl.uniform1f(at.flood, pose.flood);
      gl.uniform1f(at.time, seconds);
      gl.uniform1f(at.gone, gone);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    },

    resize(width) {
      const size = Math.round(width * Math.min(MOST_PIXELS_PER_PX, window.devicePixelRatio || 1));
      if (size === 0 || canvas.width === size) return;
      canvas.width = size;
      canvas.height = size;
      gl.viewport(0, 0, size, size);
    },

    dispose() {
      canvas.removeEventListener("webglcontextlost", lost);
      // Browsers allow only a few live contexts, and are slow to clear up old ones.
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

function link(gl: WebGLRenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  if (!program) return null;
  const parts: Array<[number, string]> = [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ];
  const failed = parts.some(([type, source]) => {
    const shader = gl.createShader(type);
    if (!shader) return true;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    return false;
  });
  if (failed) return null;
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}
