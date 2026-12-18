import {
  MusicTrack,
  ROYALTY_FREE_TRACKS,
  SoundEffectId,
  TtsVoiceName,
} from '../types/studio';
import { TtsClipInput } from './audioSync';

export interface BengaliVoiceInfo {
  voiceURI: string;
  name: string;
  lang: string;
  isBengali: boolean;
}

export function getAvailableVoices(): BengaliVoiceInfo[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  const voices = window.speechSynthesis.getVoices();
  const mapped = voices.map((v) => ({
    voiceURI: v.voiceURI,
    name: v.name,
    lang: v.lang,
    isBengali: v.lang.toLowerCase().startsWith('bn'),
  }));

  return mapped.sort((a, b) => Number(b.isBengali) - Number(a.isBengali));
}

export function speakBengaliText(params: {
  text: string;
  voiceURI?: string;
  rate?: number;
  pitch?: number;
  volume?: number;
  onEnd?: () => void;
}): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  window.speechSynthesis.cancel();
  if (!params.text.trim()) return;

  const utterance = new SpeechSynthesisUtterance(params.text);
  const allVoices = window.speechSynthesis.getVoices();
  const chosen =
    allVoices.find((v) => v.voiceURI === params.voiceURI) ||
    allVoices.find((v) => v.lang.toLowerCase().startsWith('bn'));

  if (chosen) {
    utterance.voice = chosen;
    utterance.lang = chosen.lang;
  } else {
    utterance.lang = 'bn-BD';
  }

  utterance.rate = params.rate ?? 0.95;
  utterance.pitch = params.pitch ?? 1.0;
  utterance.volume = params.volume ?? 1.0;

  if (params.onEnd) {
    utterance.onend = params.onEnd;
  }
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export async function generateProviderTtsClips(params: {
  sentences: string[];
  voiceName: TtsVoiceName;
  voiceStyle: string;
}): Promise<{
  provider: string;
  voiceName: string;
  isSingleCombined?: boolean;
  clips: TtsClipInput[];
}> {
  const res = await fetch('/api/tts/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'বাংলা ভয়েস তৈরি করা যায়নি।');
  }
  return data;
}

