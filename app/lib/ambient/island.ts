import { createScore, type IslandEvent } from "./score";

/**
 * The sound of the island: turns the score into Web Audio nodes.
 * Loaded only once music is turned on.
 */

type EventOf<K extends IslandEvent["kind"]> = Extract<IslandEvent, { kind: K }>;

const VOLUME = 0.8;
// Time constants: a fade is all but done after three of them.
const FADE_IN = 1;
const FADE_OUT = 0.3;
const LOOK_AHEAD_SECONDS = 4;
const TICK_MS = 1000;
/** A note this late is dropped, so a stalled page doesn't play a pile of them. */
const TOO_LATE_SECONDS = 0.2;

const frequencyOf = (pitch: number) => 440 * 2 ** ((pitch - 69) / 12);

function createNoise(context: BaseAudioContext, seconds: number, random: () => number) {
  const buffer = context.createBuffer(2, Math.ceil(seconds * context.sampleRate), context.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < data.length; i += 1) data[i] = random() * 2 - 1;
  }
  return buffer;
}

/** The echo of a wide valley: noise that dies away, and gets darker as it does. */
function createValley(context: BaseAudioContext, random: () => number) {
  const seconds = 5;
  const buffer = createNoise(context, seconds, random);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel);
    let smoothed = 0;
    for (let i = 0; i < data.length; i += 1) {
      const progress = i / data.length;
      smoothed += (data[i] - smoothed) * (0.45 * (1 - progress) ** 2 + 0.04);
      const attack = Math.min(1, i / (0.02 * context.sampleRate));
      data[i] = smoothed * attack * (1 - progress) ** 3;
    }
  }
  return buffer;
}

