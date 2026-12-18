import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import {
  decodeDataUrlToAudioBuffer,
  renderProceduralTrackBuffer,
  renderSfxBuffer,
} from './audioEngine';
import {
  getTotalDuration,
  preloadProjectImages,
  renderProjectFrameAtTime,
} from './canvasRenderer';
import { getDimensions, StudioProject, VisualTemplate } from '../types/studio';

export interface ExportProgress {
  percent: number;
  currentFrame: number;
  totalFrames: number;
  phaseBn: string;
}

export interface ExportResult {
  blob: Blob;
  format: 'webm' | 'mp4';
  mimeType: string;
  fileName: string;
  durationSec: number;
  width: number;
  height: number;
  noteBn?: string;
}

function sanitizeFileName(title: string): string {
  const cleaned = title
    .trim()
    .replace(/[^\u0980-\u09FFa-zA-Z0-9\s_-]/g, '')
    .replace(/\s+/g, '_');
  return cleaned || 'sajib_motion_video';
}

async function buildMixedAudioBuffer(
  project: StudioProject,
  durationSec: number,
  sampleRate = 44100
): Promise<AudioBuffer | null> {
  const hasMusic = project.music.enabled;
  const hasVoiceAudio =
    (project.voice.mode === 'provider-tts' ||
      project.voice.mode === 'uploaded-audio' ||
      project.voice.mode === 'recorded-audio') &&
    Boolean(project.voice.uploadedAudioDataUrl);
  const hasSceneVoiceover = project.scenes.some((s) =>
    Boolean(s.voiceoverDataUrl)
  );
  const hasSfx = project.scenes.some((s) => s.sfxId && s.sfxId !== 'none');

  if (!hasMusic && !hasVoiceAudio && !hasSceneVoiceover && !hasSfx) {
    return null;
  }

  const OfflineCtx =
    window.OfflineAudioContext ||
    (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext })
      .webkitOfflineAudioContext;

  if (!OfflineCtx) {
    return null;
  }

  const totalSamples = Math.max(1, Math.ceil(durationSec * sampleRate));
  const offline = new OfflineCtx(2, totalSamples, sampleRate);

  if (hasMusic) {
    const musicBuf = renderProceduralTrackBuffer(
      offline,
      project.music.trackId,
      durationSec,
      project.music.fadeInSec ?? 0.8,
      project.music.fadeOutSec ?? 1.2
    );
    const musicSrc = offline.createBufferSource();
    musicSrc.buffer = musicBuf;
    const musicGain = offline.createGain();
    musicGain.gain.value = Math.max(0, Math.min(1, project.music.volume));
    musicSrc.connect(musicGain);
    musicGain.connect(offline.destination);
    musicSrc.start(0);
  }

  if (hasVoiceAudio && project.voice.uploadedAudioDataUrl) {
    const voiceBuf = await decodeDataUrlToAudioBuffer(
      offline,
      project.voice.uploadedAudioDataUrl
    );
    if (voiceBuf) {
      const trimStart = Math.max(
        0,
        Math.min(project.voice.trimStartSec ?? 0, voiceBuf.duration - 0.1)
      );
      const rawTrimEnd = project.voice.trimEndSec ?? 0;
      const trimEnd =
        rawTrimEnd > trimStart + 0.1 && rawTrimEnd <= voiceBuf.duration
          ? rawTrimEnd
          : voiceBuf.duration;
      const playableDur = Math.max(0.1, trimEnd - trimStart);
      const rate =
        project.voice.mode === 'provider-tts' ? 1.0 : project.voice.rate || 1.0;

      const voiceSrc = offline.createBufferSource();
      voiceSrc.buffer = voiceBuf;
      voiceSrc.playbackRate.value = rate;

      const voiceGain = offline.createGain();
      const targetVol = Math.max(0, Math.min(1.5, project.voice.volume));
      const fi = Math.min(project.voice.fadeInSec ?? 0.15, playableDur * 0.4);
      const fo = Math.min(project.voice.fadeOutSec ?? 0.25, playableDur * 0.4);
      const outputDur = playableDur / rate;

      if (fi > 0.02) {
        voiceGain.gain.setValueAtTime(0.001, 0);
        voiceGain.gain.linearRampToValueAtTime(targetVol, fi);
      } else {
        voiceGain.gain.setValueAtTime(targetVol, 0);
      }

      if (fo > 0.02 && outputDur > fo) {
        voiceGain.gain.setValueAtTime(targetVol, outputDur - fo);
        voiceGain.gain.linearRampToValueAtTime(0.001, outputDur);
      }

      voiceSrc.connect(voiceGain);
      voiceGain.connect(offline.destination);
      voiceSrc.start(0, trimStart, playableDur);
    }
  }

  // Schedule per-scene / per-episode voiceovers and Sound Effects (SFX)
  let sceneStartSec = 0;
  const masterSfxVol = project.sfxVolume ?? 0.65;

  for (const scene of project.scenes) {
    const sceneDur = Math.max(1, scene.durationSec);

    if (scene.voiceoverDataUrl) {
      const scBuf = await decodeDataUrlToAudioBuffer(
        offline,
        scene.voiceoverDataUrl
      );
      if (scBuf) {
        const scSrc = offline.createBufferSource();
        scSrc.buffer = scBuf;
        const scGain = offline.createGain();
        scGain.gain.value = Math.max(0, Math.min(1.5, project.voice.volume));
        scSrc.connect(scGain);
        scGain.connect(offline.destination);
        scSrc.start(sceneStartSec);
      }
    }

    if (scene.sfxId && scene.sfxId !== 'none') {
      const sfxBuf = renderSfxBuffer(offline, scene.sfxId);
      if (sfxBuf) {
        const sfxSrc = offline.createBufferSource();
        sfxSrc.buffer = sfxBuf;
        const sfxGain = offline.createGain();
        sfxGain.gain.value = Math.max(
          0,
          Math.min(1.2, (scene.sfxVolume ?? 1) * masterSfxVol)
        );
        sfxSrc.connect(sfxGain);
        sfxGain.connect(offline.destination);
        sfxSrc.start(sceneStartSec);
      }
    }

    sceneStartSec += sceneDur;
  }

  return await offline.startRendering();
}

