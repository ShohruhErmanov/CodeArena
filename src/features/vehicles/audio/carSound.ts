import type { CarMix } from "./mix";

/**
 * The car's sound, made in the browser with Web Audio: an engine note from oscillators, tyres, wind and squeal from
 * filtered noise, and short synthetic door, indicator and impact sounds. No recording is used, because the project owns no
 * licensed ones; docs/vehicles/VEHICLE_ARCHITECTURE.md lists what could replace them. `CarSound` is the only place to change.
 */
export type OneShot = "doorOpen" | "doorClose" | "start" | "impact" | "tickOn" | "tickOff";

const LOUDNESS = 0.32;

export class CarSound {
  private readonly context: AudioContext;
  private readonly master: GainNode;
  private readonly cabin: BiquadFilterNode;
  private readonly noise: AudioBuffer;
  private readonly engine: { voices: OscillatorNode[]; ratios: number[]; filter: BiquadFilterNode; gain: GainNode };
  private readonly road: { filter: BiquadFilterNode; gain: GainNode };
  private readonly squeal: GainNode;
  private readonly horn: GainNode;
  private readonly sources: AudioScheduledSourceNode[] = [];

  constructor(context: AudioContext) {
    this.context = context;
    this.master = context.createGain();
    this.master.gain.value = 0;
    this.cabin = context.createBiquadFilter();
    this.cabin.type = "lowpass";
    this.cabin.frequency.value = 12000;
    this.cabin.connect(this.master).connect(context.destination);

    const samples = context.sampleRate * 2;
    this.noise = context.createBuffer(1, samples, context.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < samples; i += 1) data[i] = Math.random() * 2 - 1;

    // Engine: the firing note, half of it (the uneven beat of real engines) and an octave above, slightly detuned.
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 0.8;
    const gain = this.quiet(this.cabin);
    filter.connect(gain);
    const ratios = [1, 0.5, 2.01];
    const voices = ([["sawtooth", 0.5], ["triangle", 0.7], ["sawtooth", 0.16]] as const).map(([type, level], i) => {
      const voice = context.createOscillator();
      voice.type = type;
      voice.frequency.value = 20 * ratios[i]!;
      const share = context.createGain();
      share.gain.value = level;
      voice.connect(share).connect(filter);
      return this.run(voice);
    });
    this.engine = { voices, ratios, filter, gain };

    const roadFilter = context.createBiquadFilter();
    roadFilter.type = "lowpass";
    roadFilter.frequency.value = 300;
    const roadGain = this.quiet(this.cabin);
    this.loop().connect(roadFilter).connect(roadGain);
    this.road = { filter: roadFilter, gain: roadGain };

    const whine = context.createBiquadFilter();
    whine.type = "bandpass";
    whine.frequency.value = 1500;
    whine.Q.value = 7;
    this.squeal = this.quiet(this.cabin);
    this.loop().connect(whine).connect(this.squeal);

    // Two notes a major third apart, as car horns are tuned.
    this.horn = this.quiet(this.cabin);
    for (const hz of [415, 522]) {
      const note = context.createOscillator();
      note.type = "square";
      note.frequency.value = hz;
      note.connect(this.horn);
      this.run(note);
    }
  }

  private quiet(to: AudioNode): GainNode {
    const gain = this.context.createGain();
    gain.gain.value = 0;
    gain.connect(to);
    return gain;
  }

  private run<T extends AudioScheduledSourceNode>(source: T): T {
    source.start();
    this.sources.push(source);
    return source;
  }

  private loop(): AudioBufferSourceNode {
    const source = this.context.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    return this.run(source);
  }

  private glide(parameter: AudioParam, value: number, seconds = 0.05): void {
    parameter.setTargetAtTime(value, this.context.currentTime, seconds);
  }

  /** Called about 60 times a second while a car is in use. `inside`: heard from the cabin, so duller. */
  update(mix: CarMix, inside: boolean, on: boolean): void {
    this.glide(this.master.gain, on ? LOUDNESS : 0, 0.08);
    this.glide(this.cabin.frequency, inside ? 1400 : 12000, 0.15);
    this.engine.voices.forEach((voice, i) => this.glide(voice.frequency, mix.engineHz * this.engine.ratios[i]!, 0.03));
    this.glide(this.engine.filter.frequency, mix.brightness);
    this.glide(this.engine.gain.gain, mix.engine * 0.7);
    this.glide(this.road.filter.frequency, 250 + mix.road * 900);
    this.glide(this.road.gain.gain, mix.road * 0.45);
    this.glide(this.squeal.gain, mix.squeal * 0.5, 0.06);
    this.glide(this.horn.gain, mix.horn ? 0.22 : 0, 0.01);
  }

  play(shot: OneShot, strength = 1): void {
    const burst = (hz: number, q: number, level: number, length: number, delay = 0) => {
      const { context } = this;
      const at = context.currentTime + delay;
      const source = context.createBufferSource();
      source.buffer = this.noise;
      const filter = context.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = hz;
      filter.Q.value = q;
      const gain = context.createGain();
      gain.gain.setValueAtTime(level * strength, at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
      source.connect(filter).connect(gain).connect(this.cabin);
      source.start(at, Math.random(), length + 0.02);
    };
    if (shot === "doorOpen") {
      burst(1900, 3, 0.8, 0.04);
      burst(500, 1.5, 0.5, 0.09, 0.05);
    } else if (shot === "doorClose") {
      burst(110, 0.9, 2.6, 0.22);
      burst(1300, 2, 0.6, 0.05, 0.015);
    } else if (shot === "start") {
      for (let i = 0; i < 5; i += 1) burst(260 + i * 14, 2.5, 0.7, 0.07, i * 0.085);
    } else if (shot === "impact") {
      burst(140, 0.7, 3, 0.3);
      burst(2200, 1.2, 0.8, 0.12);
    } else {
      burst(shot === "tickOn" ? 2600 : 2000, 9, 0.5, 0.025);
    }
  }

  wake(): void {
    if (this.context.state === "suspended") void this.context.resume().catch(() => undefined);
  }

  /** Nothing is computed while no car is in use. */
  rest(): void {
    if (this.context.state === "running") void this.context.suspend().catch(() => undefined);
  }

  dispose(): void {
    for (const source of this.sources) source.stop();
    void this.context.close().catch(() => undefined);
  }
}

export function createCarSound(): CarSound | null {
  if (typeof AudioContext === "undefined") return null;
  try {
    return new CarSound(new AudioContext());
  } catch {
    return null; // no sound device: the car drives silently
  }
}
