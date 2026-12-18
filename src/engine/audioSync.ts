import { SceneAudioTiming, SceneItem } from '../types/studio';

export interface DecodedAudioAnalysis {
  durationSec: number;
  sampleRate: number;
  numberOfChannels: number;
  peaks: number[];
}

export interface DecodedAudioFileResult extends DecodedAudioAnalysis {
  dataUrl: string;
}

export interface TtsClipInput {
  index: number;
  text: string;
  audioBase64Wav: string;
}

export interface ConcatenatedTtsResult {
  combinedAudioDataUrl: string;
  totalDurationSec: number;
  timings: Array<{
    index: number;
    startSec: number;
    endSec: number;
    speechDurationSec: number;
  }>;
}

function getAudioContext(): AudioContext {
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) {
    throw new Error('এই ব্রাউজারে Web Audio API সমর্থিত নয়।');
  }
  return new Ctx();
}

function encodeWavFromFloat32(
  samples: Float32Array,
  sampleRate: number
): ArrayBuffer {
  const numChannels = 1;
  const bytesPerSample = 2;
  const dataByteLength = samples.length * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataByteLength, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(
      offset,
      clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff,
      true
    );
    offset += 2;
  }

  return buffer;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function extractPeaksFromAudioBuffer(
  buf: AudioBuffer,
  bucketCount = 140
): DecodedAudioAnalysis {
  const ch0 = buf.getChannelData(0);
  const step = Math.max(1, Math.floor(ch0.length / bucketCount));
  const peaks: number[] = [];

  for (let i = 0; i < bucketCount; i++) {
    const start = i * step;
    const end = Math.min(ch0.length, start + step);
    let maxAmp = 0;
    for (let j = start; j < end; j++) {
      const v = Math.abs(ch0[j]);
      if (v > maxAmp) maxAmp = v;
    }
    peaks.push(maxAmp);
  }

  return {
    durationSec: buf.duration,
    sampleRate: buf.sampleRate,
    numberOfChannels: buf.numberOfChannels,
    peaks,
  };
}

export async function concatenateSentenceTtsClips(
  clips: TtsClipInput[],
  pauseBetweenSec = 0.45
): Promise<ConcatenatedTtsResult> {
  const ctx = getAudioContext();
  try {
    const decodedBuffers: AudioBuffer[] = [];
    for (const clip of clips) {
      const binary = atob(clip.audioBase64Wav);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const buf = await ctx.decodeAudioData(bytes.buffer.slice(0));
      decodedBuffers.push(buf);
    }

    const targetRate = decodedBuffers[0]?.sampleRate || 24000;
    const pauseSamples = Math.max(0, Math.round(pauseBetweenSec * targetRate));

    let totalSamples = 0;
    for (let i = 0; i < decodedBuffers.length; i++) {
      totalSamples += decodedBuffers[i].length;
      if (i < decodedBuffers.length - 1) {
        totalSamples += pauseSamples;
      }
    }

    const combined = new Float32Array(totalSamples);
    const timings: ConcatenatedTtsResult['timings'] = [];
    let cursorSample = 0;

    for (let i = 0; i < decodedBuffers.length; i++) {
      const buf = decodedBuffers[i];
      const chData = buf.getChannelData(0);
      combined.set(chData, cursorSample);

      const startSec = cursorSample / targetRate;
      const speechDurationSec = buf.duration;
      const paddedDurationSec =
        speechDurationSec + (i < decodedBuffers.length - 1 ? pauseBetweenSec : 0.35);

      timings.push({
        index: i,
        startSec,
        endSec: startSec + paddedDurationSec,
        speechDurationSec,
      });

      cursorSample += buf.length + (i < decodedBuffers.length - 1 ? pauseSamples : 0);
    }

    const wavBuffer = encodeWavFromFloat32(combined, targetRate);
    const base64 = arrayBufferToBase64(wavBuffer);

    return {
      combinedAudioDataUrl: `data:audio/wav;base64,${base64}`,
      totalDurationSec: totalSamples / targetRate + 0.35,
      timings,
    };
  } finally {
    await ctx.close().catch(() => {});
  }
}