export async function transcribeAudioDataUrl(dataUrl: string): Promise<{
  provider: string;
  transcript: string;
}> {
  const commaIdx = dataUrl.indexOf(',');
  const header = commaIdx >= 0 ? dataUrl.slice(0, commaIdx) : '';
  const base64Audio = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const mimeMatch = header.match(/data:([^;]+);/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'audio/wav';

  const res = await fetch('/api/tts/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ base64Audio, mimeType }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'অডিও ট্রান্সক্রাইব করা যায়নি।');
  }
  return data;
}

/**
 * Procedural Web Audio Sound Effects synthesizer (works in live preview AND OfflineAudioContext export).
 */
export function renderSfxBuffer(
  ctx: BaseAudioContext,
  sfxId: SoundEffectId
): AudioBuffer | null {
  if (!sfxId || sfxId === 'none') return null;
  const sampleRate = ctx.sampleRate || 44100;
  let durationSec = 0.5;
  if (sfxId === 'chime') durationSec = 0.9;
  else if (sfxId === 'pop') durationSec = 0.22;
  else if (sfxId === 'ding') durationSec = 0.75;
  else if (sfxId === 'swoosh') durationSec = 0.35;
  else if (sfxId === 'applause') durationSec = 1.05;
  else if (sfxId === 'drum-hit') durationSec = 0.5;
  else if (sfxId === 'click') durationSec = 0.14;
  else if (sfxId === 'whoosh') durationSec = 0.45;

  const totalSamples = Math.max(1, Math.floor(durationSec * sampleRate));
  const buffer = ctx.createBuffer(2, totalSamples, sampleRate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  let lpState = 0;
  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const p = t / durationSec;
    let sample = 0;

    if (sfxId === 'whoosh' || sfxId === 'swoosh') {
      const noise = Math.random() * 2 - 1;
      const alpha = sfxId === 'swoosh' ? 0.18 * Math.sin(Math.PI * p) : 0.08 + 0.14 * Math.sin(Math.PI * p);
      lpState = lpState + alpha * (noise - lpState);
      const env = Math.sin(Math.PI * p) * Math.exp(-p * 1.4);
      sample = lpState * env * 0.65;
    } else if (sfxId === 'chime') {
      const env = Math.exp(-t * 4.2) * Math.min(1, t / 0.015);
      sample =
        (Math.sin(2 * Math.PI * 523.25 * t) * 0.45 +
          Math.sin(2 * Math.PI * 659.25 * t) * 0.35 +
          Math.sin(2 * Math.PI * 1046.5 * t) * 0.25) *
        env *
        0.45;
    } else if (sfxId === 'ding') {
      const env = Math.exp(-t * 5.0) * Math.min(1, t / 0.008);
      sample =
        (Math.sin(2 * Math.PI * 880 * t) * 0.5 +
          Math.sin(2 * Math.PI * 1318.5 * t) * 0.28) *
        env *
        0.5;
    } else if (sfxId === 'pop') {
      const freq = 260 + 480 * Math.exp(-t * 28);
      const env = Math.exp(-t * 22) * Math.min(1, t / 0.004);
      sample = Math.sin(2 * Math.PI * freq * t) * env * 0.6;
    } else if (sfxId === 'drum-hit') {
      const freq = 52 + 120 * Math.exp(-t * 20);
      const env = Math.exp(-t * 8) * Math.min(1, t / 0.005);
      const body = Math.sin(2 * Math.PI * freq * t);
      const punch = (Math.random() * 2 - 1) * Math.exp(-t * 45) * 0.35;
      sample = (body + punch) * env * 0.7;
    } else if (sfxId === 'click') {
      const env = Math.exp(-t * 55);
      sample =
        (Math.sin(2 * Math.PI * 1650 * t) * 0.5 +
          Math.sin(2 * Math.PI * 2400 * t) * 0.3) *
        env *
        0.45;
    } else if (sfxId === 'applause') {
      const noise = Math.random() * 2 - 1;
      lpState = lpState + 0.24 * (noise - lpState);
      const clapPulse = 0.55 + 0.45 * Math.sin(2 * Math.PI * 11 * t);
      const shimmer = Math.sin(2 * Math.PI * 784 * t) * Math.exp(-t * 3.5) * 0.22;
      const env = Math.min(1, t / 0.08) * Math.exp(-t * 2.1);
      sample = (lpState * clapPulse * 0.55 + shimmer) * env * 0.65;
    }

    left[i] = sample;
    right[i] = sample;
  }

  return buffer;
}

export async function auditionSfx(
  sfxId: SoundEffectId,
  volume = 0.7
): Promise<void> {
  if (!sfxId || sfxId === 'none' || typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  const ctx = new AudioCtx();
  try {
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }
    const buf = renderSfxBuffer(ctx, sfxId);
    if (!buf) {
      await ctx.close().catch(() => {});
      return;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    gain.gain.value = Math.max(0, Math.min(1.2, volume));
    src.connect(gain);
    gain.connect(ctx.destination);
    src.onended = () => {
      void ctx.close().catch(() => {});
    };
    src.start(0);
  } catch {
    await ctx.close().catch(() => {});
  }
}

/**
 * Procedural Web Audio background music synthesizer with configurable fade in/out.
 */
export function renderProceduralTrackBuffer(
  ctx: BaseAudioContext,
  trackId: string,
  durationSec: number,
  fadeInSec = 0.8,
  fadeOutSec = 1.2
): AudioBuffer {
  const track: MusicTrack =
    ROYALTY_FREE_TRACKS.find((t) => t.id === trackId) || ROYALTY_FREE_TRACKS[0];
  const sampleRate = ctx.sampleRate || 44100;
  const totalSamples = Math.max(1, Math.floor(durationSec * sampleRate));
  const buffer = ctx.createBuffer(2, totalSamples, sampleRate);

  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  const beatSec = 60 / track.bpm;
  const scale = track.scaleHz;
  const safeFadeIn = Math.max(0.05, fadeInSec);
  const safeFadeOut = Math.max(0.05, fadeOutSec);

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;

    const rootFreq = scale[0] * 0.5;
    const fifthFreq = scale[2] * 0.5;
    const padEnv = 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.12 * t);
    const pad =
      (Math.sin(2 * Math.PI * rootFreq * t) * 0.18 +
        Math.sin(2 * Math.PI * fifthFreq * t) * 0.1) *
      (0.75 + 0.25 * padEnv);

    const stepIndex = Math.floor(t / beatSec);
    const stepTime = t - stepIndex * beatSec;
    const noteFreq = scale[stepIndex % scale.length];

    const attack = Math.min(1, stepTime / 0.03);
    const decay = Math.exp(-stepTime * 3.8);
    const env = attack * decay;

    let noteSample = 0;
    if (track.waveform === 'sine') {
      noteSample = Math.sin(2 * Math.PI * noteFreq * t) * env * 0.22;
    } else {
      const phase = (noteFreq * t) % 1;
      const tri = 4 * Math.abs(phase - 0.5) - 1;
      noteSample = tri * env * 0.16;
    }

    const fadeIn = Math.min(1, t / safeFadeIn);
    const fadeOut = Math.min(1, Math.max(0, (durationSec - t) / safeFadeOut));
    const masterEnv = fadeIn * fadeOut;

    const stereoPan = 0.12 * Math.sin(2 * Math.PI * 0.2 * t);
    left[i] = (pad + noteSample * (1 - stereoPan)) * masterEnv;
    right[i] = (pad + noteSample * (1 + stereoPan)) * masterEnv;
  }

  return buffer;
}

