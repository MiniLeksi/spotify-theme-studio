// Sounds and easter eggs (I-008 U-05): a duck quack when a design is applied, and now-and-then silly surprises on other
// actions. Everything is synthesised with Web Audio from the little recipes below, so there are no sound files, downloads
// or licences. Rules (owner's brief): quiet, shorter than 1.5 s, nothing before the first click, and one switch mutes all.

/** One tone: a wave that glides from one pitch to another, shaped by a short attack and a fade. */
export interface Note {
  wave: 'sine' | 'square' | 'sawtooth' | 'triangle';
  /** Start and end pitch in Hz. */
  from: number;
  to: number;
  /** When it starts (seconds after the sound starts) and how long it lasts. */
  at: number;
  dur: number;
  /** Loudest point (0..1, before the master volume). */
  peak: number;
  /** An optional filter that gives a voice-like or bubbly colour. */
  filter?: { type: BiquadFilterType; freq: number; q: number };
}

export interface Sound {
  /** What the owner would call it (docs and tests). */
  label: string;
  notes: readonly Note[];
}

/** The longest any sound may be, in seconds (owner's rule, I-008 U-05). */
export const MAX_SOUND_SECONDS = 1.5;
/** Master volume: quiet by default. */
const MASTER = 0.35;

export const SOUNDS = {
  quack: {
    label: 'Duck quack',
    notes: [
      {
        wave: 'sawtooth',
        from: 640,
        to: 360,
        at: 0,
        dur: 0.13,
        peak: 0.22,
        filter: { type: 'bandpass', freq: 1300, q: 3 },
      },
      {
        wave: 'sawtooth',
        from: 600,
        to: 300,
        at: 0.16,
        dur: 0.17,
        peak: 0.2,
        filter: { type: 'bandpass', freq: 1100, q: 3 },
      },
    ],
  },
  boing: {
    label: 'Cartoon boing',
    notes: [
      { wave: 'sine', from: 140, to: 560, at: 0, dur: 0.5, peak: 0.22 },
      { wave: 'sine', from: 560, to: 180, at: 0.5, dur: 0.35, peak: 0.15 },
    ],
  },
  whistle: {
    label: 'Slide whistle',
    notes: [{ wave: 'sine', from: 300, to: 1500, at: 0, dur: 0.6, peak: 0.16 }],
  },
  pop: {
    label: 'Bubble pop',
    notes: [{ wave: 'sine', from: 900, to: 220, at: 0, dur: 0.09, peak: 0.25 }],
  },
  trombone: {
    label: 'Sad trombone',
    notes: [
      {
        wave: 'sawtooth',
        from: 233,
        to: 220,
        at: 0,
        dur: 0.28,
        peak: 0.12,
        filter: { type: 'lowpass', freq: 900, q: 1 },
      },
      {
        wave: 'sawtooth',
        from: 220,
        to: 207,
        at: 0.3,
        dur: 0.28,
        peak: 0.12,
        filter: { type: 'lowpass', freq: 900, q: 1 },
      },
      {
        wave: 'sawtooth',
        from: 207,
        to: 185,
        at: 0.6,
        dur: 0.6,
        peak: 0.12,
        filter: { type: 'lowpass', freq: 900, q: 1 },
      },
    ],
  },
  squeak: {
    label: 'Rubber squeak',
    notes: [
      { wave: 'square', from: 1400, to: 2300, at: 0, dur: 0.12, peak: 0.08 },
      { wave: 'square', from: 2300, to: 1700, at: 0.12, dur: 0.1, peak: 0.08 },
    ],
  },
  chime: {
    label: 'Magic chime',
    notes: [
      { wave: 'triangle', from: 880, to: 880, at: 0, dur: 0.25, peak: 0.16 },
      { wave: 'triangle', from: 1175, to: 1175, at: 0.12, dur: 0.25, peak: 0.16 },
      { wave: 'triangle', from: 1760, to: 1760, at: 0.24, dur: 0.5, peak: 0.16 },
    ],
  },
} as const satisfies Record<string, Sound>;

