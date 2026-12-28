/**
 * What the island music plays, and when. Times are seconds from the start and
 * pitches are MIDI note numbers, all from D Dorian. No audio here: see island.ts.
 */

export type IslandEvent =
  /** One swell of the ocean. */
  | { kind: "wave"; time: number; duration: number; strength: number }
  /** A held chord, overlapping the next one. */
  | { kind: "drone"; time: number; duration: number; pitches: readonly number[] }
  | { kind: "pluck"; time: number; pitch: number; timbre: "wood" | "metal"; velocity: number; pan: number }
  /** A far-off, flute-like note. */
  | { kind: "call"; time: number; duration: number; pitch: number; pan: number }
  | { kind: "drum"; time: number; velocity: number };

interface Chord {
  drone: readonly number[];
  /** What the plucks choose from, low to high. */
  plucks: readonly number[];
  next: readonly ChordName[];
}

type ChordName = "home" | "lift" | "far" | "warm";

const CHORDS: Record<ChordName, Chord> = {
  // D minor, with an open ninth.
  home: {
    drone: [38, 45, 53, 57, 64],
    plucks: [62, 64, 65, 69, 72, 74, 76, 77, 81],
    next: ["lift", "far", "warm"],
  },
  // G major over D. The B is what makes the scale sound uncanny rather than sad.
  lift: {
    drone: [38, 43, 55, 59, 62],
    plucks: [62, 64, 67, 69, 71, 74, 76, 79, 83],
    next: ["home", "home", "far"],
  },
  // A minor seventh.
  far: {
    drone: [45, 52, 55, 60, 64],
    plucks: [62, 64, 67, 69, 72, 74, 76, 79, 81],
    next: ["home", "home", "warm"],
  },
  // F major seventh.
  warm: {
    drone: [41, 48, 57, 60, 64],
    plucks: [60, 64, 65, 67, 69, 72, 76, 77, 81],
    next: ["home", "lift"],
  },
};

const CALL_PHRASES: readonly (readonly number[])[] = [
  [69],
  [74, 69],
  [69, 72, 74],
  [76, 74],
  [74, 76, 69],
];

const CHORD_OVERLAP = 9;

interface Layer {
  /** When this layer next has something to play. */
  time: number;
  /** Returns what starts now, and moves `time` on. */
  play: () => IslandEvent[];
}

export function createScore(random: () => number = Math.random) {
  const between = (min: number, max: number) => min + random() * (max - min);
  const pick = <T,>(options: readonly T[]): T => options[Math.floor(random() * options.length)];

  let chord: ChordName | null = null;

  const drone: Layer = {
    time: 0,
    play() {
      const time = drone.time;
      chord = chord ? pick(CHORDS[chord].next) : "home";
      const length = between(20, 28);
      drone.time += length;
      return [{ kind: "drone", time, duration: length + CHORD_OVERLAP, pitches: CHORDS[chord].drone }];
    },
  };

  const wave: Layer = {
    time: 0,
    play() {
      const time = wave.time;
      wave.time += between(10, 14);
      return [{ kind: "wave", time, duration: between(11, 15), strength: between(0.55, 1) }];
    },
  };

  const pluck: Layer = {
    time: 4,
    play() {
      const notes = CHORDS[chord ?? "home"].plucks;
      const timbre = random() < 0.65 ? "wood" : "metal";
      const count = 1 + Math.floor(random() * 5);
      const pan = between(-0.6, 0.6);
      let index = 2 + Math.floor(random() * (notes.length - 3));
      let time = pluck.time;
      const events: IslandEvent[] = [];
      for (let i = 0; i < count; i += 1) {
        events.push({
          kind: "pluck",
          time,
          pitch: notes[index],
          timbre,
          velocity: between(0.55, 1) * (1 - i * 0.1),
          pan,
        });
        // Wander to a neighbour, more often down than up.
        const step = pick([-2, -1, -1, 1, 1, 2]);
        const moved = index + step;
        index = moved < 0 || moved >= notes.length ? index - step : moved;
        pluck.time = time;
        time += pick([0.45, 0.45, 0.9, 1.35]) + between(0, 0.06);
      }
      pluck.time += between(5.5, 12);
      return events;
    },
  };

  const call: Layer = {
    time: between(14, 20),
    play() {
      const pan = between(-0.8, 0.8);
      let time = call.time;
      const events: IslandEvent[] = [];
      for (const pitch of pick(CALL_PHRASES)) {
        const duration = between(2.2, 3.8);
        events.push({ kind: "call", time, duration, pitch, pan });
        time += duration * 0.85;
      }
      call.time = time + between(32, 60);
      return events;
    },
  };

  const drum: Layer = {
    time: between(8, 14),
    play() {
      const time = drum.time;
      const events: IslandEvent[] = [{ kind: "drum", time, velocity: between(0.7, 1) }];
      // Sometimes an answer, like a heartbeat.
      if (random() < 0.5) {
        events.push({ kind: "drum", time: time + between(0.55, 0.75), velocity: between(0.35, 0.55) });
      }
      drum.time += between(24, 44);
      return events;
    },
  };

  // The drone comes first, so that plucks starting with a chord follow it.
  const layers = [drone, wave, pluck, call, drum];
  // Phrases are written whole, so some notes may be later than was asked for.
  let waiting: IslandEvent[] = [];

  return {
    /** Everything before `time` that hasn't been returned yet, in order. */
    eventsUntil(time: number): IslandEvent[] {
      for (;;) {
        const next = layers.reduce((a, b) => (b.time < a.time ? b : a));
        if (next.time >= time) break;
        waiting.push(...next.play());
      }
      waiting.sort((a, b) => a.time - b.time);
      const due = waiting.filter((event) => event.time < time);
      waiting = waiting.filter((event) => event.time >= time);
      return due;
    },
  };
}