export class StudioAudioPlayer {
  private ctx: AudioContext | null = null;
  private musicSource: AudioBufferSourceNode | null = null;
  private musicGain: GainNode | null = null;
  private narrationSource: AudioBufferSourceNode | null = null;
  private narrationGain: GainNode | null = null;

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    this.ctx = new AudioCtx();
    return this.ctx;
  }

  public playSfx(sfxId: SoundEffectId | undefined, volume = 0.65): void {
    if (!sfxId || sfxId === 'none') return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const buf = renderSfxBuffer(ctx, sfxId);
    if (!buf) return;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    gain.gain.value = Math.max(0, Math.min(1.2, volume));
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(0);
  }

  public startMusic(trackId: string, volume: number): void {
    this.stopMusicOnly();
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const loopDuration = 16;
    const buffer = renderProceduralTrackBuffer(ctx, trackId, loopDuration);

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const gain = ctx.createGain();
    gain.gain.value = Math.max(0, Math.min(1, volume));

    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(0);

    this.musicSource = src;
    this.musicGain = gain;
  }

  public async startNarrationBuffer(params: {
    dataUrl: string;
    offsetSec: number;
    trimStartSec: number;
    trimEndSec: number;
    volume: number;
    fadeInSec: number;
    fadeOutSec: number;
    rate?: number;
    onEnded?: () => void;
  }): Promise<void> {
    this.stopNarration();
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }

    const buf = await decodeDataUrlToAudioBuffer(ctx, params.dataUrl);
    if (!buf || !this.ctx) {
      params.onEnded?.();
      return;
    }

    const trimStart = Math.max(0, Math.min(params.trimStartSec, buf.duration - 0.1));
    const trimEnd =
      params.trimEndSec > trimStart + 0.1 && params.trimEndSec <= buf.duration
        ? params.trimEndSec
        : buf.duration;
    const playableDur = Math.max(0.1, trimEnd - trimStart);
    const playFrom = trimStart + Math.max(0, params.offsetSec);
    if (playFrom >= trimEnd) {
      params.onEnded?.();
      return;
    }
    const remaining = trimEnd - playFrom;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = params.rate || 1.0;

    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    const targetVol = Math.max(0, Math.min(1.5, params.volume));
    const fi = Math.min(params.fadeInSec, remaining * 0.4);
    const fo = Math.min(params.fadeOutSec, remaining * 0.4);

    if (params.offsetSec < fi && fi > 0.02) {
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(targetVol, now + (fi - params.offsetSec));
    } else {
      gain.gain.setValueAtTime(targetVol, now);
    }

    if (fo > 0.02 && remaining > fo) {
      const fadeOutStart = now + (playableDur - params.offsetSec - fo) / (params.rate || 1);
      if (fadeOutStart > now) {
        gain.gain.setValueAtTime(targetVol, fadeOutStart);
        gain.gain.linearRampToValueAtTime(
          0.001,
          now + remaining / (params.rate || 1)
        );
      }
    }

    src.connect(gain);
    gain.connect(this.ctx.destination);
    src.onended = () => {
      if (this.narrationSource === src) {
        this.narrationSource = null;
        this.narrationGain = null;
        params.onEnded?.();
      }
    };
    src.start(0, playFrom, remaining);

    this.narrationSource = src;
    this.narrationGain = gain;
  }

  public setVolume(volume: number): void {
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(
        Math.max(0, Math.min(1, volume)),
        this.ctx.currentTime,
        0.05
      );
    }
  }

  public stopNarration(): void {
    try {
      if (this.narrationSource) {
        this.narrationSource.onended = null;
        this.narrationSource.stop();
        this.narrationSource.disconnect();
      }
    } catch {
      // ignore
    }
    this.narrationSource = null;
    this.narrationGain = null;
  }

  private stopMusicOnly(): void {
    try {
      this.musicSource?.stop();
      this.musicSource?.disconnect();
    } catch {
      // ignore
    }
    this.musicSource = null;
    this.musicGain = null;
  }

  public stopMusic(): void {
    this.stopMusicOnly();
    this.stopNarration();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

const DECODED_AUDIO_CACHE = new Map<string, AudioBuffer>();

export async function preloadDecodedAudioBuffer(
  dataUrl: string | undefined
): Promise<AudioBuffer | null> {
  if (!dataUrl) return null;
  const cached = DECODED_AUDIO_CACHE.get(dataUrl);
  if (cached) return cached;

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  try {
    const buf = await decodeDataUrlToAudioBuffer(ctx, dataUrl);
    return buf;
  } finally {
    await ctx.close().catch(() => {});
  }
}

export async function decodeDataUrlToAudioBuffer(
  ctx: BaseAudioContext,
  dataUrl: string
): Promise<AudioBuffer | null> {
  const cached = DECODED_AUDIO_CACHE.get(dataUrl);
  if (cached && cached.sampleRate === ctx.sampleRate) {
    return cached;
  }
  try {
    const res = await fetch(dataUrl);
    const arrayBuffer = await res.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuffer);
    if (DECODED_AUDIO_CACHE.size >= 10) {
      const oldestKey = DECODED_AUDIO_CACHE.keys().next().value;
      if (oldestKey) DECODED_AUDIO_CACHE.delete(oldestKey);
    }
    DECODED_AUDIO_CACHE.set(dataUrl, decoded);
    return decoded;
  } catch {
    return null;
  }
}
