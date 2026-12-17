/**
 * Polyphonic Web Audio synthesizer for classic Christmas carols,
 * warm harmonic chords, subtle winter breeze ambience, and interactive chimes.
 */

const CAROLS = [
  {
    id: 'wish',
    title: 'We Wish You a Merry Christmas',
    short: 'Merry Christmas',
    tempoMs: 360,
    // [melodyFreq, beats, chordFreqs | null]
    score: [
      [392.0, 1, [261.63, 329.63]],
      [523.25, 1, [261.63, 329.63, 392.0]],
      [523.25, 0.5, null], [587.33, 0.5, null], [523.25, 0.5, null], [493.88, 0.5, null],
      [440.0, 1, [220.0, 261.63, 329.63]], [440.0, 1, null], [440.0, 1, null],
      [587.33, 1, [293.66, 349.23, 440.0]],
      [587.33, 0.5, null], [659.25, 0.5, null], [587.33, 0.5, null], [523.25, 0.5, null],
      [493.88, 1, [246.94, 293.66, 392.0]], [392.0, 1, null], [392.0, 1, null],
      [659.25, 1, [261.63, 329.63, 392.0]],
      [659.25, 0.5, null], [698.46, 0.5, null], [659.25, 0.5, null], [587.33, 0.5, null],
      [523.25, 1, [220.0, 261.63, 329.63]], [440.0, 1, null],
      [392.0, 0.5, [196.0, 246.94]], [392.0, 0.5, null],
      [440.0, 1, [220.0, 261.63]], [587.33, 1, [293.66, 349.23]],
      [493.88, 1, [246.94, 392.0]], [523.25, 2.5, [261.63, 329.63, 392.0]],
    ],
  },
  {
    id: 'silent',
    title: 'Silent Night',
    short: 'Silent Night',
    tempoMs: 460,
    score: [
      [392.0, 1.5, [261.63, 329.63]], [440.0, 0.5, null], [392.0, 1, null], [329.63, 3, [261.63, 329.63]],
      [392.0, 1.5, [261.63, 329.63]], [440.0, 0.5, null], [392.0, 1, null], [329.63, 3, [261.63, 329.63]],
      [587.33, 2, [246.94, 293.66, 392.0]], [587.33, 1, null], [493.88, 3, [246.94, 293.66]],
      [523.25, 2, [261.63, 329.63, 392.0]], [523.25, 1, null], [392.0, 3, [261.63, 329.63]],
      [440.0, 2, [220.0, 261.63, 349.23]], [440.0, 1, null],
      [523.25, 1.5, [261.63, 349.23]], [493.88, 0.5, null], [440.0, 1, null],
      [392.0, 1.5, [261.63, 329.63]], [440.0, 0.5, null], [392.0, 1, null], [329.63, 3, [261.63, 329.63]],
      [587.33, 2, [246.94, 293.66]], [587.33, 1, null],
      [698.46, 1.5, [246.94, 293.66, 392.0]], [587.33, 0.5, null], [493.88, 1, null],
      [523.25, 3, [261.63, 329.63, 392.0]], [659.25, 3, [261.63, 329.63]],
      [523.25, 1.5, [196.0, 261.63]], [392.0, 0.5, null], [329.63, 1, null],
      [392.0, 1.5, [196.0, 246.94]], [349.23, 0.5, null], [293.66, 1, null],
      [261.63, 4, [196.0, 261.63, 329.63]],
    ],
  },
  {
    id: 'jingle',
    title: 'Jingle Bells',
    short: 'Jingle Bells',
    tempoMs: 320,
    score: [
      [659.25, 1, [261.63, 329.63, 392.0]], [659.25, 1, null], [659.25, 2, null],
      [659.25, 1, [261.63, 329.63, 392.0]], [659.25, 1, null], [659.25, 2, null],
      [659.25, 1, [261.63, 329.63]], [783.99, 1, null], [523.25, 1.5, null], [587.33, 0.5, null],
      [659.25, 4, [261.63, 329.63, 392.0]],
      [698.46, 1, [220.0, 261.63, 349.23]], [698.46, 1, null], [698.46, 1.5, null], [698.46, 0.5, null],
      [698.46, 1, [261.63, 329.63]], [659.25, 1, null], [659.25, 1, null], [659.25, 0.5, null], [659.25, 0.5, null],
      [659.25, 1, [293.66, 392.0]], [587.33, 1, null], [587.33, 1, null], [659.25, 1, null],
      [587.33, 2, [246.94, 293.66]], [783.99, 2, null],
      [659.25, 1, [261.63, 329.63]], [659.25, 1, null], [659.25, 2, null],
      [659.25, 1, [261.63, 329.63]], [659.25, 1, null], [659.25, 2, null],
      [659.25, 1, [261.63, 329.63]], [783.99, 1, null], [523.25, 1.5, null], [587.33, 0.5, null],
      [659.25, 4, [261.63, 329.63, 392.0]],
      [698.46, 1, [220.0, 261.63, 349.23]], [698.46, 1, null], [698.46, 1.5, null], [698.46, 0.5, null],
      [698.46, 1, [196.0, 246.94]], [659.25, 1, null], [659.25, 1, null], [659.25, 0.5, null], [659.25, 0.5, null],
      [783.99, 1, [196.0, 246.94, 293.66]], [783.99, 1, null], [698.46, 1, null], [587.33, 1, null],
      [523.25, 4, [261.63, 329.63, 392.0]],
    ],
  },
];