export async function decodeAudioFileToAnalysis(
  file: File,
  bucketCount = 140
): Promise<DecodedAudioFileResult> {
  const arrayBuffer = await file.arrayBuffer();
  const ctx = getAudioContext();
  let analysis: DecodedAudioAnalysis;
  try {
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    if (!decoded || decoded.duration <= 0.05) {
      throw new Error('অডিও ফাইলে কোনো শব্দ বা সময়কাল পাওয়া যায়নি।');
    }
    analysis = extractPeaksFromAudioBuffer(decoded, bucketCount);
  } catch (err) {
    throw new Error(
      err instanceof Error && err.message.includes('পাওয়া যায়নি')
        ? err.message
        : 'ব্রাউজার এই অডিও ফাইলটি ডিকোড করতে পারেনি। অনুগ্রহ করে সঠিক MP3, WAV, M4A বা OGG ফাইল দিন।'
    );
  } finally {
    await ctx.close().catch(() => {});
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () =>
      reject(new Error('অডিও ফাইলটি পড়া যায়নি (FileReader ত্রুটি)।'));
    reader.readAsDataURL(file);
  });

  return {
    ...analysis,
    dataUrl,
  };
}

export async function analyzeAudioWaveform(
  dataUrl: string,
  bucketCount = 140
): Promise<DecodedAudioAnalysis> {
  const ctx = getAudioContext();
  try {
    const res = await fetch(dataUrl);
    const arr = await res.arrayBuffer();
    const buf = await ctx.decodeAudioData(arr);
    return extractPeaksFromAudioBuffer(buf, bucketCount);
  } finally {
    await ctx.close().catch(() => {});
  }
}

/**
 * Measures real uploaded/recorded audio energy envelope in [trimStart, trimEnd]
 * and snaps sentence boundaries to quietest pause valleys near expected word-weight points.
 */
export async function syncScenesToUploadedAudio(params: {
  dataUrl: string;
  scenes: SceneItem[];
  trimStartSec?: number;
  trimEndSec?: number;
}): Promise<{
  syncedScenes: SceneItem[];
  timings: SceneAudioTiming[];
  measuredDurationSec: number;
  noteBn: string;
}> {
  const { dataUrl, scenes, trimStartSec = 0, trimEndSec = 0 } = params;
  if (scenes.length === 0) {
    return {
      syncedScenes: scenes,
      timings: [],
      measuredDurationSec: 0,
      noteBn: 'সিঙ্ক করার জন্য কোনো দৃশ্য নেই।',
    };
  }

  const ctx = getAudioContext();
  try {
    const res = await fetch(dataUrl);
    const arr = await res.arrayBuffer();
    const buf = await ctx.decodeAudioData(arr);

    const effectiveStart = Math.max(0, Math.min(trimStartSec, buf.duration - 0.5));
    const effectiveEnd =
      trimEndSec > effectiveStart + 0.5 && trimEndSec <= buf.duration
        ? trimEndSec
        : buf.duration;
    const trimmedDuration = Math.max(1, effectiveEnd - effectiveStart);

    // Compute 50ms RMS energy profile across trimmed region
    const windowSec = 0.05;
    const windowSamples = Math.max(1, Math.floor(buf.sampleRate * windowSec));
    const startSample = Math.floor(effectiveStart * buf.sampleRate);
    const endSample = Math.floor(effectiveEnd * buf.sampleRate);
    const ch0 = buf.getChannelData(0);

    const rmsWindows: number[] = [];
    for (let s = startSample; s < endSample; s += windowSamples) {
      const e = Math.min(endSample, s + windowSamples);
      let sumSq = 0;
      for (let k = s; k < e; k++) {
        sumSq += ch0[k] * ch0[k];
      }
      rmsWindows.push(Math.sqrt(sumSq / Math.max(1, e - s)));
    }

    // Proportional weights by Bengali word/character length
    const weights = scenes.map((sc) =>
      Math.max(4, sc.narration.trim().length || 12)
    );
    const totalWeight = weights.reduce((a, b) => a + b, 0);

    const boundaryTimes: number[] = [0];
    let accWeight = 0;
    for (let i = 0; i < scenes.length - 1; i++) {
      accWeight += weights[i];
      const idealSec = (accWeight / totalWeight) * trimmedDuration;

      // Search +/- 1.2s around idealSec for lowest RMS silence valley
      const searchCenterWin = Math.round(idealSec / windowSec);
      const searchRadiusWin = Math.round(1.2 / windowSec);
      const minWin = Math.max(
        Math.round((boundaryTimes[i] + 1.5) / windowSec),
        searchCenterWin - searchRadiusWin
      );
      const maxWin = Math.min(
        rmsWindows.length - 1 - Math.round((scenes.length - 1 - i) * 1.2 / windowSec),
        searchCenterWin + searchRadiusWin
      );

      let bestSec = idealSec;
      if (maxWin > minWin) {
        let lowestEnergy = Infinity;
        let bestWin = searchCenterWin;
        for (let w = minWin; w <= maxWin; w++) {
          if (rmsWindows[w] < lowestEnergy) {
            lowestEnergy = rmsWindows[w];
            bestWin = w;
          }
        }
        bestSec = bestWin * windowSec;
      }

      const prev = boundaryTimes[boundaryTimes.length - 1];
      boundaryTimes.push(Math.max(prev + 1.5, Math.min(trimmedDuration - 1, bestSec)));
    }
    boundaryTimes.push(trimmedDuration);

    const timings: SceneAudioTiming[] = [];
    const syncedScenes: SceneItem[] = scenes.map((sc, idx) => {
      const startSec = boundaryTimes[idx];
      const endSec = boundaryTimes[idx + 1];
      const dur = Math.max(2, Number((endSec - startSec).toFixed(2)));
      timings.push({
        sceneId: sc.id,
        startSec,
        endSec: startSec + dur,
        speechDurationSec: dur,
      });
      return {
        ...sc,
        durationSec: dur,
        speechDurationSec: dur,
        subtitleStartOffsetSec: 0,
        subtitleEndOffsetSec: dur,
      };
    });

    return {
      syncedScenes,
      timings,
      measuredDurationSec: trimmedDuration,
      noteBn: `অডিও ওয়েভফর্ম ও নিরবতা বিশ্লেষণ করে মোট ${trimmedDuration.toFixed(1)} সেকেন্ডের সাথে ${scenes.length}টি দৃশ্য সিঙ্ক করা হয়েছে।`,
    };
  } finally {
    await ctx.close().catch(() => {});
  }
}

