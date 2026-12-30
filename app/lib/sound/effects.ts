import { clamp } from "../revealMotion";
import { createNodes, createNoise, createValley, frequencyOf } from "./nodes";
import { TEAR_VOLUME, createTear, createTearMaterials, type Tear, type TearMaterials } from "./tear";
import { createWaves } from "./wave";

/**
 * What each sound effect sounds like. Notes are from D Dorian, the scale of the island
 * music, so the two never clash. When to play them is up to the screens.
 */

export interface SoundOptions {
  /** Seconds to wait, on the audio's own clock. */
  delay?: number;
  /** How long it lasts, for the sounds that follow a movement. */
  seconds?: number;
  /** 0 for the first of a pair, 1 for its answer. Or how far a filling bar has got. */
  progress?: number;
}

interface Moment {
  /** Where to send the sound: dry, and into the echo of the valley. */
  dry: AudioNode;
  wet: AudioNode;
  time: number;
  seconds?: number;
  progress: number;
}

const VOLUME = 0.9;
/** One step of the scale for each of the twelve masks on the shelf. */
const SHELF_NOTES = [62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81];
/** Fades a sound out when it's stopped. Too short to notice, too long to click. */
const STOP_FADE = 0.05;
const SILENCE = 0.0001;

// Partial, loudness and ring of a wooden bar, and of a small metal bowl.
const WOOD = [[1, 0.24, 0.9], [3.93, 0.042, 0.24], [9.2, 0.014, 0.07]];
const BOWL = [[1, 0.13, 2.6], [2.01, 0.045, 1.7], [2.76, 0.022, 1.2], [5.4, 0.007, 0.5]];

export type SoundName = keyof ReturnType<typeof createRecipes>;
export type Effects = ReturnType<typeof createEffects>;

export function createEffects(context: BaseAudioContext, random: () => number = Math.random) {
  const { gain } = createNodes(context);

  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -8;
  limiter.knee.value = 6;
  limiter.ratio.value = 12;
  // Slow enough to let the front of a click through.
  limiter.attack.value = 0.004;
  limiter.release.value = 0.12;
  limiter.connect(context.destination);
  const master = gain(VOLUME, limiter);

  const echo = createValley(context, 2.8, random);
  /** What every sound goes through, straight and by way of the valley. */
  const createOutput = () => {
    const out = gain(1, master);
    const valley = context.createConvolver();
    valley.buffer = echo;
    valley.connect(gain(0.8, out));
    return { out, dry: gain(1, out), wet: gain(1, valley) };
  };
  let output = createOutput();

  const noise = createNoise(context, 3, random);
  const tearMaterials = createTearMaterials(context, random);
  const recipes = createRecipes(context, noise, tearMaterials, random);
  let tear: Tear | null = null;
  let torn = { progress: 0, at: 0 };

  return {
    /** Plays a sound, and returns what stops it. */
    play(name: SoundName, { delay = 0, seconds, progress = 0 }: SoundOptions = {}): () => void {
      const [dry, wet] = [gain(1, output.dry), gain(1, output.wet)];
      const time = context.currentTime + delay;
      recipes[name]({ dry, wet, time, seconds, progress });
      return () => {
        [dry, wet].forEach((out) => out.gain.setTargetAtTime(0, context.currentTime, STOP_FADE));
      };
    },
    /**
     * The pack is torn this far now, 0 to 1. Loud as the tear is quick, and silent while it
     * rests or closes. The first call only says where it starts.
     */
    tearTo(progress: number) {
      const at = context.currentTime;
      // Several moves can come at one moment of the audio's clock, or one after a long rest.
      const pace = (progress - torn.progress) / clamp(at - torn.at, 0.012, 0.05);
      torn = { progress, at };
      if (tear && at >= tear.endsAt()) tear = null;
      if (!tear && pace <= 0) return;
      tear ??= createTear(context, tearMaterials, output.dry, output.wet, random);
      tear.moveTo(progress, pace);
    },
    /** At once, echo and all: the audio is about to pause, which would hold up a fade. */
    stopAll() {
      output.out.disconnect();
      output = createOutput();
      tear = null;
    },
  };
}