export function createIsland(context: BaseAudioContext, random: () => number = Math.random) {
  const gain = (value: number, ...outputs: (AudioNode | AudioParam)[]) => {
    const node = context.createGain();
    node.gain.value = value;
    outputs.forEach((output) => {
      // Nodes and params are separate overloads, so they need telling apart.
      if (output instanceof AudioParam) node.connect(output);
      else node.connect(output);
    });
    return node;
  };
  const filter = (type: BiquadFilterType, frequency: number, q: number, output: AudioNode) => {
    const node = context.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    node.connect(output);
    return node;
  };
  const panner = (pan: number, output: AudioNode) => {
    const node = context.createStereoPanner();
    node.pan.value = pan;
    node.connect(output);
    return node;
  };
  const oscillator = (
    type: OscillatorType,
    frequency: number,
    start: number,
    stop: number,
    output: AudioNode,
  ) => {
    const node = context.createOscillator();
    node.type = type;
    node.frequency.value = frequency;
    node.connect(output);
    node.start(start);
    node.stop(stop);
    return node;
  };

  // --- The space everything sits in ---

  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -14;
  limiter.ratio.value = 12;
  limiter.connect(context.destination);
  const master = gain(0, limiter);

  const valley = context.createConvolver();
  valley.buffer = createValley(context, random);
  valley.connect(gain(0.9, master));

  const echo = context.createDelay(2);
  echo.delayTime.value = 0.68;
  const echoTone = filter("lowpass", 1700, 0.5, gain(0.42, echo));
  echo.connect(echoTone);
  echo.connect(gain(0.5, master, valley));

  const noise = createNoise(context, 9, random);
  const noiseSource = (start: number, stop: number | null, output: AudioNode) => {
    const node = context.createBufferSource();
    node.buffer = noise;
    node.loop = true;
    node.connect(output);
    node.start(start, random() * noise.duration);
    if (stop !== null) node.stop(stop);
  };

  // --- What plays the score ---

  function playWave({ duration, strength }: EventOf<"wave">, time: number) {
    const crest = time + duration * 0.42;
    const end = time + duration;

    const body = gain(0, master);
    body.gain.setValueAtTime(0, time);
    body.gain.linearRampToValueAtTime(0.32 * strength, crest);
    body.gain.linearRampToValueAtTime(0, end);
    const tone = filter("lowpass", 260, 0.3, body);
    tone.frequency.setValueAtTime(260, time);
    tone.frequency.linearRampToValueAtTime(380 + 420 * strength, crest);
    tone.frequency.linearRampToValueAtTime(240, end);
    noiseSource(time, end, tone);

    // Foam running back down the beach.
    const foam = gain(0, panner(random() - 0.5, master));
    foam.gain.setValueAtTime(0, crest - duration * 0.12);
    foam.gain.linearRampToValueAtTime(0.034 * strength, crest + 0.6);
    foam.gain.linearRampToValueAtTime(0, end);
    noiseSource(crest - duration * 0.12, end, filter("bandpass", 2600, 0.5, foam));
  }

  function playDrone({ duration, pitches }: EventOf<"drone">, time: number) {
    const end = time + duration;
    const chord = gain(0, gain(0.55, master), gain(0.5, valley));
    chord.gain.setValueAtTime(0, time);
    chord.gain.linearRampToValueAtTime(1, time + 8);
    chord.gain.setValueAtTime(1, end - 9);
    chord.gain.linearRampToValueAtTime(0, end);

    const tone = filter("lowpass", 380, 0.4, chord);
    tone.frequency.setValueAtTime(320, time);
    tone.frequency.linearRampToValueAtTime(620 + random() * 300, time + duration / 2);
    tone.frequency.linearRampToValueAtTime(320, end);

    pitches.forEach((pitch) => {
      const level = pitch < 50 ? 0.05 : 0.034;
      // Each note breathes at its own pace.
      const voice = gain(level, panner(random() * 1.2 - 0.6, tone));
      oscillator("sine", 0.05 + random() * 0.09, time, end, gain(level * 0.45, voice.gain));
      for (const cents of [-5, 4]) {
        const string = oscillator("triangle", frequencyOf(pitch), time, end, voice);
        string.detune.value = cents + random() * 2;
      }
      oscillator("sawtooth", frequencyOf(pitch), time, end, gain(0.22, voice));
    });
  }

  function playPluck({ pitch, timbre, velocity, pan }: EventOf<"pluck">, time: number) {
    const place = panner(pan, gain(0.5, master));
    place.connect(gain(0.55, valley));
    place.connect(gain(0.5, echo));

    // Partial, loudness and ring of a wooden bar or a small metal bowl.
    const partials =
      timbre === "wood"
        ? [[1, 0.24, 1.3], [3.93, 0.042, 0.28], [9.2, 0.014, 0.08]]
        : [[1, 0.13, 4.2], [2.01, 0.045, 2.8], [2.76, 0.022, 2], [5.4, 0.007, 0.9]];
    const attack = timbre === "wood" ? 0.006 : 0.02;
    partials.forEach(([ratio, level, ring]) => {
      const envelope = gain(0, place);
      envelope.gain.setValueAtTime(0, time);
      envelope.gain.linearRampToValueAtTime(level * velocity, time + attack);
      envelope.gain.exponentialRampToValueAtTime(0.0001, time + attack + ring);
      oscillator("sine", frequencyOf(pitch) * ratio, time, time + attack + ring, envelope);
    });
  }

  function playCall({ pitch, duration, pan }: EventOf<"call">, time: number) {
    const end = time + duration;
    const place = panner(pan, gain(0.1, master));
    place.connect(gain(0.6, valley));
    place.connect(gain(0.2, echo));

    const breath = gain(0, place);
    breath.gain.setValueAtTime(0, time);
    breath.gain.linearRampToValueAtTime(0.085, time + 0.6);
    breath.gain.linearRampToValueAtTime(0.06, end - 1.1);
    breath.gain.linearRampToValueAtTime(0, end);

    // Slides up into the note, and only then begins to waver.
    const waver = gain(0);
    waver.gain.setValueAtTime(0, time + 0.7);
    waver.gain.linearRampToValueAtTime(14, time + 1.8);
    oscillator("sine", 4.6, time, end, waver);
    ([["sine", 1], ["triangle", 0.3]] as const).forEach(([type, level]) => {
      const pipe = oscillator(type, frequencyOf(pitch), time, end, gain(level, breath));
      pipe.detune.setValueAtTime(-90, time);
      pipe.detune.linearRampToValueAtTime(0, time + 0.35);
      waver.connect(pipe.detune);
    });
    noiseSource(time, end, filter("bandpass", frequencyOf(pitch) * 2, 5, gain(0.5, breath)));
  }

  function playDrum({ velocity }: EventOf<"drum">, time: number) {
    const skin = gain(0, gain(0.8, master), gain(0.35, valley));
    skin.gain.setValueAtTime(0, time);
    skin.gain.linearRampToValueAtTime(0.3 * velocity, time + 0.012);
    skin.gain.exponentialRampToValueAtTime(0.0001, time + 1.1);
    const drum = oscillator("sine", 104, time, time + 1.1, skin);
    drum.frequency.setValueAtTime(104, time);
    drum.frequency.exponentialRampToValueAtTime(62, time + 0.16);

    const palm = gain(0, skin);
    palm.gain.setValueAtTime(0.5, time);
    palm.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);
    noiseSource(time, time + 0.1, filter("lowpass", 420, 0.5, palm));
  }

  function playEvent(event: IslandEvent, scheduled: number) {
    const now = context.currentTime;
    const isNote = event.kind !== "wave" && event.kind !== "drone";
    if (isNote && scheduled < now - TOO_LATE_SECONDS) return;
    const time = Math.max(scheduled, now);
    switch (event.kind) {
      case "wave":
        return playWave(event, time);
      case "drone":
        return playDrone(event, time);
      case "pluck":
        return playPluck(event, time);
      case "call":
        return playCall(event, time);
      case "drum":
        return playDrum(event, time);
    }
  }

  // --- The distant surf and wind that never quite stop ---

  noiseSource(context.currentTime, null, filter("lowpass", 230, 0.3, gain(0.05, master)));
  const wind = filter("bandpass", 520, 2.2, gain(0.012, master, valley));
  const gusts = context.createOscillator();
  gusts.frequency.value = 0.043;
  gusts.connect(gain(210, wind.frequency));
  gusts.start();
  noiseSource(context.currentTime, null, wind);

  const score = createScore(random);
  const origin = context.currentTime + 0.1;
  let ticker: ReturnType<typeof setInterval> | undefined;

  /** Prepares everything that starts before `time`, on the context's clock. */
  function scheduleUntil(time: number) {
    score.eventsUntil(time - origin).forEach((event) => playEvent(event, origin + event.time));
  }
  const tick = () => scheduleUntil(context.currentTime + LOOK_AHEAD_SECONDS);

  return {
    scheduleUntil,
    play() {
      // These start from wherever the last fade had got to.
      master.gain.setTargetAtTime(VOLUME, context.currentTime, FADE_IN);
      clearInterval(ticker);
      ticker = setInterval(tick, TICK_MS);
      tick();
    },
    pause() {
      master.gain.setTargetAtTime(0, context.currentTime, FADE_OUT);
      clearInterval(ticker);
    },
  };
}