export type SoundId = keyof typeof SOUNDS;

/** How long a sound lasts in seconds (its last note's end). */
export function soundSeconds(sound: Sound): number {
  return Math.max(...sound.notes.map((n) => n.at + n.dur));
}

/** Chance (0..1) that a surprise-eligible action makes a surprise sound. */
export const SURPRISE_CHANCE = 0.12;
/** Minimum time between two surprises, so they stay surprising. */
export const SURPRISE_COOLDOWN_MS = 8000;

/** The slice of `AudioContext` we use (so tests can hand in a pretend one). */
export type SoundContext = Pick<
  AudioContext,
  'currentTime' | 'destination' | 'resume' | 'createGain' | 'createOscillator' | 'createBiquadFilter'
>;

export interface SoundPlayer {
  /** Call on the first click or key press: only then may the browser make sound. Safe to call again. */
  unlock(): void;
  /** Plays one sound (does nothing before `unlock`, when muted, or when the browser has no audio). */
  play(id: SoundId): void;
  /** Maybe plays a random surprise (not the quack); returns which, or `undefined`. */
  surprise(): SoundId | undefined;
  /** The Sounds switch in Settings. */
  setEnabled(enabled: boolean): void;
}

export interface SoundPlayerOptions {
  makeContext: () => SoundContext;
  /** 0..1, injectable so tests are deterministic. */
  random: () => number;
  /** Milliseconds, injectable for the cooldown. */
  now: () => number;
}

/**
 * @example
 * const sounds = createSoundPlayer({ makeContext: () => new AudioContext(), random: Math.random, now: Date.now });
 * window.addEventListener('pointerdown', () => sounds.unlock(), { once: true });
 * sounds.play('quack');
 */
export function createSoundPlayer(options: SoundPlayerOptions): SoundPlayer {
  let context: SoundContext | undefined;
  let enabled = true;
  let unlocked = false;
  let lastSurprise = Number.NEGATIVE_INFINITY;
  const surprises = (Object.keys(SOUNDS) as SoundId[]).filter((id) => id !== 'quack');

  function audio(): SoundContext | undefined {
    if (!unlocked) return undefined;
    if (context === undefined) {
      try {
        context = options.makeContext();
      } catch {
        unlocked = false; // no audio in this browser: stay silent, never crash
        return undefined;
      }
    }
    return context;
  }

  function play(id: SoundId): void {
    if (!enabled) return;
    const ctx = audio();
    if (ctx === undefined) return;
    void ctx.resume().catch(() => undefined);
    const start = ctx.currentTime + 0.02;
    const sound: Sound = SOUNDS[id];
    for (const note of sound.notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = start + note.at;
      osc.type = note.wave;
      osc.frequency.setValueAtTime(note.from, t);
      osc.frequency.exponentialRampToValueAtTime(note.to, t + note.dur);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(note.peak * MASTER, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + note.dur);
      if (note.filter) {
        const filter = ctx.createBiquadFilter();
        filter.type = note.filter.type;
        filter.frequency.setValueAtTime(note.filter.freq, t);
        filter.Q.value = note.filter.q;
        osc.connect(filter);
        filter.connect(gain);
      } else {
        osc.connect(gain);
      }
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + note.dur + 0.03);
    }
  }

  return {
    unlock() {
      unlocked = true;
    },
    play,
    surprise() {
      if (!enabled || !unlocked) return undefined;
      const time = options.now();
      if (time - lastSurprise < SURPRISE_COOLDOWN_MS) return undefined;
      if (options.random() >= SURPRISE_CHANCE) return undefined;
      const id = surprises[Math.floor(options.random() * surprises.length)];
      if (id === undefined) return undefined;
      lastSurprise = time;
      play(id);
      return id;
    },
    setEnabled(value) {
      enabled = value;
    },
  };
}
