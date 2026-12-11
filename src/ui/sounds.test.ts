import { describe, expect, it } from 'vitest';
import {
  createSoundPlayer,
  MAX_SOUND_SECONDS,
  SOUNDS,
  SURPRISE_CHANCE,
  SURPRISE_COOLDOWN_MS,
  soundSeconds,
  type SoundContext,
} from './sounds';

/** A pretend AudioContext that records what was started, so no real sound is needed. */
function fakeAudio() {
  const log = { created: 0, started: 0, resumed: 0, stops: [] as number[] };
  const param = () => ({
    setValueAtTime: () => undefined,
    linearRampToValueAtTime: () => undefined,
    exponentialRampToValueAtTime: () => undefined,
  });
  const node = () => ({ connect: () => undefined });
  const ctx = {
    currentTime: 10,
    destination: {},
    resume: () => {
      log.resumed++;
      return Promise.resolve();
    },
    createGain: () => ({ ...node(), gain: param() }),
    createBiquadFilter: () => ({ ...node(), type: '', frequency: param(), Q: { value: 0 } }),
    createOscillator: () => ({
      ...node(),
      type: '',
      frequency: param(),
      start: () => {
        log.started++;
      },
      stop: (t: number) => log.stops.push(t),
    }),
  };
  return {
    log,
    make: (): SoundContext => {
      log.created++;
      return ctx as unknown as SoundContext;
    },
  };
}

function player(over: { random?: () => number; now?: () => number } = {}) {
  const audio = fakeAudio();
  const p = createSoundPlayer({
    makeContext: audio.make,
    random: over.random ?? (() => 0),
    now: over.now ?? (() => 0),
  });
  return { audio, p };
}

describe('the sounds themselves', () => {
  it('has the duck quack and at least five surprise sounds', () => {
    expect(Object.keys(SOUNDS)).toContain('quack');
    expect(Object.keys(SOUNDS).filter((id) => id !== 'quack').length).toBeGreaterThanOrEqual(5);
  });

  for (const [id, sound] of Object.entries(SOUNDS)) {
    it(`${id}: shorter than ${String(MAX_SOUND_SECONDS)} s and quiet`, () => {
      expect(soundSeconds(sound)).toBeLessThanOrEqual(MAX_SOUND_SECONDS);
      expect(soundSeconds(sound)).toBeGreaterThan(0.05);
      for (const note of sound.notes) expect(note.peak).toBeLessThanOrEqual(0.25);
    });
  }
});

describe('the player', () => {
  it('makes no sound before the first click or key press (browsers forbid it; the owner would not expect it)', () => {
    const { audio, p } = player();
    p.play('quack');
    expect(audio.log.created).toBe(0);
    expect(audio.log.started).toBe(0);
  });

  it('after unlock() the quack plays (every note started and stopped)', () => {
    const { audio, p } = player();
    p.unlock();
    p.play('quack');
    expect(audio.log.started).toBe(SOUNDS.quack.notes.length);
    expect(audio.log.stops).toHaveLength(SOUNDS.quack.notes.length);
    expect(audio.log.resumed).toBeGreaterThanOrEqual(1);
  });

  it('switched off → nothing plays, switched on again → it does', () => {
    const { audio, p } = player();
    p.unlock();
    p.setEnabled(false);
    p.play('quack');
    p.surprise();
    expect(audio.log.started).toBe(0);
    p.setEnabled(true);
    p.play('quack');
    expect(audio.log.started).toBeGreaterThan(0);
  });

  it('a surprise happens only now and then, and never twice in quick succession', () => {
    let clock = 0;
    const { audio, p } = player({ random: () => 0, now: () => clock });
    p.unlock();
    p.surprise();
    const first = audio.log.started;
    expect(first).toBeGreaterThan(0);
    clock += SURPRISE_COOLDOWN_MS - 1;
    p.surprise();
    expect(audio.log.started).toBe(first); // still cooling down
    clock += 2;
    p.surprise();
    expect(audio.log.started).toBeGreaterThan(first);
  });

  it('a surprise is skipped when the dice say so', () => {
    const { audio, p } = player({ random: () => SURPRISE_CHANCE + 0.01 });
    p.unlock();
    p.surprise();
    expect(audio.log.started).toBe(0);
  });

  it('a surprise is never the duck (the quack belongs to Apply)', () => {
    const picked = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const rolls = [0, i / 40];
      const { p } = player({ random: () => rolls.shift() ?? 0 });
      p.unlock();
      picked.add(p.surprise() ?? 'none');
    }
    expect(picked.has('quack')).toBe(false);
    expect(picked.size).toBeGreaterThan(2);
  });

  it('regression: a browser without audio never crashes the app', () => {
    const p = createSoundPlayer({
      makeContext: () => {
        throw new Error('no audio');
      },
      random: () => 0,
      now: () => 0,
    });
    p.unlock();
    expect(() => {
      p.play('quack');
      p.surprise();
    }).not.toThrow();
  });
});
