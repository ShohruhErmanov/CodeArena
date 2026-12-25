/**
 * The sound of the traffic, made in the browser like the player's car (vehicles/audio/carSound.ts): no recording is
 * used. A few voices follow the nearest cars, one quiet murmur stands for all the others, and short tones for a horn and
 * for the green light of a crossing.
 */
export interface NearCar {
  /** Metres to the listener, and where it is: -1 left, 1 right. */
  distance: number;
  pan: number;
  speed: number;
  /** Speeding up, 0 to 1. */
  effort: number;
}

const LOUDNESS = 0.2;
/** Cars farther away belong to the murmur. */
export const HEARD_WITHIN = 42;

interface Voice {
  engine: OscillatorNode;
  engineGain: GainNode;
  tyreFilter: BiquadFilterNode;
  tyreGain: GainNode;
  pan: StereoPannerNode;
}

export class TrafficSound {
  private readonly master: GainNode;
  private readonly noise: AudioBuffer;
  private readonly voices: Voice[];
  private readonly murmur: GainNode;
  private readonly sources: AudioScheduledSourceNode[] = [];

  constructor(
    private readonly context: AudioContext,
    voices: number,
  ) {
    this.master = context.createGain();
    this.master.gain.value = 0;
    this.master.connect(context.destination);
    const samples = context.sampleRate * 2;
    this.noise = context.createBuffer(1, samples, context.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < samples; i += 1) data[i] = Math.random() * 2 - 1;
    this.voices = Array.from({ length: voices }, () => this.voice());
    const low = context.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 170;
    this.murmur = this.quiet(this.master);
    this.loop().connect(low).connect(this.murmur);
  }

  private quiet(to: AudioNode): GainNode {
    const gain = this.context.createGain();
    gain.gain.value = 0;
    gain.connect(to);
    return gain;
  }

  private loop(): AudioBufferSourceNode {
    const source = this.context.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    source.start(0, Math.random() * 2);
    this.sources.push(source);
    return source;
  }

  private voice(): Voice {
    const { context } = this;
    const pan = context.createStereoPanner();
    pan.connect(this.master);
    const engine = context.createOscillator();
    engine.type = "sawtooth";
    engine.frequency.value = 45;
    const dull = context.createBiquadFilter();
    dull.type = "lowpass";
    dull.frequency.value = 260;
    const engineGain = this.quiet(pan);
    engine.connect(dull).connect(engineGain);
    engine.start();
    this.sources.push(engine);
    const tyreFilter = context.createBiquadFilter();
    tyreFilter.type = "bandpass";
    tyreFilter.frequency.value = 700;
    tyreFilter.Q.value = 0.5;
    const tyreGain = this.quiet(pan);
    this.loop().connect(tyreFilter).connect(tyreGain);
    return { engine, engineGain, tyreFilter, tyreGain, pan };
  }

  private glide(parameter: AudioParam, value: number, seconds = 0.12): void {
    parameter.setTargetAtTime(value, this.context.currentTime, seconds);
  }

  /** `near`: the nearest cars, nearest first. `others`: how many more there are around. */
  update(near: readonly NearCar[], others: number, on: boolean): void {
    this.glide(this.master.gain, on ? LOUDNESS : 0, 0.2);
    this.voices.forEach((voice, i) => {
      const car = near[i];
      const level = car ? Math.max(0, 1 - car.distance / HEARD_WITHIN) ** 2 : 0;
      if (car) {
        this.glide(voice.engine.frequency, 38 + car.speed * 4.2 + car.effort * 16);
        this.glide(voice.tyreFilter.frequency, 380 + car.speed * 70);
        this.glide(voice.pan.pan, Math.max(-0.85, Math.min(0.85, car.pan)));
      }
      this.glide(voice.engineGain.gain, level * (0.1 + (car?.effort ?? 0) * 0.2));
      this.glide(voice.tyreGain.gain, level * Math.min(1, (car?.speed ?? 0) / 11) * 0.7);
    });
    this.glide(this.murmur.gain, Math.min(1, others / 24) * 0.55, 0.8);
  }

  private tone(hz: number, seconds: number, level: number, pan: number, type: OscillatorType): void {
    const { context } = this;
    const at = context.currentTime;
    const note = context.createOscillator();
    note.type = type;
    note.frequency.value = hz;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + 0.012);
    gain.gain.setValueAtTime(level, at + seconds * 0.8);
    gain.gain.linearRampToValueAtTime(0, at + seconds);
    const place = context.createStereoPanner();
    place.pan.value = Math.max(-0.85, Math.min(0.85, pan));
    note.connect(gain).connect(place).connect(this.master);
    note.start(at);
    note.stop(at + seconds + 0.02);
  }

  horn(distance: number, pan: number): void {
    const level = 0.32 * Math.max(0, 1 - distance / 60);
    if (level <= 0) return;
    for (const hz of [405, 508]) this.tone(hz, 0.34, level, pan, "square");
  }

  /** The tick of a pedestrian light at green, faster while it flashes. */
  tick(distance: number, pan: number): void {
    this.tone(880, 0.035, 0.22 * Math.max(0, 1 - distance / 14), pan, "square");
  }

  wake(): void {
    if (this.context.state === "suspended") void this.context.resume().catch(() => undefined);
  }

  rest(): void {
    if (this.context.state === "running") void this.context.suspend().catch(() => undefined);
  }

  dispose(): void {
    for (const source of this.sources) source.stop();
    void this.context.close().catch(() => undefined);
  }
}

export function createTrafficSound(voices: number): TrafficSound | null {
  if (typeof AudioContext === "undefined") return null;
  try {
    return new TrafficSound(new AudioContext(), voices);
  } catch {
    return null; // no sound device
  }
}
