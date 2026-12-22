import type { Settings } from "@/lib/settings";

const LEVELS = { off: 0, low: 0.35, high: 1 } as const;

export class SetSound {
  private context: AudioContext | null = null;
  private output: GainNode | null = null;
  private noise: AudioBuffer | null = null;

  setVolume(volume: Settings["volume"]) {
    if (volume !== "off" && !this.context) this.start();
    if (!this.context || !this.output) return;
    if (this.context.state === "suspended") void this.context.resume().catch(() => {});
    this.output.gain.setTargetAtTime(LEVELS[volume], this.context.currentTime, 0.05);
  }

  private start() {
    const context = new AudioContext();
    this.context = context;
    this.output = context.createGain();
    this.output.gain.value = 0;
    this.output.connect(context.destination);

    this.noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    const hum = context.createOscillator();
    const humFilter = context.createBiquadFilter();
    const humGain = context.createGain();
    hum.type = "sawtooth";
    hum.frequency.value = 60;
    humFilter.type = "lowpass";
    humFilter.frequency.value = 180;
    humGain.gain.value = 0.035;
    hum.connect(humFilter).connect(humGain).connect(this.output);
    hum.start();
  }

  private envelope(peak: number, seconds: number): GainNode | null {
    if (!this.context || !this.output) return null;
    const gain = this.context.createGain();
    const now = this.context.currentTime;
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    gain.connect(this.output);
    return gain;
  }

  private hiss(peak: number, seconds: number, frequency: number) {
    const gain = this.envelope(peak, seconds);
    if (!gain || !this.context) return;
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    source.buffer = this.noise;
    filter.type = "bandpass";
    filter.frequency.value = frequency;
    filter.Q.value = 0.6;
    source.connect(filter).connect(gain);
    source.start();
    source.stop(this.context.currentTime + seconds);
  }

  private tone(type: OscillatorType, from: number, to: number, peak: number, seconds: number) {
    const gain = this.envelope(peak, seconds);
    if (!gain || !this.context) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, now);
    oscillator.frequency.exponentialRampToValueAtTime(to, now + seconds);
    oscillator.connect(gain);
    oscillator.start();
    oscillator.stop(now + seconds);
  }

  channel() {
    this.tone("triangle", 160, 60, 0.3, 0.06);
    this.hiss(0.32, 0.42, 3200);
  }

  click() {
    this.tone("square", 220, 90, 0.08, 0.03);
  }

  degauss() {
    this.tone("sine", 90, 38, 0.7, 0.5);
    this.tone("sawtooth", 120, 118, 0.16, 1.2);
  }

  power(on: boolean) {
    this.tone("sine", on ? 70 : 110, on ? 140 : 32, 0.5, 0.35);
    this.hiss(0.12, 0.25, 5000);
  }
}