export function buildTimingsFromScenes(scenes: SceneItem[]): SceneAudioTiming[] {
  let cursor = 0;
  return scenes.map((sc) => {
    const startSec = cursor;
    const dur = Math.max(2, sc.durationSec);
    cursor += dur;
    return {
      sceneId: sc.id,
      startSec,
      endSec: cursor,
      speechDurationSec: sc.speechDurationSec ?? dur,
    };
  });
}

export async function applyTtsResponseToScenes(params: {
  clips: TtsClipInput[];
  scenes: SceneItem[];
  pauseBetweenSec: number;
  voiceName: string;
}): Promise<{
  syncedScenes: SceneItem[];
  combinedAudioDataUrl: string;
  totalDurationSec: number;
  timings: SceneAudioTiming[];
  syncNoteBn: string;
}> {
  const { clips, scenes, pauseBetweenSec, voiceName } = params;
  const merged = await concatenateSentenceTtsClips(clips, pauseBetweenSec);

  // If single combined clip covers multiple scenes, use waveform energy alignment!
  if (clips.length === 1 && scenes.length > 1) {
    const aligned = await syncScenesToUploadedAudio({
      dataUrl: merged.combinedAudioDataUrl,
      scenes,
      trimStartSec: 0,
      trimEndSec: 0,
    });
    return {
      syncedScenes: aligned.syncedScenes,
      combinedAudioDataUrl: merged.combinedAudioDataUrl,
      totalDurationSec: aligned.measuredDurationSec,
      timings: aligned.timings,
      syncNoteBn: `একক বাংলা TTS (${voiceName}) তৈরি ও ওয়েভফর্ম বিশ্লেষণ করে মোট ${aligned.measuredDurationSec.toFixed(1)} সেকেন্ডে ${scenes.length}টি দৃশ্য সিঙ্ক করা হয়েছে।`,
    };
  }

  const syncedScenes = scenes.map((sc, idx) => {
    const timing = merged.timings[idx];
    const speechDur = timing ? timing.speechDurationSec : sc.durationSec;
    const requiredSceneDur = Math.max(
      2.5,
      Number((speechDur + (idx < scenes.length - 1 ? pauseBetweenSec : 0.35)).toFixed(2))
    );
    return {
      ...sc,
      durationSec: requiredSceneDur,
      speechDurationSec: Number(speechDur.toFixed(2)),
      subtitleStartOffsetSec: 0,
      subtitleEndOffsetSec: requiredSceneDur,
    };
  });

  return {
    syncedScenes,
    combinedAudioDataUrl: merged.combinedAudioDataUrl,
    totalDurationSec: merged.totalDurationSec,
    timings: buildTimingsFromScenes(syncedScenes),
    syncNoteBn: `প্রতিটি বাক্যের প্রকৃত অডিও দৈর্ঘ্য পরিমাপ করে মোট ${merged.totalDurationSec.toFixed(1)} সেকেন্ডে সিঙ্ক করা হয়েছে।`,
  };
}
