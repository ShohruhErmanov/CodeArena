import { audioContext, restAudio, wakeAudio } from "@/lib/audioOutput";
import type { CarMix } from "./mix";

/**
 * The car's sound, made in the browser with Web Audio. The engine is three notes with the harmonics of its own number of
 * cylinders, for low, middle and high speed, that hand over to each other, with the breath of intake and exhaust beating in
 * time; tyres, water, stones, wind, pads and squeal are filtered noise. No recording is used, because the project owns no
 * licensed ones; docs/vehicles/VEHICLE_AUDIO_DESIGN.md describes every layer. The number of nodes is fixed.
 */
export type OneShot = "doorOpen" | "doorClose" | "start" | "shift" | "impact" | "tickOn" | "tickOff";

const LOUDNESS = 0.32;

type Character = "low" | "mid" | "high";
const CHARACTERS = ["low", "mid", "high"] as const;
/** How fast the overtones die away, and the share of the notes between the firing beats: an engine is rough when slow. */
const TIMBRE: Record<Character, { fall: number; rough: number }> = { low: { fall: 1.45, rough: 0.3 }, mid: { fall: 1.1, rough: 0.16 }, high: { fall: 0.85, rough: 0.08 } };

/** Overtones of one engine cycle: strong where the cylinders fire, weak between. Eight cylinders in a V also beat at half. */
export function harmonics(cylinders: number, character: Character): Float32Array {
  const { fall, rough } = TIMBRE[character];
  const parts = new Float32Array(65);
  for (let n = 1; n < parts.length; n += 1) {
    const beat = n / cylinders;
    const share = Number.isInteger(beat) ? 1 : cylinders >= 8 && Number.isInteger(beat * 2) ? 0.55 : Number.isInteger(beat * 2) ? rough * 1.4 : rough * 0.4;
    parts[n] = share / Math.max(0.5, beat) ** fall;
  }
  return parts;
}

interface Noise {
  filter: BiquadFilterNode;
  gain: GainNode;
}

export class CarSound {
  private readonly context: BaseAudioContext;
  private readonly master: GainNode;
  private readonly cabin: BiquadFilterNode;
  private readonly noise: AudioBuffer;
  private readonly engine: { notes: Record<Character, { voice: OscillatorNode; share: GainNode }>; beat: OscillatorNode; filter: BiquadFilterNode; gain: GainNode; breath: GainNode };
  private readonly road: Noise;
  private readonly hiss: Noise;
  private readonly crunch: Noise;
  private readonly wind: Noise;
  private readonly brake: Noise;
  private readonly howl: readonly Noise[];
  private readonly squeal: GainNode;
  private readonly chatter: GainNode;
  private readonly horn: GainNode;
  private readonly sources: AudioScheduledSourceNode[] = [];
  private cylinders = 0;