export function getBrowserExportCapabilities(): {
  webmSupported: boolean;
  mp4WebCodecsSupported: boolean;
  mp4MediaRecorderSupported: boolean;
} {
  const hasMediaRecorder = typeof MediaRecorder !== 'undefined';
  const webmSupported =
    hasMediaRecorder &&
    (MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus') ||
      MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus') ||
      MediaRecorder.isTypeSupported('video/webm'));

  const mp4WebCodecsSupported =
    typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';

  const mp4MediaRecorderSupported =
    hasMediaRecorder &&
    (MediaRecorder.isTypeSupported('video/mp4;codecs=avc1') ||
      MediaRecorder.isTypeSupported('video/mp4'));

  return {
    webmSupported,
    mp4WebCodecsSupported,
    mp4MediaRecorderSupported,
  };
}

export async function exportProjectWebM(params: {
  project: StudioProject;
  customTemplates?: VisualTemplate[];
  previewCanvas?: HTMLCanvasElement | null;
  signal?: AbortSignal;
  onProgress: (p: ExportProgress) => void;
}): Promise<ExportResult> {
  const { project, customTemplates = [], previewCanvas, signal, onProgress } = params;
  const { width, height } = getDimensions(project.aspectRatio, project.resolution);
  const fps = 30;
  const durationSec = Math.max(2, getTotalDuration(project.scenes));
  const totalFrames = Math.ceil(durationSec * fps);

  if (typeof MediaRecorder === 'undefined') {
    throw new Error('এই ব্রাউজারে MediaRecorder API সমর্থিত নয়।');
  }

  const mimeCandidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9',
    'video/webm',
  ];
  const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m));
  if (!mimeType) {
    throw new Error('এই ব্রাউজারে WebM ভিডিও রেকর্ডিং কোডেক পাওয়া যায়নি।');
  }

  onProgress({
    percent: 1,
    currentFrame: 0,
    totalFrames,
    phaseBn: 'ছবি ও অডিও ট্র্যাক প্রস্তুত করা হচ্ছে...',
  });

  await preloadProjectImages(project);

  const canvas = previewCanvas || document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D ক্যানভাস কনটেক্সট তৈরি করা যায়নি।');
  }

  const mixedAudio = await buildMixedAudioBuffer(project, durationSec, 44100);
  const videoStream = canvas.captureStream(fps);
  const combinedStream = new MediaStream(videoStream.getVideoTracks());

  let liveAudioCtx: AudioContext | null = null;
  let audioSource: AudioBufferSourceNode | null = null;

  if (mixedAudio) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      liveAudioCtx = new AudioCtx();
      if (liveAudioCtx.state === 'suspended') {
        await liveAudioCtx.resume().catch(() => {});
      }
      const dest = liveAudioCtx.createMediaStreamDestination();
      audioSource = liveAudioCtx.createBufferSource();
      audioSource.buffer = mixedAudio;
      audioSource.connect(dest);
      dest.stream.getAudioTracks().forEach((t) => combinedStream.addTrack(t));
    }
  }

  const chunks: Blob[] = [];
  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: project.resolution === '1080p' ? 5_000_000 : 2_800_000,
  });

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  return await new Promise<ExportResult>((resolve, reject) => {
    let cancelled = false;
    let frame = 0;

    const cleanup = () => {
      try {
        audioSource?.stop();
      } catch {
        // ignore
      }
      if (liveAudioCtx) {
        void liveAudioCtx.close().catch(() => {});
      }
      combinedStream.getTracks().forEach((t) => t.stop());
    };

    const onAbort = () => {
      cancelled = true;
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
      cleanup();
      reject(new Error('ভিডিও রেন্ডারিং বাতিল করা হয়েছে।'));
    };

    if (signal) {
      if (signal.aborted) {
        onAbort();
        return;
      }
      signal.addEventListener('abort', onAbort, { once: true });
    }

    recorder.onerror = () => {
      cleanup();
      reject(new Error('MediaRecorder দিয়ে ভিডিও রেকর্ডিং ব্যর্থ হয়েছে।'));
    };

    recorder.onstop = () => {
      if (cancelled) return;
      cleanup();
      const blob = new Blob(chunks, { type: mimeType });
      if (blob.size === 0) {
        reject(new Error('WebM রেন্ডার থেকে কোনো ভিডিও ফ্রেম পাওয়া যায়নি।'));
        return;
      }
      resolve({
        blob,
        format: 'webm',
        mimeType,
        fileName: `${sanitizeFileName(project.title)}.webm`,
        durationSec,
        width,
        height,
      });
    };

    renderProjectFrameAtTime(ctx, width, height, project, 0, customTemplates);
    recorder.start(250);
    audioSource?.start(0);

    const startWall = performance.now();
    const frameIntervalMs = 1000 / fps;

    const tick = () => {
      if (cancelled) return;
      const elapsedSec = (performance.now() - startWall) / 1000;
      if (elapsedSec >= durationSec || frame >= totalFrames) {
        onProgress({
          percent: 99,
          currentFrame: totalFrames,
          totalFrames,
          phaseBn: 'ফাইল চূড়ান্ত করা হচ্ছে...',
        });
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
        return;
      }

      renderProjectFrameAtTime(ctx, width, height, project, elapsedSec, customTemplates);
      frame = Math.min(totalFrames, Math.floor(elapsedSec * fps));
      onProgress({
        percent: Math.min(98, Math.round((elapsedSec / durationSec) * 96) + 2),
        currentFrame: frame,
        totalFrames,
        phaseBn: 'WebM ভিডিও ও অডিও সিঙ্ক রেন্ডার হচ্ছে...',
      });

      setTimeout(tick, frameIntervalMs);
    };

    setTimeout(tick, frameIntervalMs);
  });
}

