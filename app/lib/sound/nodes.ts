// The small pieces that generated sounds are built from. All times are on the context's clock.

/** Pitches are MIDI note numbers: 69 is the A of 440 Hz, and each step is a semitone. */
export const frequencyOf = (pitch: number) => 440 * 2 ** ((pitch - 69) / 12);

export function createNoise(
  context: BaseAudioContext,
  seconds: number,
  random: () => number,
): AudioBuffer {
  const buffer = context.createBuffer(2, Math.ceil(seconds * context.sampleRate), context.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < data.length; i += 1) data[i] = random() * 2 - 1;
  }
  return buffer;
}

/** The echo of a wide valley: noise that dies away, and gets darker as it does. */
export function createValley(
  context: BaseAudioContext,
  seconds: number,
  random: () => number,
): AudioBuffer {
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

export function createNodes(context: BaseAudioContext) {
  return {
    gain(value: number, ...outputs: (AudioNode | AudioParam)[]) {
      const node = context.createGain();
      node.gain.value = value;
      outputs.forEach((output) => {
        // Nodes and params are separate overloads, so they need telling apart.
        if (output instanceof AudioParam) node.connect(output);
        else node.connect(output);
      });
      return node;
    },
    filter(type: BiquadFilterType, frequency: number, q: number, output: AudioNode) {
      const node = context.createBiquadFilter();
      node.type = type;
      node.frequency.value = frequency;
      node.Q.value = q;
      node.connect(output);
      return node;
    },
    panner(pan: number, output: AudioNode) {
      const node = context.createStereoPanner();
      node.pan.value = pan;
      node.connect(output);
      return node;
    },
    oscillator(type: OscillatorType, frequency: number, start: number, stop: number, output: AudioNode) {
      const node = context.createOscillator();
      node.type = type;
      node.frequency.value = frequency;
      node.connect(output);
      node.start(start);
      node.stop(stop);
      return node;
    },
  };
}