  constructor(context: BaseAudioContext) {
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

    // Engine: one note per character, all at the speed of the engine's cycle.
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 0.7;
    const gain = this.quiet(this.cabin);
    filter.connect(gain);
    const note = () => {
      const voice = context.createOscillator();
      const share = this.quiet(filter);
      voice.connect(share);
      return { voice: this.run(voice), share };
    };
    // Intake and exhaust: noise that swells with every ignition.
    const breath = this.quiet(this.cabin);
    const pulse = context.createGain();
    pulse.gain.value = 0.5;
    const beat = context.createOscillator();
    const depth = context.createGain();
    depth.gain.value = 0.5;
    beat.connect(depth).connect(pulse.gain);
    const throat = context.createBiquadFilter();
    throat.type = "bandpass";
    throat.frequency.value = 420;
    throat.Q.value = 0.6;
    this.loop().connect(throat).connect(pulse).connect(breath);
    this.engine = { notes: { low: note(), mid: note(), high: note() }, beat: this.run(beat), filter, gain, breath };

    this.road = this.rush("lowpass", 300, 0.7);
    this.hiss = this.rush("highpass", 3200, 0.5);
    this.crunch = this.rush("bandpass", 1250, 0.8);
    this.wind = this.rush("bandpass", 520, 0.5);
    this.brake = this.rush("bandpass", 2400, 1.6);

    // Rubber howls at two pitches at once.
    this.squeal = this.quiet(this.cabin);
    this.howl = [1, 1.52].map((_, i) => this.rush("bandpass", 1200, i === 0 ? 16 : 11, this.squeal, i === 0 ? 1 : 0.55));
    // The valves of the anti-lock system open and close about twelve times a second.
    this.chatter = this.quiet(this.cabin);
    const valve = context.createOscillator();
    valve.type = "square";
    valve.frequency.value = 12;
    const dull = context.createBiquadFilter();
    dull.type = "lowpass";
    dull.frequency.value = 160;
    valve.connect(dull).connect(this.chatter);
    this.run(valve);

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

  private rush(type: BiquadFilterType, hz: number, q: number, to: AudioNode = this.cabin, level = 0): Noise {
    const filter = this.context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = hz;
    filter.Q.value = q;
    const gain = this.quiet(to);
    gain.gain.value = level;
    this.loop().connect(filter).connect(gain);
    return { filter, gain };
  }

  /** Gives the engine the voice of its cylinders; called when another car is driven. */
  private tune(cylinders: number): void {
    this.cylinders = cylinders;
    for (const character of CHARACTERS) {
      const parts = harmonics(cylinders, character);
      this.engine.notes[character].voice.setPeriodicWave(this.context.createPeriodicWave(new Float32Array(parts.length), parts));
    }
  }

  private glide(parameter: AudioParam, value: number, seconds = 0.05): void {
    parameter.setTargetAtTime(value, this.context.currentTime, seconds);
  }

  /** Called about 60 times a second while a car is in use. `inside`: heard from the cabin, so duller. `near`: 1 beside the car, less farther off. */
  update(mix: CarMix, cylinders: number, inside: boolean, near: number, on: boolean): void {
    if (cylinders !== this.cylinders) this.tune(cylinders);
    const { notes, beat, filter, gain, breath } = this.engine;
    this.glide(this.master.gain, on ? LOUDNESS * near : 0, 0.08);
    this.glide(this.cabin.frequency, inside ? 1300 : 12000, 0.15);
    for (const character of CHARACTERS) {
      this.glide(notes[character].voice.frequency, mix.cycleHz, 0.03);
      this.glide(notes[character].share.gain, mix[character], 0.06);
    }
    this.glide(beat.frequency, mix.cycleHz * cylinders, 0.03);
    this.glide(filter.frequency, mix.brightness);
    this.glide(gain.gain, mix.engine * 0.8);
    this.glide(breath.gain, mix.breath * 0.4);
    this.glide(this.road.filter.frequency, mix.roadHz);
    this.glide(this.road.gain.gain, mix.road * 0.5);
    this.glide(this.hiss.gain.gain, mix.hiss * 0.16, 0.1);
    this.glide(this.crunch.gain.gain, mix.crunch * 0.4, 0.08);
    this.glide(this.wind.gain.gain, mix.wind * 0.45, 0.2);
    this.glide(this.brake.gain.gain, mix.brake * 0.05, 0.06);
    this.howl.forEach((voice, i) => this.glide(voice.filter.frequency, mix.squealHz * (i === 0 ? 1 : 1.52), 0.08));
    this.glide(this.squeal.gain, mix.squeal * 1.3, 0.05);
    this.glide(this.chatter.gain, mix.abs ? 0.16 : 0, 0.02);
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
    } else if (shot === "shift") {
      burst(190, 1.2, 0.5, 0.06);
    } else if (shot === "impact") {
      burst(140, 0.7, 3, 0.3);
      burst(2200, 1.2, 0.8, 0.12);
    } else {
      burst(shot === "tickOn" ? 2600 : 2000, 9, 0.5, 0.025);
    }
  }

  wake(): void {
    wakeAudio(this);
  }

  /** Nothing is computed while no car is in use. */
  rest(): void {
    restAudio(this);
  }

  dispose(): void {
    for (const source of this.sources) source.stop();
    this.master.disconnect();
    restAudio(this);
  }
}

export function createCarSound(): CarSound | null {
  const context = audioContext();
  return context && new CarSound(context); // without a sound device the car drives silently
}