async function exportMP4ViaMediaRecorder(params: {
  project: StudioProject;
  customTemplates: VisualTemplate[];
  previewCanvas?: HTMLCanvasElement | null;
  signal?: AbortSignal;
  onProgress: (p: ExportProgress) => void;
  mimeType: string;
}): Promise<ExportResult> {
  const { project, customTemplates, previewCanvas, signal, onProgress, mimeType } =
    params;
  const { width, height } = getDimensions(project.aspectRatio, project.resolution);
  const fps = 30;
  const durationSec = Math.max(2, getTotalDuration(project.scenes));
  const totalFrames = Math.ceil(durationSec * fps);

  onProgress({
    percent: 2,
    currentFrame: 0,
    totalFrames,
    phaseBn: 'MP4 (MediaRecorder) অডিও ও দৃশ্য প্রস্তুত হচ্ছে...',
  });

  await preloadProjectImages(project);
  const canvas = previewCanvas || document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D ক্যানভাস কনটেক্সট তৈরি করা যায়নি।');
  }

  const mixedAudio = await buildMixedAudioBuffer(project, durationSec, 44100);
  const videoStream = canvas.captureStream(fps);
  const combinedStream = new MediaStream(videoStream.getVideoTracks());

  let liveAudioCtx: AudioContext | null = null;
  let audioSource: AudioBufferSourceNode | null = null;

  if (mixedAudio) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      liveAudioCtx = new AudioCtx();
      if (liveAudioCtx.state === 'suspended') {
        await liveAudioCtx.resume().catch(() => {});
      }
      const dest = liveAudioCtx.createMediaStreamDestination();
      audioSource = liveAudioCtx.createBufferSource();
      audioSource.buffer = mixedAudio;
      audioSource.connect(dest);
      dest.stream.getAudioTracks().forEach((t) => combinedStream.addTrack(t));
    }
  }

  const chunks: Blob[] = [];
  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: project.resolution === '1080p' ? 5_000_000 : 2_800_000,
  });

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  return await new Promise<ExportResult>((resolve, reject) => {
    let cancelled = false;
    let frame = 0;

    const cleanup = () => {
      try {
        audioSource?.stop();
      } catch {
        // ignore
      }
      if (liveAudioCtx) void liveAudioCtx.close().catch(() => {});
      combinedStream.getTracks().forEach((t) => t.stop());
    };

    const onAbort = () => {
      cancelled = true;
      if (recorder.state !== 'inactive') recorder.stop();
      cleanup();
      reject(new Error('MP4 রেন্ডারিং বাতিল করা হয়েছে।'));
    };

    if (signal) {
      if (signal.aborted) {
        onAbort();
        return;
      }
      signal.addEventListener('abort', onAbort, { once: true });
    }

    recorder.onerror = () => {
      cleanup();
      reject(new Error('MediaRecorder দিয়ে MP4 তৈরি করা যায়নি।'));
    };

    recorder.onstop = () => {
      if (cancelled) return;
      cleanup();
      const blob = new Blob(chunks, { type: mimeType });
      if (blob.size === 0) {
        reject(new Error('MP4 রেন্ডার থেকে কোনো ভিডিও ডেটা পাওয়া যায়নি।'));
        return;
      }
      resolve({
        blob,
        format: 'mp4',
        mimeType,
        fileName: `${sanitizeFileName(project.title)}.mp4`,
        durationSec,
        width,
        height,
      });
    };

    renderProjectFrameAtTime(ctx, width, height, project, 0, customTemplates);
    recorder.start(250);
    audioSource?.start(0);

    const startWall = performance.now();
    const frameIntervalMs = 1000 / fps;

    const tick = () => {
      if (cancelled) return;
      const elapsedSec = (performance.now() - startWall) / 1000;
      if (elapsedSec >= durationSec || frame >= totalFrames) {
        onProgress({
          percent: 99,
          currentFrame: totalFrames,
          totalFrames,
          phaseBn: 'MP4 ফাইল চূড়ান্ত করা হচ্ছে...',
        });
        if (recorder.state !== 'inactive') recorder.stop();
        return;
      }
      renderProjectFrameAtTime(ctx, width, height, project, elapsedSec, customTemplates);
      frame = Math.min(totalFrames, Math.floor(elapsedSec * fps));
      onProgress({
        percent: Math.min(98, Math.round((elapsedSec / durationSec) * 96) + 2),
        currentFrame: frame,
        totalFrames,
        phaseBn: 'MP4 ভিডিও ও অডিও রেন্ডার হচ্ছে...',
      });
      setTimeout(tick, frameIntervalMs);
    };

    setTimeout(tick, frameIntervalMs);
  });
}

