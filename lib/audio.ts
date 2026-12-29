let sharedAudioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let activeCleanup: (() => void) | null = null;
const lastPlayed = new Map<string, number>();

function canPlay(key: string, cooldownMs: number): boolean {
  const now = performance.now();
  const prev = lastPlayed.get(key) ?? 0;
  if (now - prev < cooldownMs) return false;
  lastPlayed.set(key, now);
  return true;
}

function stopActiveVoice() {
  if (activeCleanup) {
    const cleanup = activeCleanup;
    activeCleanup = null;
    cleanup();
  }
}

export function ensureAudio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!sharedAudioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) return null;
    sharedAudioCtx = new AudioContextClass();

    // Soft master limiter so sound effects can never clip, buzz, or get loud.
    const compressor = sharedAudioCtx.createDynamicsCompressor();
    compressor.threshold.value = -24;
    compressor.knee.value = 18;
    compressor.ratio.value = 8;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.12;

    masterGain = sharedAudioCtx.createGain();
    masterGain.gain.value = 0.28;

    masterGain.connect(compressor);
    compressor.connect(sharedAudioCtx.destination);
  }

  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function getOutput(): { ctx: AudioContext; out: GainNode } | null {
  const ctx = ensureAudio();
  if (!ctx || !masterGain || ctx.state !== "running") return null;
  return { ctx, out: masterGain };
}

function playSoftTick(
  key: string,
  cooldownMs: number,
  freq: number,
  duration: number,
  volume: number
) {
  if (!canPlay(key, cooldownMs)) return;
  const audio = getOutput();
  if (!audio) return;
  const { ctx, out } = audio;

  stopActiveVoice();

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 0.55), now + duration);

  const safeVol = Math.min(0.22, Math.max(0.01, volume));
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(safeVol, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(out);
  osc.start(now);
  osc.stop(now + duration + 0.01);

  activeCleanup = () => {
    try {
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      osc.stop();
      osc.disconnect();
      gain.disconnect();
    } catch {
      // Ignore already-stopped nodes.
    }
  };
  osc.onended = () => {
    if (activeCleanup) activeCleanup = null;
    osc.disconnect();
    gain.disconnect();
  };
}

// Quiet tactile rotary detent click (no music, no noise spam)
export function playMechanicalClick(freq = 520, _baseOsc?: number) {
  const safeFreq = Math.min(900, Math.max(240, freq > 1000 ? 520 : freq));
  playSoftTick("dial", 80, safeFreq, 0.032, 0.14);
}

// Soft power toggle tap
export function playPowerClick(on: boolean) {
  playSoftTick("power", 120, on ? 440 : 280, 0.048, 0.15);
}

// Ultra-subtle UI tick for FAQ toggle / lens (quiet, cooldown-gated, zero harsh ringing)
export function playXrayTick(vol: number, pitch: number, ring = false) {
  const cooldown = ring ? 110 : 160;
  const freq = Math.min(720, Math.max(220, (ring ? 480 : 340) * Math.min(1.3, Math.max(0.7, pitch))));
  const cappedVol = ring ? Math.min(0.12, vol * 0.7) : Math.min(0.04, vol * 0.5);
  playSoftTick(ring ? "faq-toggle" : "faq-hover", cooldown, freq, ring ? 0.042 : 0.018, cappedVol);
}

// Soft muted button thunk for Thermal Dossier controls
export function playPrinterThunk(vol: number) {
  playSoftTick("printer-thunk", 140, 170, 0.065, Math.min(0.16, vol * 0.45));
}

// Gentle, single-voice filtered paper-feed hiss (no sawtooth/square buzzing, no stacked click loops)
export function playPrinterMotor(seconds: number, _reverse: boolean) {
  if (!canPlay("printer-motor", 400)) return;
  const audio = getOutput();
  if (!audio) return;
  const { ctx, out } = audio;

  stopActiveVoice();

  const dur = Math.min(2.4, Math.max(0.25, seconds));
  const sampleCount = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    // Smooth low-level soft paper texture (no sharp spikes)
    data[i] = (Math.random() * 2 - 1) * 0.18;
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 520;
  filter.Q.value = 0.7;

  const gain = ctx.createGain();
  const t0 = ctx.currentTime;
  const end = t0 + dur;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(0.06, t0 + 0.12);
  gain.gain.setValueAtTime(0.06, Math.max(t0 + 0.13, end - 0.18));
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(out);
  src.start(t0);
  src.stop(end + 0.02);

  activeCleanup = () => {
    try {
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      src.stop();
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
    } catch {
      // Ignore already-stopped nodes.
    }
  };
  src.onended = () => {
    if (activeCleanup) activeCleanup = null;
    src.disconnect();
    filter.disconnect();
    gain.disconnect();
  };
}
