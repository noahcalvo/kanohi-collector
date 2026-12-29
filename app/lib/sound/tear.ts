import { clamp } from "../revealMotion";
import { createNodes, createNoise } from "./nodes";

/**
 * The tear of a pack. It bites like heavy paper, then runs off as one smooth stroke that
 * climbs a little. It's held for as long as it tears, not repeated: separate little rips
 * would rattle.
 */

/** What a tear is made of. Takes a moment to make, so make it once and ahead of time. */
export type TearMaterials = ReturnType<typeof createTearMaterials>;
export type Tear = ReturnType<typeof createTear>;

/** Longer than most tears, and short enough to make without holding up a tap. */
const SECONDS = 1.5;
/** How loud opening a pack is: the tear, and the snap of paper that ends it. */
export const TEAR_VOLUME = 0.25;
const LOUDNESS = 1.07 * TEAR_VOLUME;
/** How fast a tear is at its loudest, in packs a second. */
const FULL_PACE = 1.6;
/** A tear that has rested this long has ended. */
const TEAR_ENDS = 0.8;
/** Seconds the paper's bite takes to come up, and the tear to die away once a finger rests. */
const ATTACK = 0.012;
const RELEASE = 0.07;
/** Quick enough to keep up with a finger, slow enough not to click. */
const GLIDE = 0.04;

// Where the smooth part starts, in Hz, and how many octaves it climbs. More sounds like a slide.
const STROKE_FROM = 880;
const STROKE_CLIMBS = 1.75;

/** How much there is of each part, this far into the tear. They're as loud as each other. */
export function tearMix(progress: number) {
  const turned = clamp((progress - 0.15) / 0.65) * (Math.PI / 2);
  return { paper: 0.707 * Math.cos(turned), stroke: 0.246 * Math.sin(turned) };
}

export function createTearMaterials(context: BaseAudioContext, random: () => number) {
  const noise = () => createNoise(context, SECONDS, random);
  return {
    cloth: waver(soften(noise()), 9, 0.35, random),
    air: waver(noise(), 14, 0.4, random),
    paper: waver(createFibers(context, random), 18, 0.5, random),
  };
}

export function createTear(
  context: BaseAudioContext,
  { cloth, air, paper }: TearMaterials,
  dry: AudioNode,
  wet: AudioNode,
  random: () => number,
) {
  const { gain, filter } = createNodes(context);
  const level = gain(0, dry, gain(0.12, wet));

  const sources: AudioBufferSourceNode[] = [];
  const loop = (buffer: AudioBuffer, output: AudioNode) => {
    const node = context.createBufferSource();
    node.buffer = buffer;
    node.loop = true;
    node.connect(output);
    node.start(context.currentTime, random() * buffer.duration);
    sources.push(node);
    return node;
  };

  const paperLevel = gain(tearMix(0).paper, level);
  const body = filter("peaking", 1100, 0.9, filter("highpass", 420, 0.6, filter("lowpass", 6500, 0.4, paperLevel)));
  body.gain.value = 7;
  const grain = loop(paper, body);

  const strokeLevel = gain(0, level);
  const low = filter("bandpass", STROKE_FROM, 1.1, gain(1.5, strokeLevel));
  const high = filter("bandpass", STROKE_FROM * 2.3, 0.9, gain(0.8, strokeLevel));
  loop(cloth, low);
  loop(air, high);

  let endsAt = Infinity;
  return {
    endsAt: () => endsAt,
    /** `pace` is in packs a second. */
    moveTo(progress: number, pace: number) {
      const now = context.currentTime;
      const glide = (param: AudioParam, value: number) => param.setTargetAtTime(value, now, GLIDE);
      const quick = clamp(pace / FULL_PACE);

      const mix = tearMix(progress);
      glide(paperLevel.gain, mix.paper);
      glide(grain.playbackRate, 0.72 + 0.4 * quick + 0.2 * progress);
      glide(body.frequency, 1100 + 700 * progress);

      const tone = STROKE_FROM * 2 ** (STROKE_CLIMBS * progress);
      glide(strokeLevel.gain, mix.stroke * (0.65 + 0.45 * progress));
      glide(low.frequency, tone);
      glide(high.frequency, tone * 2.3);

      level.gain.cancelScheduledValues(now);
      level.gain.setTargetAtTime(LOUDNESS * Math.sqrt(quick), now, ATTACK);
      level.gain.setTargetAtTime(0, now + 0.06, RELEASE);
      endsAt = now + TEAR_ENDS;
      sources.forEach((source) => source.stop(endsAt));
    },
  };
}

function eachChannel(buffer: AudioBuffer, change: (data: Float32Array) => void) {
  for (let channel = 0; channel < 2; channel += 1) change(buffer.getChannelData(channel));
  return buffer;
}

/** Makes noise as loud in every octave, as wind and cloth are, by Paul Kellet's method. */
function soften(noise: AudioBuffer) {
  return eachChannel(noise, (data) => {
    let [low, middle, high] = [0, 0, 0];
    // Runs in over the end of it, so that the end meets the start in a loop.
    const lead = Math.min(2000, data.length);
    for (let i = -lead; i < data.length; i += 1) {
      const white = data[i < 0 ? data.length + i : i];
      low = 0.99765 * low + white * 0.099046;
      middle = 0.963 * middle + white * 0.2965164;
      high = 0.57 * high + white * 1.0526913;
      if (i >= 0) data[i] = (low + middle + high + white * 0.1848) * 0.25;
    }
  });
}

/** Turns the level up and down a little, at random. Without it, noise is just static. */
function waver(buffer: AudioBuffer, perSecond: number, depth: number, random: () => number) {
  const step = Math.max(1, Math.floor(buffer.sampleRate / perSecond));
  return eachChannel(buffer, (data) => {
    const first = random();
    let [from, to] = [first, first];
    for (let i = 0; i < data.length; i += 1) {
      const at = i % step;
      if (at === 0) {
        from = to;
        // The end meets the start, as it plays in a loop.
        to = i + step >= data.length ? first : random();
      }
      const k = at / step;
      data[i] *= 1 - depth * (from + (to - from) * k * k * (3 - 2 * k));
    }
  });
}

/** Paper fibers that give way one after another, so many a second that they run together. */
function createFibers(context: BaseAudioContext, random: () => number) {
  const [perSecond, ringSeconds] = [2600, 0.0028];
  const { sampleRate } = context;
  const buffer = context.createBuffer(2, Math.ceil(SECONDS * sampleRate), sampleRate);
  const ringLength = Math.ceil(ringSeconds * sampleRate);
  const ring = Array.from({ length: ringLength }, (_, i) => Math.exp((-4 * i) / ringLength));
  return eachChannel(buffer, (data) => {
    const gap = () => Math.max(1, Math.round((-Math.log(1 - random()) * sampleRate) / perSecond));
    for (let i = 0; i < data.length; i += gap()) {
      // Mostly small ones, and now and then a bigger one.
      const size = 0.12 + 0.55 * random() ** 4;
      ring.forEach((left, j) => {
        data[(i + j) % data.length] += size * left * (random() * 2 - 1);
      });
    }
  });
}
