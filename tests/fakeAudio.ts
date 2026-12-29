/** Stands in for the browser's audio, and writes down what it's asked to do. */

export class FakeParam {
  value = 0;
  set: { value: number; time: number }[] = [];
  private at(value: number, time: number) {
    // The browser throws at these.
    if (!Number.isFinite(value) || !Number.isFinite(time) || time < 0) throw new RangeError();
    this.set.push({ value, time });
    return this;
  }
  setValueAtTime = (value: number, time: number) => this.at(value, time);
  linearRampToValueAtTime = (value: number, time: number) => this.at(value, time);
  exponentialRampToValueAtTime = (value: number, time: number) => {
    if (value === 0) throw new RangeError("an exponential ramp can't reach zero");
    return this.at(value, time);
  };
  setTargetAtTime = (value: number, time: number) => this.at(value, time);
  cancelScheduledValues = () => this;
}

export class FakeNode {
  to: unknown[] = [];
  gain = new FakeParam();
  frequency = new FakeParam();
  playbackRate = new FakeParam();
  detune = new FakeParam();
  pan = new FakeParam();
  delayTime = new FakeParam();
  Q = new FakeParam();
  threshold = new FakeParam();
  knee = new FakeParam();
  ratio = new FakeParam();
  attack = new FakeParam();
  release = new FakeParam();
  type = "";
  buffer: unknown = null;
  loop = false;
  startsAt: number | null = null;
  stopsAt: number | null = null;
  connect = (node: unknown) => void this.to.push(node);
  disconnect = () => void (this.to = []);
  start = (time = 0) => void (this.startsAt = time);
  stop = (time = 0) => void (this.stopsAt = time);
}

export function fakeAudio() {
  const oscillators: FakeNode[] = [];
  const noises: FakeNode[] = [];
  const keep = (list?: FakeNode[]) => () => {
    const node = new FakeNode();
    list?.push(node);
    return node;
  };
  const destination = new FakeNode();
  const context = {
    currentTime: 10,
    sampleRate: 100,
    destination,
    createBuffer: (channels: number, length: number, rate: number) => {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return { duration: length / rate, sampleRate: rate, getChannelData: (i: number) => data[i] };
    },
    createGain: keep(),
    createBiquadFilter: keep(),
    createStereoPanner: keep(),
    createDynamicsCompressor: keep(),
    createConvolver: keep(),
    createDelay: keep(),
    createOscillator: keep(oscillators),
    createBufferSource: keep(noises),
  };
  /** Whether a node is heard by a way that only goes through nodes that are `open`. */
  const reaches = (node: FakeNode, open: (node: FakeNode) => boolean = () => true) => {
    // An echo leads back into itself.
    const been = new Set<FakeNode>();
    const go = (at: FakeNode): boolean => {
      if (at === destination) return true;
      if (been.has(at) || !open(at)) return false;
      been.add(at);
      return at.to.some((next) => next instanceof FakeNode && go(next));
    };
    return go(node);
  };
  return { context, oscillators, noises, reaches };
}
