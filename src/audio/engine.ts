import type { SynthConfig, Track } from '../types';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function degreeToMidi(root: number, scale: number[], degree: number): number {
  const len = scale.length;
  const octaveOffset = Math.floor(degree / len);
  const idx = ((degree % len) + len) % len;
  return root + octaveOffset * 12 + scale[idx];
}

export class KasetAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private audioEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;

  private currentTrack: Track | null = null;
  private isPlaying = false;
  private isMuted = false;
  private volume = 0.72;

  private position = 0; // seconds
  private duration = 180;
  private startedAtCtxTime = 0;
  private schedulerId: number | null = null;
  private nextStepTime = 0;
  private stepIndex = 0;
  private rafId: number | null = null;

  private onProgress: (time: number, duration: number) => void;
  private onEnded: () => void;

  constructor(
    onProgress: (time: number, duration: number) => void,
    onEnded: () => void
  ) {
    this.onProgress = onProgress;
    this.onEnded = onEnded;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : this.volume;

      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 1800;
      this.filter.Q.value = 0.65;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.82;

      this.filter.connect(this.masterGain);
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      // Build reusable soft noise buffer for hi-hats & vinyl crackle
      const sr = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sr * 1.5, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private ensureAudioEl(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioEl) {
      const el = new Audio();
      el.crossOrigin = 'anonymous';
      el.preload = 'metadata';
      el.addEventListener('ended', () => {
        if (this.currentTrack?.isLocal) {
          this.isPlaying = false;
          this.stopLoops();
          this.onEnded();
        }
      });
      this.audioEl = el;
    }
    const ctx = this.ensureContext();
    if (ctx && this.masterGain && !this.mediaSource) {
      try {
        this.mediaSource = ctx.createMediaElementSource(this.audioEl);
        this.mediaSource.connect(this.masterGain);
      } catch {
        // Fallback if already attached
      }
    }
    return this.audioEl;
  }

  getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  setVolume(vol: number, muted: boolean): void {
    this.volume = Math.max(0, Math.min(1, vol));
    this.isMuted = muted;
    const effective = muted ? 0 : this.volume;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(effective, this.ctx.currentTime, 0.03);
    }
    if (this.audioEl && !this.mediaSource) {
      this.audioEl.volume = effective;
    }
  }

  loadAndPlay(track: Track, startAt = 0, playImmediately = true): void {
    this.stopLoops();
    this.currentTrack = track;
    this.duration = Math.max(1, track.duration);
    this.position = Math.max(0, Math.min(startAt, this.duration));
    this.isPlaying = playImmediately;

    // Stop any local audio element if switching away
    if (this.audioEl && (!track.audioUrl || !track.isLocal)) {
      this.audioEl.pause();
    }

    if (track.audioUrl && track.isLocal) {
      const el = this.ensureAudioEl();
      if (!el) return;
      if (el.src !== track.audioUrl) {
        el.src = track.audioUrl;
      }
      el.currentTime = this.position;
      this.setVolume(this.volume, this.isMuted);
      if (playImmediately) {
        el.play().catch(() => {
          this.isPlaying = false;
        });
        this.startProgressLoop();
      }
      this.onProgress(this.position, this.duration);
      return;
    }

    if (playImmediately) {
      const ctx = this.ensureContext();
      if (ctx && this.filter && track.synth) {
        this.filter.frequency.setTargetAtTime(track.synth.cutoff, ctx.currentTime, 0.08);
        this.startedAtCtxTime = ctx.currentTime - this.position;
        const stepSec = 60 / track.synth.bpm / 2;
        this.stepIndex = Math.floor(this.position / stepSec);
        this.nextStepTime = ctx.currentTime + 0.05;
        this.startScheduler(track.synth);
      }
      this.startProgressLoop();
    }
    this.onProgress(this.position, this.duration);
  }

  resume(): void {
    if (!this.currentTrack || this.isPlaying) return;
    this.isPlaying = true;
    if (this.currentTrack.audioUrl && this.currentTrack.isLocal) {
      const el = this.ensureAudioEl();
      if (el) {
        el.currentTime = this.position;
        el.play().catch(() => undefined);
      }
      this.startProgressLoop();
      return;
    }
    const ctx = this.ensureContext();
    if (ctx && this.currentTrack.synth && this.filter) {
      this.filter.frequency.setTargetAtTime(this.currentTrack.synth.cutoff, ctx.currentTime, 0.05);
      this.startedAtCtxTime = ctx.currentTime - this.position;
      const stepSec = 60 / this.currentTrack.synth.bpm / 2;
      this.stepIndex = Math.floor(this.position / stepSec);
      this.nextStepTime = ctx.currentTime + 0.04;
      this.startScheduler(this.currentTrack.synth);
    }
    this.startProgressLoop();
  }

  pause(): void {
    if (!this.isPlaying) return;
    if (this.currentTrack?.audioUrl && this.currentTrack.isLocal && this.audioEl) {
      this.position = this.audioEl.currentTime;
      this.audioEl.pause();
    } else if (this.ctx) {
      this.position = Math.max(0, Math.min(this.duration, this.ctx.currentTime - this.startedAtCtxTime));
    }
    this.isPlaying = false;
    this.stopLoops();
    this.onProgress(this.position, this.duration);
  }

  seek(time: number): void {
    const clamped = Math.max(0, Math.min(time, this.duration));
    this.position = clamped;
    if (this.currentTrack?.audioUrl && this.currentTrack.isLocal && this.audioEl) {
      this.audioEl.currentTime = clamped;
    } else if (this.ctx && this.currentTrack?.synth) {
      this.startedAtCtxTime = this.ctx.currentTime - clamped;
      const stepSec = 60 / this.currentTrack.synth.bpm / 2;
      this.stepIndex = Math.floor(clamped / stepSec);
      this.nextStepTime = this.ctx.currentTime + 0.04;
    }
    this.onProgress(this.position, this.duration);
  }

  dispose(): void {
    this.stopLoops();
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.src = '';
    }
    if (this.ctx) {
      this.ctx.close().catch(() => undefined);
      this.ctx = null;
    }
  }

  private stopLoops(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private startProgressLoop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
    }
    const tick = () => {
      if (!this.isPlaying || !this.currentTrack) return;
      if (this.currentTrack.audioUrl && this.currentTrack.isLocal && this.audioEl) {
        this.position = this.audioEl.currentTime || 0;
        const dur = Number.isFinite(this.audioEl.duration) && this.audioEl.duration > 0
          ? this.audioEl.duration
          : this.duration;
        this.duration = dur;
        this.onProgress(this.position, this.duration);
      } else if (this.ctx) {
        this.position = Math.max(0, this.ctx.currentTime - this.startedAtCtxTime);
        if (this.position >= this.duration) {
          this.position = this.duration;
          this.isPlaying = false;
          this.stopLoops();
          this.onProgress(this.duration, this.duration);
          this.onEnded();
          return;
        }
        this.onProgress(this.position, this.duration);
      }
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private startScheduler(cfg: SynthConfig): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
    }
    const stepSec = 60 / cfg.bpm / 2; // eighth-note grid
    this.schedulerId = window.setInterval(() => {
      if (!this.ctx || !this.isPlaying) return;
      const ahead = 0.22;
      while (this.nextStepTime < this.ctx.currentTime + ahead) {
        const isOdd = this.stepIndex % 2 === 1;
        const swingOffset = isOdd ? stepSec * cfg.swing : 0;
        this.scheduleStep(cfg, this.stepIndex, this.nextStepTime + swingOffset, stepSec);
        this.nextStepTime += stepSec;
        this.stepIndex += 1;
      }
    }, 55);
  }

  private scheduleStep(cfg: SynthConfig, step: number, time: number, stepSec: number): void {
    if (!this.ctx || !this.filter) return;
    const barStep = step % 8; // 8 eighth-notes per bar
    const chordIdx = Math.floor(step / 8) % cfg.chordProgression.length;
    const melStep = step % cfg.melodyPattern.length;
    const bassStep = step % cfg.bassPattern.length;

    // 1. Pad / chord on beat 1 of each bar
    if (barStep === 0) {
      const chord = cfg.chordProgression[chordIdx];
      this.triggerChord(cfg, chord, time, stepSec * 8.2);
    }

    // 2. Warm sub / bass note
    const bassDeg = cfg.bassPattern[bassStep];
    if (bassDeg !== null && bassDeg !== undefined) {
      const midi = degreeToMidi(cfg.rootMidi - 12, cfg.scale, bassDeg);
      this.triggerBass(midi, time, stepSec * 2.1);
    }

    // 3. Soft melody voice
    const melDeg = cfg.melodyPattern[melStep];
    if (melDeg !== null && melDeg !== undefined) {
      const midi = degreeToMidi(cfg.rootMidi + 12, cfg.scale, melDeg);
      this.triggerMelody(cfg, midi, time, stepSec * 2.4);
    }

    // 4. Drums & texture
    this.triggerDrums(cfg, barStep, time);

    // 5. Optional gentle vinyl crackle grain
    if (cfg.vinylCrackle && Math.random() < 0.35) {
      this.triggerCrackle(time + Math.random() * stepSec * 0.8);
    }
  }

  private triggerChord(cfg: SynthConfig, degrees: number[], time: number, dur: number): void {
    if (!this.ctx || !this.filter) return;
    const oscType: OscillatorType = cfg.timbre === 'rhodes' ? 'sine' : cfg.timbre;
    degrees.forEach((deg, idx) => {
      if (!this.ctx || !this.filter) return;
      const midi = degreeToMidi(cfg.rootMidi, cfg.scale, deg);
      const freq = midiToFreq(midi);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = oscType;
      osc.frequency.setValueAtTime(freq, time);
      osc.detune.setValueAtTime((idx - 1.5) * 4, time);

      const peak = cfg.timbre === 'sawtooth' ? 0.042 : cfg.timbre === 'rhodes' ? 0.068 : 0.06;
      const attack = cfg.timbre === 'rhodes' ? 0.04 : 0.24;
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(peak, time + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      osc.connect(g);
      g.connect(this.filter);
      osc.start(time);
      osc.stop(time + dur + 0.05);

      // Gentle bell harmonic for Rhodes feel
      if (cfg.timbre === 'rhodes' && idx < 2) {
        const bell = this.ctx.createOscillator();
        const bg = this.ctx.createGain();
        bell.type = 'triangle';
        bell.frequency.setValueAtTime(freq * 2, time);
        bg.gain.setValueAtTime(0.0001, time);
        bg.gain.linearRampToValueAtTime(0.018, time + 0.015);
        bg.gain.exponentialRampToValueAtTime(0.0001, time + 0.7);
        bell.connect(bg);
        bg.connect(this.filter);
        bell.start(time);
        bell.stop(time + 0.75);
      }
    });
  }

  private triggerBass(midi: number, time: number, dur: number): void {
    if (!this.ctx || !this.filter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.18, time + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(g);
    g.connect(this.filter);
    osc.start(time);
    osc.stop(time + dur + 0.04);
  }

  private triggerMelody(cfg: SynthConfig, midi: number, time: number, dur: number): void {
    if (!this.ctx || !this.filter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = cfg.timbre === 'sawtooth' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    const peak = cfg.drumFeel === 'ambient' ? 0.06 : 0.085;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(g);
    g.connect(this.filter);
    osc.start(time);
    osc.stop(time + dur + 0.04);
  }

  private triggerDrums(cfg: SynthConfig, barStep: number, time: number): void {
    if (!this.ctx || !this.masterGain || cfg.drumFeel === 'ambient') return;

    // Kick
    const kickHit =
      cfg.drumFeel === 'pulse'
        ? barStep === 0 || barStep === 2 || barStep === 4 || barStep === 6
        : cfg.drumFeel === 'lofi'
          ? barStep === 0 || barStep === 5
          : barStep === 0 || barStep === 4;

    if (kickHit) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
      g.gain.setValueAtTime(cfg.drumFeel === 'pulse' ? 0.22 : 0.16, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + 0.25);
    }

    // Soft snare / rim
    const snareHit =
      (cfg.drumFeel === 'lofi' || cfg.drumFeel === 'groove' || cfg.drumFeel === 'pulse') &&
      (barStep === 2 || barStep === 6);

    if (snareHit && this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1400;
      bp.Q.value = 1.2;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(cfg.drumFeel === 'lofi' ? 0.045 : 0.055, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(time);
      src.stop(time + 0.11);
    }

    // Brushed hi-hat
    if (this.noiseBuffer && (cfg.drumFeel === 'groove' || barStep % 2 === 1 || cfg.drumFeel === 'lofi')) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 5200;
      const g = this.ctx.createGain();
      const vol = barStep % 2 === 1 ? 0.022 : 0.012;
      g.gain.setValueAtTime(vol, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.masterGain);
      src.start(time);
      src.stop(time + 0.06);
    }
  }

  private triggerCrackle(time: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3200;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.012, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.018);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.masterGain);
    src.start(time, Math.random() * 0.8, 0.025);
  }
}
