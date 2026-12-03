import { assetUrl } from '../utils/assetUrl';

type SfxKey = 'pop' | 'correct' | 'incorrect' | 'victory' | 'jackpot';
export type MusicTrack = 'classic' | 'medieval';

const SFX_URLS: Record<SfxKey, string> = {
  pop: assetUrl('assets/audio/pop.mp3'),
  correct: assetUrl('assets/audio/correct.mp3'),
  incorrect: assetUrl('assets/audio/incorrect.mp3'),
  victory: assetUrl('assets/audio/victory.mp3'),
  jackpot: assetUrl('assets/audio/gold-jackpot.mp3'),
};

const TRACK_URLS: Record<MusicTrack, string> = {
  classic: assetUrl('assets/audio/theme-classic.mp3'),
  medieval: assetUrl('assets/audio/theme-medieval.mp3'),
};

function decodeAudioDataCompat(
  ctx: AudioContext,
  rawBuffer: ArrayBuffer
): Promise<AudioBuffer> {
  const copy = rawBuffer.slice(0);
  return new Promise((resolve, reject) => {
    let settled = false;
    const ok = (buf: AudioBuffer) => {
      if (!settled) {
        settled = true;
        resolve(buf);
      }
    };
    const fail = (err: unknown) => {
      if (!settled) {
        settled = true;
        reject(err);
      }
    };
    try {
      const maybePromise = ctx.decodeAudioData(copy, ok, fail);
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise.then(ok, fail);
      }
    } catch (err) {
      fail(err);
    }
  });
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;

  private sfxEnabled = true;
  private sfxVolume = 0.7;
  private musicEnabled = true;
  private musicVolume = 0.35;
  private desiredTrack: MusicTrack | null = null;

  private rawBuffers = new Map<string, ArrayBuffer>();
  private fetchPromises = new Map<string, Promise<ArrayBuffer | null>>();
  private decodedBuffers = new Map<string, AudioBuffer>();
  private decodingPromises = new Map<string, Promise<AudioBuffer | null>>();

  private musicSource: AudioBufferSourceNode | null = null;
  private activePlayingTrack: MusicTrack | null = null;
  private musicRequestId = 0;
  private unlocked = false;

  constructor() {
    if (typeof window !== 'undefined') {
      for (const [key, url] of Object.entries(SFX_URLS)) {
        void this.fetchRaw(key, url);
      }
      const onFirstGesture = () => {
        this.unlock();
      };
      window.addEventListener('pointerdown', onFirstGesture, { once: true, passive: true });
      window.addEventListener('touchstart', onFirstGesture, { once: true, passive: true });
      window.addEventListener('keydown', onFirstGesture, { once: true, passive: true });
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? this.sfxVolume : 0;
      this.sfxGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value =
        this.musicEnabled && this.desiredTrack ? this.musicVolume * 0.45 : 0;
      this.musicGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  unlock() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    if (!this.unlocked) {
      this.unlocked = true;
      try {
        const silent = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = silent;
        src.connect(ctx.destination);
        src.start(0);
      } catch {
        // Ignore
      }
      for (const [key, url] of Object.entries(SFX_URLS)) {
        void this.getDecodedBuffer(key, url);
      }
    }

    if (this.musicEnabled && this.desiredTrack && !this.musicSource) {
      this.startTrack(this.desiredTrack);
    }
  }

  private fetchRaw(key: string, url: string): Promise<ArrayBuffer | null> {
    const cached = this.rawBuffers.get(key);
    if (cached) return Promise.resolve(cached);

    const existing = this.fetchPromises.get(key);
    if (existing) return existing;

    const p = fetch(url)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buf) => {
        if (buf) this.rawBuffers.set(key, buf);
        return buf;
      })
      .catch(() => null);

    this.fetchPromises.set(key, p);
    return p;
  }

  private async getDecodedBuffer(key: string, url: string): Promise<AudioBuffer | null> {
    const ready = this.decodedBuffers.get(key);
    if (ready) return ready;

    const inFlight = this.decodingPromises.get(key);
    if (inFlight) return inFlight;

    const p = (async () => {
      const ctx = this.ensureContext();
      if (!ctx) return null;
      const raw = await this.fetchRaw(key, url);
      if (!raw) return null;
      try {
        const decoded = await decodeAudioDataCompat(ctx, raw);
        this.decodedBuffers.set(key, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.decodingPromises.delete(key);
      }
    })();

    this.decodingPromises.set(key, p);
    return p;
  }

  configure(opts: {
    sfxEnabled: boolean;
    sfxVolume: number;
    musicEnabled: boolean;
    musicVolume: number;
    activeTrack: MusicTrack | null;
  }) {
    this.sfxEnabled = opts.sfxEnabled;
    this.sfxVolume = opts.sfxVolume;
    this.musicEnabled = opts.musicEnabled;
    this.musicVolume = opts.musicVolume;
    this.desiredTrack = opts.activeTrack;

    if (this.ctx && this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(
        this.sfxEnabled ? this.sfxVolume : 0,
        this.ctx.currentTime,
        0.015
      );
    }

    if (this.ctx && this.musicGain) {
      this.musicGain.gain.setTargetAtTime(
        this.musicEnabled && this.desiredTrack ? this.musicVolume * 0.45 : 0,
        this.ctx.currentTime,
        0.02
      );
    }

    if (this.musicEnabled && this.desiredTrack) {
      if (this.activePlayingTrack !== this.desiredTrack || !this.musicSource) {
        this.startTrack(this.desiredTrack);
      }
    } else {
      this.stopMusic();
    }
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    gainPeak: number,
    delaySec = 0,
    endFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, gainPeak), now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  private playBufferSfx(key: SfxKey, gainScale: number, fallback: () => void) {
    if (!this.sfxEnabled) return;
    this.unlock();
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) {
      fallback();
      return;
    }

    const startNode = (buffer: AudioBuffer) => {
      try {
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const voiceGain = ctx.createGain();
        voiceGain.gain.value = gainScale;
        src.connect(voiceGain);
        voiceGain.connect(this.sfxGain!);
        src.start(0);
      } catch {
        fallback();
      }
    };

    const cached = this.decodedBuffers.get(key);
    if (cached) {
      startNode(cached);
      return;
    }

    void this.getDecodedBuffer(key, SFX_URLS[key]).then((decoded) => {
      if (decoded && this.sfxEnabled) {
        startNode(decoded);
      } else if (this.sfxEnabled) {
        fallback();
      }
    });
  }

  playClick() {
    this.playBufferSfx('pop', 0.85, () => {
      this.playTone(520, 0.06, 'triangle', 0.14 * this.sfxVolume, 0, 680);
    });
  }

  playCorrect(streak = 1) {
    this.playBufferSfx('correct', 0.85, () => {
      const boost = Math.min(streak - 1, 6) * 28;
      const v = 0.22 * this.sfxVolume;
      this.playTone(523.25 + boost, 0.12, 'triangle', v, 0);
      this.playTone(659.25 + boost, 0.14, 'triangle', v, 0.07);
      this.playTone(783.99 + boost, 0.22, 'sine', v, 0.14);
    });
  }

  playIncorrect() {
    this.playBufferSfx('incorrect', 0.85, () => {
      const v = 0.22 * this.sfxVolume;
      this.playTone(230, 0.16, 'sawtooth', v * 0.55, 0, 180);
      this.playTone(170, 0.26, 'sawtooth', v * 0.55, 0.13, 130);
    });
  }

  playLevelUp() {
    this.playBufferSfx('jackpot', 0.75, () => {
      const v = 0.2 * this.sfxVolume;
      const notes = [587.33, 739.99, 880, 1174.66];
      notes.forEach((n, idx) => {
        this.playTone(n, 0.18, 'sine', v, idx * 0.065);
      });
    });
  }

  playComplete() {
    this.playBufferSfx('victory', 0.75, () => {
      const v = 0.24 * this.sfxVolume;
      const chord = [523.25, 659.25, 783.99, 1046.5];
      chord.forEach((freq, i) => {
        this.playTone(freq, 0.45, 'triangle', v, i * 0.08);
      });
    });
  }

  private startTrack(track: MusicTrack) {
    if (typeof window === 'undefined') return;
    if (this.musicSource && this.activePlayingTrack === track) return;

    this.stopCurrentSource();
    const requestId = ++this.musicRequestId;
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return;

    void this.getDecodedBuffer(`track_${track}`, TRACK_URLS[track]).then((decoded) => {
      if (
        !decoded ||
        requestId !== this.musicRequestId ||
        !this.musicEnabled ||
        this.desiredTrack !== track
      ) {
        return;
      }
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      this.stopCurrentSource();
      try {
        const src = ctx.createBufferSource();
        src.buffer = decoded;
        src.loop = true;
        src.connect(this.musicGain!);
        src.start(0);
        this.musicSource = src;
        this.activePlayingTrack = track;
      } catch {
        // Wait for user gesture unlock()
      }
    });
  }

  private stopCurrentSource() {
    if (this.musicSource) {
      try {
        this.musicSource.stop();
        this.musicSource.disconnect();
      } catch {
        // Ignore already-stopped source
      }
      this.musicSource = null;
      this.activePlayingTrack = null;
    }
  }

  stopMusic() {
    this.musicRequestId += 1;
    this.stopCurrentSource();
  }
}

export const soundEngine = new SoundEngine();

export function cleanTextForSpeech(text: string): string {
  return text
    .replace(/\$\$/g, '')
    .replace(/\$/g, '')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1 over $2')
    .replace(/\\sqrt\{([^}]+)\}/g, 'square root of $1')
    .replace(/\\int_([^ ]+) /g, 'integral ')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function speakText(text: string, rate = 1): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(cleanTextForSpeech(text));
    utterance.rate = Math.min(1.8, Math.max(0.6, rate));
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis failures
  }
}

export function stopSpeaking(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}