function createRecipes(
  context: BaseAudioContext,
  noise: AudioBuffer,
  { paper }: TearMaterials,
  random: () => number,
) {
  const { gain, filter, panner, oscillator } = createNodes(context);
  const between = (min: number, max: number) => min + random() * (max - min);

  /** A gain that jumps up and rings down. Its loudest is at `time + attack`. */
  const strike = (time: number, level: number, attack: number, ring: number, ...to: AudioNode[]) => {
    const node = gain(0, ...to);
    node.gain.setValueAtTime(0, time);
    node.gain.linearRampToValueAtTime(level, time + attack);
    node.gain.exponentialRampToValueAtTime(SILENCE, time + attack + ring);
    return node;
  };
  /** A gain that grows and fades again. `crest` is where it's loudest, 0 to 1. */
  const swell = (time: number, level: number, seconds: number, crest: number, ...to: AudioNode[]) => {
    const node = gain(0, ...to);
    node.gain.setValueAtTime(0, time);
    node.gain.linearRampToValueAtTime(level, time + seconds * crest);
    node.gain.linearRampToValueAtTime(0, time + seconds);
    return node;
  };
  const hiss = (time: number, seconds: number, output: AudioNode, of = noise) => {
    const node = context.createBufferSource();
    node.buffer = of;
    node.loop = true;
    node.connect(output);
    node.start(time, random() * of.duration);
    node.stop(time + seconds);
    return node;
  };

  const surf = createWaves(context, noise, random);

  // --- Instruments, shared with the island music ---

  const note = (partials: number[][], attack: number) =>
    ({ dry, wet }: Moment, time: number, pitch: number, velocity: number, pan = 0) => {
      const place = panner(pan, gain(0.9, dry));
      place.connect(gain(0.5, wet));
      partials.forEach(([ratio, level, ring]) => {
        const envelope = strike(time, level * velocity, attack, ring, place);
        oscillator("sine", frequencyOf(pitch) * ratio, time, time + attack + ring, envelope);
      });
    };
  const wood = note(WOOD, 0.004);
  const bowl = note(BOWL, 0.012);

  const drum = ({ dry, wet }: Moment, time: number, velocity: number) => {
    const skin = strike(time, 0.5 * velocity, 0.01, 0.9, dry, gain(0.4, wet));
    const tone = oscillator("sine", 108, time, time + 0.95, skin);
    tone.frequency.setValueAtTime(108, time);
    tone.frequency.exponentialRampToValueAtTime(62, time + 0.16);
    // Small speakers can't play the drum itself, but they can play the palm on it.
    hiss(time, 0.1, filter("lowpass", 700, 0.6, strike(time, 0.3 * velocity, 0.003, 0.08, dry)));
  };

  /** Air that rushes past, from one brightness and side to another. */
  const whoosh = (
    { dry, wet }: Moment,
    time: number,
    seconds: number,
    { level, tones, pans, crest = 0.45 }:
      { level: number; tones: [number, number]; pans: [number, number]; crest?: number },
  ) => {
    const side = panner(pans[0], dry);
    side.pan.setValueAtTime(pans[0], time);
    side.pan.linearRampToValueAtTime(pans[1], time + seconds);
    const air = swell(time, level, seconds, crest, side, gain(0.3, wet));
    const tone = filter("bandpass", tones[0], 0.9, air);
    tone.frequency.setValueAtTime(tones[0], time);
    tone.frequency.exponentialRampToValueAtTime(tones[1], time + seconds);
    hiss(time, seconds, tone);
  };

  /** A small wet note, one of these pitches. It slides there from `from` times as high. */
  const droplet = ({ dry, wet, time }: Moment, pitches: number[], from: number) => {
    const pitch = frequencyOf(pitches[Math.floor(random() * pitches.length)]);
    const place = panner(between(-0.15, 0.15), dry);
    const drop = strike(time, 0.075, 0.006, 0.09, place, gain(0.25, wet));
    const tone = oscillator("sine", pitch, time, time + 0.1, drop);
    tone.frequency.setValueAtTime(pitch * from, time);
    tone.frequency.exponentialRampToValueAtTime(pitch, time + 0.035);
  };

  return {
    /** The lip slips, then the two sides of the socket catch a few milliseconds apart. */
    snap({ dry, time }: Moment) {
      const shut = time + 0.034;
      const tick = (at: number, level: number, top: number, ring: number) => {
        const hit = strike(at, level, 0.002, ring, dry);
        hiss(at, ring + 0.01, filter("lowpass", top, 0.6, filter("highpass", 530, 0.5, hit)));
      };
      tick(time, 0.35, 1750, 0.02);
      tick(shut, 0.51, 1860, 0.03);
      tick(shut + 0.006, 0.39, 1420, 0.025);
      const size = between(0.985, 1.015);
      [[790, 0.188, 0.056], [1380, 0.116, 0.032], [2110, 0.04, 0.024]].forEach(([hz, level, ring]) => {
        const body = strike(shut, level, 0.002, ring, dry);
        oscillator("sine", hz * size, shut, shut + ring + 0.01, body);
      });
      const back = strike(shut + 0.006, 0.088, 0.002, 0.031, dry);
      oscillator("sine", 950 * size, shut + 0.006, shut + 0.047, back);
    },

    /**
     * The end of a tear: the last fibers give at once, and the top is off. No low part, as a
     * tone that drops is a drum.
     */
    tearOff({ time, ...to }: Moment) {
      const [dry, wet] = [gain(TEAR_VOLUME, to.dry), gain(TEAR_VOLUME, to.wet)];
      const off = time + 0.05;
      const rip = gain(0, dry, gain(0.15, wet));
      rip.gain.setValueAtTime(0, time);
      rip.gain.linearRampToValueAtTime(0.63, time + 0.002);
      rip.gain.linearRampToValueAtTime(0.9, off);
      rip.gain.exponentialRampToValueAtTime(SILENCE, off + 0.13);
      const body = filter("peaking", 2200, 0.9, filter("highpass", 500, 0.6, filter("lowpass", 8000, 0.4, rip)));
      body.gain.value = 8;
      body.frequency.setValueAtTime(2200, time);
      body.frequency.exponentialRampToValueAtTime(3000, off);
      const { playbackRate } = hiss(time, 0.2, body, paper);
      playbackRate.setValueAtTime(0.8, time);
      playbackRate.linearRampToValueAtTime(1.35, off);
      // Grain alone is all peaks. This fills it out, and ties it to the smooth end of the tear.
      hiss(time, 0.2, filter("bandpass", 2800, 0.6, gain(0.42, rip)));
      hiss(off, 0.03, filter("bandpass", 3800, 0.7, strike(off, 0.8, 0.0005, 0.03, dry)));
      whoosh({ ...to, dry, wet, time }, off, 0.45, { level: 0.1, tones: [1200, 4200], pans: [0, 0], crest: 0.15 });
    },

    /** A dark shape comes up out of the pack. The same for every mask, so it gives nothing away. */
    rise(moment: Moment) {
      const { dry, wet, time, seconds = 2 } = moment;
      whoosh(moment, time, seconds, { level: 0.11, tones: [260, 900], pans: [-0.15, 0.15], crest: 0.6 });
      const hum = swell(time, 0.045, seconds, 0.7, filter("lowpass", 900, 0.4, dry), gain(0.8, wet));
      [50, 57, 62].forEach((pitch, i) => {
        const string = oscillator("triangle", frequencyOf(pitch), time, time + seconds, gain(1 - i * 0.25, hum));
        string.detune.value = between(-5, 5);
      });
    },

    /** Color floods the mask, and stops where the landing begins. */
    flood({ dry, wet, time, seconds = 0.9 }: Moment) {
      const end = time + seconds;
      const chord = gain(0, dry, gain(0.5, wet));
      chord.gain.setValueAtTime(0.012, time);
      chord.gain.exponentialRampToValueAtTime(0.24, end);
      chord.gain.exponentialRampToValueAtTime(SILENCE, end + 0.22);
      const tone = filter("lowpass", 350, 1.2, chord);
      tone.frequency.setValueAtTime(350, time);
      tone.frequency.exponentialRampToValueAtTime(3600, end);
      [50, 57, 62, 69].forEach((pitch, i) => {
        const string = oscillator("sawtooth", frequencyOf(pitch), time, end + 0.24, gain(0.32 - i * 0.04, tone));
        string.detune.setValueAtTime(-40, time);
        string.detune.linearRampToValueAtTime(between(-4, 4), end);
      });
    },

    /** A new Common. */
    newCommon(moment: Moment) {
      const { time } = moment;
      wood(moment, time, 74, 1.1, -0.15);
      wood(moment, time + 0.11, 81, 1, 0.15);
      bowl(moment, time + 0.11, 69, 0.5);
    },

    /** A new Rare. */
    newRare(moment: Moment) {
      const { time } = moment;
      drum(moment, time, 0.55);
      [67, 74, 79, 83].forEach((pitch, i) => {
        bowl(moment, time + i * 0.1, pitch, 1.05 - i * 0.1, i * 0.2 - 0.3);
        wood(moment, time + i * 0.1, pitch, 0.5, i * 0.2 - 0.3);
      });
      bowl(moment, time + 0.42, 86, 0.9, 0.2);
    },

    /** Any Mythic. */
    mythic(moment: Moment) {
      const { dry, wet, time } = moment;
      drum(moment, time, 1);
      drum(moment, time + 0.62, 0.6);
      // A choir of strings that opens under it, as the rays do.
      const choir = swell(time, 0.1, 4.2, 0.22, dry, gain(1, wet));
      const tone = filter("lowpass", 700, 0.6, choir);
      tone.frequency.setValueAtTime(700, time);
      tone.frequency.linearRampToValueAtTime(2600, time + 1);
      tone.frequency.linearRampToValueAtTime(500, time + 4.2);
      [38, 50, 55, 62, 67, 71].forEach((pitch, i) => {
        [-6, 6].forEach((cents) => {
          const string = oscillator("sawtooth", frequencyOf(pitch), time, time + 4.2, gain(0.2 - i * 0.015, tone));
          string.detune.value = cents + between(-2, 2);
        });
      });
      // High enough to be the biggest on a phone too, where the drum and choir all but vanish.
      [74, 79, 83].forEach((pitch, i) => {
        bowl(moment, time, pitch, 1.1, i * 0.3 - 0.3);
        wood(moment, time, pitch, 0.6, i * 0.3 - 0.3);
      });
      [79, 83, 86, 91, 95].forEach((pitch, i) => {
        bowl(moment, time + 0.2 + i * 0.13, pitch, 1.1 - i * 0.09, Math.sin(i * 1.7) * 0.5);
      });
    },

    /** A mask the player already had. */
    duplicate(moment: Moment) {
      wood(moment, moment.time, 69, 0.7);
      wood(moment, moment.time + 0.1, 62, 0.4);
    },

    /** A color unlocked, on top of whichever landing the mask had. */
    newColor(moment: Moment) {
      const { time } = moment;
      [81, 86, 88, 93, 98].forEach((pitch, i) => {
        bowl(moment, time + i * 0.075, pitch, 0.95 - i * 0.08, i % 2 ? 0.45 : -0.45);
      });
    },

    /** Protodermis runs into its bar: bubbles that climb as it fills. */
    protodermis({ dry, wet, time, seconds = 0.9, progress }: Moment) {
      const bubbles = Math.max(Math.round(seconds * 15), 1);
      for (let i = 0; i < bubbles; i += 1) {
        const at = time + (i / bubbles) * seconds + between(0, 0.03);
        const k = progress + (1 - progress) * (i / bubbles);
        const low = 330 * 2 ** (k * 1.1) * between(0.92, 1.12);
        const place = panner(between(-0.35, 0.35), dry);
        const drop = strike(at, between(0.14, 0.24), 0.008, 0.065, place, gain(0.2, wet));
        const tone = oscillator("sine", low, at, at + 0.08, drop);
        tone.frequency.setValueAtTime(low, at);
        tone.frequency.exponentialRampToValueAtTime(low * 1.7, at + 0.07);
      }
    },

    levelUp(moment: Moment) {
      const { time } = moment;
      [69, 74, 76].forEach((pitch, i) => wood(moment, time + i * 0.085, pitch, 0.7, i * 0.15 - 0.15));
      bowl(moment, time + 0.255, 81, 0.75);
      bowl(moment, time + 0.255, 74, 0.5);
    },

    /** The only sound that doesn't answer the player, so it's the softest. */
    packReady(moment: Moment) {
      const { time } = moment;
      bowl(moment, time, 74, 0.75, -0.2);
      bowl(moment, time + 0.24, 81, 0.7, 0.2);
    },

    /** An Akaku's scope finds a mask: the second one answers the first. */
    found(moment: Moment) {
      const pitch = moment.progress < 1 ? 81 : 86;
      bowl(moment, moment.time, pitch, 0.95);
      bowl(moment, moment.time + 0.16, pitch, 0.35);
    },

    packLeaves(moment: Moment) {
      whoosh(moment, moment.time, 0.5, { level: 0.42, tones: [1500, 500], pans: [0, -0.9] });
    },
    packArrives(moment: Moment) {
      const { time } = moment;
      whoosh(moment, time, 0.6, { level: 0.42, tones: [500, 1500], pans: [0.9, 0], crest: 0.4 });
      drum(moment, time + 0.5, 0.35);
    },

    /** A whole region calls you its ally: the Toa's low bowl, the Turaga's above it, then both. */
    ally(moment: Moment) {
      const { time } = moment;
      drum(moment, time, 0.5);
      bowl(moment, time, 62, 0.9, -0.3);
      bowl(moment, time + 0.16, 69, 0.85, 0.3);
      [74, 77, 81].forEach((pitch, i) => {
        bowl(moment, time + 0.36, pitch, 0.7 - i * 0.08, i * 0.25 - 0.25);
        wood(moment, time + 0.36 + i * 0.05, pitch, 0.35, i * 0.25 - 0.25);
      });
      drum(moment, time + 0.36, 0.35);
    },

    /** The crab's name, written down. */
    named(moment: Moment) {
      wood(moment, moment.time, 69, 0.45, -0.1);
      wood(moment, moment.time + 0.14, 74, 0.4, 0.1);
    },

    /** A mask set down on the shelf. A step higher and further right with each one. */
    shelved(moment: Moment) {
      const { time, progress } = moment;
      const step = Math.round(progress * (SHELF_NOTES.length - 1));
      wood(moment, time, SHELF_NOTES[step], 0.62, progress * 0.6 - 0.3);
    },

    /** The last one stands there. Bigger than a new Rare, smaller than a Mythic. */
    fullShelf(moment: Moment) {
      const { time } = moment;
      drum(moment, time, 0.8);
      drum(moment, time + 0.45, 0.45);
      [62, 69, 74].forEach((pitch, i) => bowl(moment, time, pitch, 0.9, i * 0.3 - 0.3));
      [77, 81, 86, 89].forEach((pitch, i) => {
        const at = time + 0.18 + i * 0.12;
        const pan = i % 2 ? 0.35 : -0.35;
        bowl(moment, at, pitch, 1 - i * 0.1, pan);
        wood(moment, at, pitch, 0.5, pan);
      });
    },

    /** The mist parts as someone arrives. */
    mist(moment: Moment) {
      const { time, seconds = 3.4 } = moment;
      whoosh(moment, time, seconds, { level: 0.16, tones: [380, 800], pans: [-0.5, -0.1], crest: 0.4 });
      whoosh(moment, time, seconds, { level: 0.16, tones: [420, 700], pans: [0.5, 0.1], crest: 0.45 });
    },

    /** One wave on the beach where you wake up, for whoever has no music on. */
    wave({ dry, time, seconds = 6.5 }: Moment) {
      surf(dry, time, { duration: seconds, strength: 0.9 });
    },

    /** One key of a typewriter: the finger lands, then the letter hits the paper. No two are alike. */
    typeKey({ dry, wet, time }: Moment) {
      const force = between(0.375, 0.5);
      const place = panner(between(-0.12, 0.12), dry);
      hiss(time, 0.012, filter("bandpass", 1500, 0.8, strike(time, 0.09 * force, 0.001, 0.01, place)));
      const hit = time + between(0.014, 0.02);
      const paper = strike(hit, 0.3 * force, 0.0008, 0.032, place, gain(0.12, wet));
      hiss(hit, 0.036, filter("bandpass", between(2300, 3000), 1.1, paper));
      // The roller behind the paper, which makes it a machine and not a tap.
      const roller = strike(hit, 0.075 * force, 0.001, 0.05, place);
      oscillator("triangle", between(560, 640), hit, hit + 0.055, roller);
    },

    /** Two halves of the island's typing. A blip is a drop that falls a little... */
    blip(moment: Moment) {
      droplet(moment, [72, 74, 76], 1.12);
    },
    /** ...and a bloop a lower one that comes up through the water. Any lower and a phone loses it. */
    bloop(moment: Moment) {
      droplet(moment, [64, 67, 69], 0.72);
    },

    /** Their eyes come on: a flicker, then they stay lit. */
    eyes(moment: Moment) {
      const { time } = moment;
      bowl(moment, time, 81, 0.35, -0.1);
      drum(moment, time + 0.27, 0.4);
      [62, 69, 76].forEach((pitch) => bowl(moment, time + 0.27, pitch, 0.5));
    },
  };
}