export class ChristmasAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.windGain = null;
    this.playing = false;
    this.carolIndex = 0;
    this.step = 0;
    this.timer = null;
  }

  get currentCarol() {
    return CAROLS[this.carolIndex];
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);
      this.setupWinterWind();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return true;
  }

  setupWinterWind() {
    // Filtered pink-ish noise for ultra-gentle winter breeze when music is on
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 0.8;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 1.4;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;

    noise.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    noise.start();
  }

  playTone(freq, duration, volume, type = 'sine', withHarmonic = true) {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.05);

    if (withHarmonic) {
      const over = this.ctx.createOscillator();
      const overGain = this.ctx.createGain();
      over.type = 'triangle';
      over.frequency.setValueAtTime(freq * 2, now);
      overGain.gain.setValueAtTime(0.0001, now);
      overGain.gain.exponentialRampToValueAtTime(volume * 0.22, now + 0.015);
      overGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.7);
      over.connect(overGain);
      overGain.connect(this.masterGain);
      over.start(now);
      over.stop(now + duration + 0.05);
    }
  }

  chime(freq, duration = 0.85, volume = 0.08) {
    this.playTone(freq, duration, volume, 'sine', true);
  }

  playChord(freqs, duration = 1.6) {
    freqs.forEach((f) => {
      this.playTone(f, duration, 0.022, 'sine', false);
    });
  }

  toggle() {
    if (this.playing) {
      this.stop();
      return false;
    }
    if (!this.ensureContext()) return false;
    this.playing = true;
    if (this.windGain) {
      this.windGain.gain.setTargetAtTime(0.028, this.ctx.currentTime, 0.6);
    }
    this.playStep();
    return true;
  }

  stop() {
    this.playing = false;
    clearTimeout(this.timer);
    if (this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.4);
    }
  }

  cycleCarol() {
    this.carolIndex = (this.carolIndex + 1) % CAROLS.length;
    this.step = 0;
    if (this.playing) {
      clearTimeout(this.timer);
      this.playStep();
    }
    return this.currentCarol;
  }

  playStep() {
    if (!this.playing) return;
    const carol = this.currentCarol;
    const [freq, beats, chord] = carol.score[this.step];
    const dur = Math.min(2.1, beats * 0.62);

    this.chime(freq, dur, 0.06);
    if (chord) {
      this.playChord(chord, Math.max(1.2, beats * 0.95));
    }

    this.step = (this.step + 1) % carol.score.length;
    this.timer = window.setTimeout(() => this.playStep(), beats * carol.tempoMs);
  }
}