export async function exportProjectMP4(params: {
  project: StudioProject;
  customTemplates?: VisualTemplate[];
  previewCanvas?: HTMLCanvasElement | null;
  signal?: AbortSignal;
  onProgress: (p: ExportProgress) => void;
}): Promise<ExportResult> {
  const { project, customTemplates = [], previewCanvas, signal, onProgress } = params;
  const { width, height } = getDimensions(project.aspectRatio, project.resolution);
  const fps = 30;
  const durationSec = Math.max(2, getTotalDuration(project.scenes));
  const totalFrames = Math.ceil(durationSec * fps);

  const mp4RecorderMime =
    typeof MediaRecorder !== 'undefined'
      ? ['video/mp4;codecs=avc1', 'video/mp4'].find((m) =>
          MediaRecorder.isTypeSupported(m)
        )
      : undefined;

  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
    if (mp4RecorderMime) {
      return exportMP4ViaMediaRecorder({
        project,
        customTemplates,
        previewCanvas,
        signal,
        onProgress,
        mimeType: mp4RecorderMime,
      });
    }
    throw new Error(
      'এই ব্রাউজারে WebCodecs (VideoEncoder) অথবা নেটিভ MP4 রেকর্ডার সমর্থিত নয়, তাই MP4 এনকোডিং সম্ভব নয়। অনুগ্রহ করে WebM ফরম্যাটে এক্সপোর্ট করুন।'
    );
  }

  const codecCandidates = ['avc1.42002a', 'avc1.4d002a', 'avc1.42001f'];
  let chosenVideoCodec: string | null = null;
  for (const codec of codecCandidates) {
    const support = await VideoEncoder.isConfigSupported({
      codec,
      width,
      height,
      bitrate: project.resolution === '1080p' ? 5_000_000 : 2_800_000,
      framerate: fps,
    });
    if (support.supported) {
      chosenVideoCodec = codec;
      break;
    }
  }

  if (!chosenVideoCodec) {
    if (mp4RecorderMime) {
      return exportMP4ViaMediaRecorder({
        project,
        customTemplates,
        previewCanvas,
        signal,
        onProgress,
        mimeType: mp4RecorderMime,
      });
    }
    throw new Error(
      'এই ব্রাউজারে H.264 (avc1) MP4 এনকোডার সক্রিয় নেই। অনুগ্রহ করে WebM এক্সপোর্ট ব্যবহার করুন।'
    );
  }

  onProgress({
    percent: 2,
    currentFrame: 0,
    totalFrames,
    phaseBn: 'MP4 এনকোডার, ছবি ও অডিও প্রস্তুত করা হচ্ছে...',
  });

  await preloadProjectImages(project);

  const mixedAudio = await buildMixedAudioBuffer(project, durationSec, 44100);
  let includeAudio = false;

  if (
    mixedAudio &&
    typeof AudioEncoder !== 'undefined' &&
    typeof AudioData !== 'undefined'
  ) {
    try {
      const audioSupport = await AudioEncoder.isConfigSupported({
        codec: 'mp4a.40.2',
        numberOfChannels: 2,
        sampleRate: 44100,
        bitrate: 128_000,
      });
      includeAudio = Boolean(audioSupport.supported);
    } catch {
      includeAudio = false;
    }
  }

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width,
      height,
    },
    audio: includeAudio
      ? {
          codec: 'aac',
          numberOfChannels: 2,
          sampleRate: 44100,
        }
      : undefined,
    fastStart: 'in-memory',
  });

  let encoderError: Error | null = null;

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      encoderError =
        err instanceof Error ? err : new Error('VideoEncoder error');
    },
  });

  videoEncoder.configure({
    codec: chosenVideoCodec,
    width,
    height,
    bitrate: project.resolution === '1080p' ? 5_000_000 : 2_800_000,
    framerate: fps,
  });

  let audioEncoder: AudioEncoder | null = null;
  if (includeAudio && mixedAudio) {
    audioEncoder = new AudioEncoder({
      output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
      error: (err) => {
        encoderError =
          err instanceof Error ? err : new Error('AudioEncoder error');
      },
    });
    audioEncoder.configure({
      codec: 'mp4a.40.2',
      numberOfChannels: 2,
      sampleRate: 44100,
      bitrate: 128_000,
    });
  }

  const canvas = previewCanvas || document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D ক্যানভাস কনটেক্সট তৈরি করা যায়নি।');
  }

  for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
    if (signal?.aborted) {
      videoEncoder.close();
      audioEncoder?.close();
      throw new Error('MP4 রেন্ডারিং বাতিল করা হয়েছে।');
    }
    if (encoderError) {
      throw encoderError;
    }

    const tSec = frameIdx / fps;
    renderProjectFrameAtTime(ctx, width, height, project, tSec, customTemplates);

    const timestampUs = Math.round((frameIdx * 1_000_000) / fps);
    const frame = new VideoFrame(canvas, {
      timestamp: timestampUs,
      duration: Math.round(1_000_000 / fps),
    });

    videoEncoder.encode(frame, { keyFrame: frameIdx % 60 === 0 });
    frame.close();

    if (videoEncoder.encodeQueueSize > 6) {
      await new Promise((r) => setTimeout(r, 16));
    }

    if (frameIdx % 5 === 0 || frameIdx === totalFrames - 1) {
      onProgress({
        percent: Math.min(88, Math.round((frameIdx / totalFrames) * 84) + 4),
        currentFrame: frameIdx + 1,
        totalFrames,
        phaseBn: 'MP4 ভিডিও ফ্রেম এনকোড হচ্ছে...',
      });
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  await videoEncoder.flush();
  videoEncoder.close();

  if (includeAudio && audioEncoder && mixedAudio) {
    onProgress({
      percent: 91,
      currentFrame: totalFrames,
      totalFrames,
      phaseBn: 'অডিও ট্র্যাক যুক্ত করা হচ্ছে...',
    });

    const sampleRate = mixedAudio.sampleRate;
    const totalSamples = mixedAudio.length;
    const ch0 = mixedAudio.getChannelData(0);
    const ch1 = mixedAudio.getChannelData(1);
    const chunkFrames = 4096;

    for (let offset = 0; offset < totalSamples; offset += chunkFrames) {
      if (encoderError) throw encoderError;
      const count = Math.min(chunkFrames, totalSamples - offset);
      const planar = new Float32Array(count * 2);
      planar.set(ch0.subarray(offset, offset + count), 0);
      planar.set(ch1.subarray(offset, offset + count), count);

      const audioData = new AudioData({
        format: 'f32-planar',
        sampleRate,
        numberOfFrames: count,
        numberOfChannels: 2,
        timestamp: Math.round((offset * 1_000_000) / sampleRate),
        data: planar,
      });

      audioEncoder.encode(audioData);
      audioData.close();
    }
    await audioEncoder.flush();
    audioEncoder.close();
  }

  onProgress({
    percent: 98,
    currentFrame: totalFrames,
    totalFrames,
    phaseBn: 'MP4 ফাইল প্যাকেজ করা হচ্ছে...',
  });

  muxer.finalize();
  const blob = new Blob([target.buffer], { type: 'video/mp4' });

  return {
    blob,
    format: 'mp4',
    mimeType: 'video/mp4',
    fileName: `${sanitizeFileName(project.title)}.mp4`,
    durationSec,
    width,
    height,
    noteBn:
      mixedAudio && !includeAudio
        ? 'আপনার ব্রাউজারে AAC অডিও এনকোডার না থাকায় MP4 ভিডিওটি অডিও ছাড়া তৈরি হয়েছে। অডিওসহ পেতে WebM এক্সপোর্ট ব্যবহার করুন।'
        : undefined,
  };
}
