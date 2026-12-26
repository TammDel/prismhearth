// 100% offline procedural Web Audio API sound effects synthesizer

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean;

  constructor() {
    this.muted =
      typeof window !== 'undefined' &&
      window.localStorage.getItem('prismhearth_muted') === '1';
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('prismhearth_muted', this.muted ? '1' : '0');
    }
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.14,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public click(): void {
    this.tone(540, 680, 0.06, 'sine', 0.07);
  }

  public draw(): void {
    this.tone(320, 620, 0.12, 'triangle', 0.07);
  }

  public summon(): void {
    this.tone(180, 95, 0.18, 'triangle', 0.18);
    this.tone(360, 520, 0.14, 'sine', 0.09, 0.04);
  }

  public spell(): void {
    this.tone(420, 920, 0.24, 'sine', 0.11);
    this.tone(640, 1280, 0.22, 'triangle', 0.08, 0.05);
  }

  public attack(): void {
    this.tone(210, 62, 0.19, 'sawtooth', 0.16);
    this.tone(140, 50, 0.16, 'square', 0.1, 0.03);
  }

  public heal(): void {
    this.tone(523.25, 659.25, 0.16, 'sine', 0.1);
    this.tone(659.25, 783.99, 0.18, 'sine', 0.1, 0.08);
    this.tone(783.99, 1046.5, 0.22, 'triangle', 0.08, 0.16);
  }

  public shield(): void {
    this.tone(340, 510, 0.16, 'triangle', 0.11);
    this.tone(510, 765, 0.18, 'sine', 0.09, 0.06);
  }

  public divineShieldPop(): void {
    this.tone(1180, 520, 0.18, 'sine', 0.13);
    this.tone(1680, 880, 0.14, 'triangle', 0.09, 0.03);
  }

  public secretSet(): void {
    this.tone(392, 587, 0.16, 'sine', 0.09);
    this.tone(587, 493, 0.2, 'sine', 0.08, 0.1);
  }

  public secretReveal(): void {
    this.tone(311, 466, 0.18, 'triangle', 0.14);
    this.tone(466, 622, 0.2, 'triangle', 0.14, 0.1);
    this.tone(622, 932, 0.32, 'sine', 0.13, 0.2);
  }

  public turnStart(): void {
    this.tone(440, 554.37, 0.14, 'sine', 0.09);
    this.tone(554.37, 659.25, 0.2, 'triangle', 0.1, 0.09);
  }

  public death(): void {
    this.tone(240, 80, 0.24, 'sawtooth', 0.11);
  }

  public victory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, n * 1.01, 0.28, 'triangle', 0.12, idx * 0.11);
    });
  }

  public defeat(): void {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      this.tone(n, n * 0.98, 0.3, 'sine', 0.11, idx * 0.14);
    });
  }
}

export const sfx = new SoundEngine();
