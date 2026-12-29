import { createNodes } from "./nodes";

/** One wave that comes in and runs back down the beach, the same with music and without. */
export function createWaves(
  context: BaseAudioContext,
  noise: AudioBuffer,
  random: () => number,
) {
  const { gain, filter, panner } = createNodes(context);

  const water = (start: number, stop: number, output: AudioNode) => {
    const node = context.createBufferSource();
    node.buffer = noise;
    node.loop = true;
    node.connect(output);
    node.start(start, random() * noise.duration);
    node.stop(stop);
  };

  return (
    output: AudioNode,
    time: number,
    { duration, strength }: { duration: number; strength: number },
  ) => {
    const crest = time + duration * 0.42;
    const end = time + duration;

    const body = gain(0, output);
    body.gain.setValueAtTime(0, time);
    body.gain.linearRampToValueAtTime(0.32 * strength, crest);
    body.gain.linearRampToValueAtTime(0, end);
    const tone = filter("lowpass", 260, 0.3, body);
    tone.frequency.setValueAtTime(260, time);
    tone.frequency.linearRampToValueAtTime(380 + 420 * strength, crest);
    tone.frequency.linearRampToValueAtTime(240, end);
    water(time, end, tone);

    // Foam running back down the beach.
    const foam = gain(0, panner(random() - 0.5, output));
    foam.gain.setValueAtTime(0, crest - duration * 0.12);
    foam.gain.linearRampToValueAtTime(0.034 * strength, crest + 0.6);
    foam.gain.linearRampToValueAtTime(0, end);
    water(crest - duration * 0.12, end, filter("bandpass", 2600, 0.5, foam));
  };
}
