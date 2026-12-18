import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pause,
  Play,
  RotateCcw,
  Subtitles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  preloadDecodedAudioBuffer,
  speakBengaliText,
  stopSpeaking,
  StudioAudioPlayer,
} from '../engine/audioEngine';
import {
  getTotalDuration,
  preloadProjectImages,
  renderProjectFrameAtTime,
} from '../engine/canvasRenderer';
import { registerProjectFonts } from '../engine/fontLoader';
import { getDimensions, StudioProject, VisualTemplate } from '../types/studio';

interface VideoCanvasPlayerProps {
  project: StudioProject;
  customTemplates?: VisualTemplate[];
  onToggleSubtitles?: () => void;
  compact?: boolean;
  seekSignal?: { timeSec: number; nonce: number } | null;
  onTimeTick?: (timeSec: number, activeSceneIndex: number) => void;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const VideoCanvasPlayer: React.FC<VideoCanvasPlayerProps> = ({
  project,
  customTemplates = [],
  onToggleSubtitles,
  compact = false,
  seekSignal,
  onTimeTick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioPlayerRef = useRef<StudioAudioPlayer | null>(null);
  const activeSceneIndexRef = useRef<number>(0);
  const currentTimeRef = useRef<number>(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(false);

  const totalDuration = useMemo(
    () => Math.max(1, getTotalDuration(project.scenes)),
    [project.scenes]
  );

  const previewDims = useMemo(() => {
    return getDimensions(project.aspectRatio, '720p');
  }, [project.aspectRatio]);

  const sceneOffsets = useMemo(() => {
    let acc = 0;
    return project.scenes.map((scene) => {
      const start = acc;
      const dur = Math.max(1, scene.durationSec);
      acc += dur;
      return { start, end: acc, scene };
    });
  }, [project.scenes]);

  useEffect(() => {
    void preloadProjectImages(project);
    void preloadDecodedAudioBuffer(project.voice.uploadedAudioDataUrl);
    void registerProjectFonts(project);
    project.scenes.forEach((sc) => {
      if (sc.voiceoverDataUrl) {
        void preloadDecodedAudioBuffer(sc.voiceoverDataUrl);
      }
    });
  }, [project]);

  useEffect(() => {
    if (!seekSignal) return;
    const clamped = Math.max(0, Math.min(totalDuration, seekSignal.timeSec));
    setIsPlaying(false);
    currentTimeRef.current = clamped;
    setCurrentTime(clamped);
  }, [seekSignal, totalDuration]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = previewDims.width;
    canvas.height = previewDims.height;
  }, [previewDims]);

  useEffect(() => {
    if (isPlaying) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    currentTimeRef.current = currentTime;
    const { activeSceneIndex: idx } = renderProjectFrameAtTime(
      ctx,
      previewDims.width,
      previewDims.height,
      project,
      currentTime,
      customTemplates
    );
    if (idx >= 0 && idx !== activeSceneIndexRef.current) {
      activeSceneIndexRef.current = idx;
      setActiveSceneIndex(idx);
    }
    onTimeTick?.(currentTime, idx >= 0 ? idx : 0);
  }, [isPlaying, project, currentTime, previewDims, customTemplates, onTimeTick]);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    currentTimeRef.current = 0;
    activeSceneIndexRef.current = 0;
    setActiveSceneIndex(0);

    return () => {
      audioPlayerRef.current?.stopMusic();
      stopSpeaking();
    };
  }, [project.id]);

  useEffect(() => {
    if (!isPlaying) {
      audioPlayerRef.current?.stopMusic();
      stopSpeaking();
      return;
    }

    if (!audioPlayerRef.current) {
      audioPlayerRef.current = new StudioAudioPlayer();
    }

    const startOffset =
      currentTimeRef.current >= totalDuration - 0.05 ? 0 : currentTimeRef.current;

    if (project.music.enabled && !isMuted) {
      audioPlayerRef.current.startMusic(
        project.music.trackId,
        project.music.volume
      );
    }

    const hasGlobalAudioBufferVoice =
      (project.voice.mode === 'provider-tts' ||
        project.voice.mode === 'uploaded-audio' ||
        project.voice.mode === 'recorded-audio') &&
      Boolean(project.voice.uploadedAudioDataUrl) &&
      !isMuted;

    if (hasGlobalAudioBufferVoice && project.voice.uploadedAudioDataUrl) {
      void audioPlayerRef.current.startNarrationBuffer({
        dataUrl: project.voice.uploadedAudioDataUrl,
        offsetSec: startOffset,
        trimStartSec: project.voice.trimStartSec ?? 0,
        trimEndSec: project.voice.trimEndSec ?? 0,
        volume: project.voice.volume,
        fadeInSec: project.voice.fadeInSec ?? 0.15,
        fadeOutSec: project.voice.fadeOutSec ?? 0.25,
        rate:
          project.voice.mode === 'provider-tts'
            ? 1.0
            : project.voice.rate || 1.0,
      });
    }

    let rafId = 0;
    let lastPerf = performance.now();
    let lastUiSync = lastPerf;
    let simTime = startOffset;
    let lastTriggeredSceneIdx = -1;

    const step = (now: number) => {
      const dt = Math.min(0.1, (now - lastPerf) / 1000);
      lastPerf = now;
      simTime += dt;
      currentTimeRef.current = simTime;

      if (simTime >= totalDuration) {
        currentTimeRef.current = totalDuration;
        setCurrentTime(totalDuration);
        setIsPlaying(false);
        onTimeTick?.(totalDuration, Math.max(0, project.scenes.length - 1));
        return;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const { activeSceneIndex: idx } = renderProjectFrameAtTime(
            ctx,
            previewDims.width,
            previewDims.height,
            project,
            simTime,
            customTemplates
          );
          if (idx >= 0) {
            if (idx !== activeSceneIndexRef.current) {
              activeSceneIndexRef.current = idx;
              setActiveSceneIndex(idx);
            }
            if (idx !== lastTriggeredSceneIdx) {
              lastTriggeredSceneIdx = idx;
              const scene = project.scenes[idx];
              if (scene && !isMuted) {
                if (scene.sfxId && scene.sfxId !== 'none') {
                  audioPlayerRef.current?.playSfx(
                    scene.sfxId,
                    (scene.sfxVolume ?? 1) * (project.sfxVolume ?? 0.65)
                  );
                }

                if (scene.voiceoverDataUrl) {
                  const scStart = sceneOffsets[idx]?.start || 0;
                  const offsetInScene = Math.max(0, simTime - scStart);
                  void audioPlayerRef.current?.startNarrationBuffer({
                    dataUrl: scene.voiceoverDataUrl,
                    offsetSec: offsetInScene,
                    trimStartSec: 0,
                    trimEndSec: 0,
                    volume: project.voice.volume,
                    fadeInSec: 0.08,
                    fadeOutSec: 0.15,
                    rate: 1.0,
                  });
                } else if (
                  !hasGlobalAudioBufferVoice &&
                  project.voice.mode === 'browser-tts' &&
                  scene.narration
                ) {
                  speakBengaliText({
                    text: scene.narration,
                    voiceURI: project.voice.voiceURI,
                    rate: project.voice.rate,
                    pitch: project.voice.pitch,
                    volume: project.voice.volume,
                  });
                }
              }
            }
          }
        }
      }

      if (now - lastUiSync >= 66) {
        lastUiSync = now;
        setCurrentTime(simTime);
        onTimeTick?.(simTime, activeSceneIndexRef.current);
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      audioPlayerRef.current?.stopMusic();
      stopSpeaking();
    };
  }, [
    isPlaying,
    isMuted,
    project,
    previewDims,
    totalDuration,
    customTemplates,
    sceneOffsets,
    onTimeTick,
  ]);

  const handleTogglePlay = () => {
    if (!isPlaying && currentTimeRef.current >= totalDuration - 0.05) {
      currentTimeRef.current = 0;
      setCurrentTime(0);
    }
    setIsPlaying((prev) => !prev);
  };

  const handleRestart = () => {
    setIsPlaying(false);
    currentTimeRef.current = 0;
    activeSceneIndexRef.current = 0;
    setCurrentTime(0);
    setActiveSceneIndex(0);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    currentTimeRef.current = val;
    setCurrentTime(val);
    if (isPlaying) {
      setIsPlaying(false);
    }
  };

  const containerAspectClass =
    project.aspectRatio === '9:16'
      ? 'aspect-[9/16] max-h-[520px] mx-auto'
      : project.aspectRatio === '1:1'
        ? 'aspect-square max-h-[480px] mx-auto'
        : 'aspect-video w-full';

  return (
    <div className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden">
      <div
        className={`bg-[#070A10] flex items-center justify-center p-3 ${compact ? 'min-h-[260px]' : 'min-h-[340px]'}`}
      >
        <div
          className={`relative overflow-hidden rounded-lg border border-slate-800/80 shadow-2xl ${containerAspectClass}`}
        >
          <canvas
            ref={canvasRef}
            className="w-full h-full block object-contain"
          />
        </div>
      </div>

      <div className="p-4 border-t border-slate-800 space-y-3">
        {sceneOffsets.length > 0 && (
          <div className="flex gap-1 h-2 w-full rounded overflow-hidden bg-slate-900">
            {sceneOffsets.map((item, idx) => {
              const widthPct = ((item.end - item.start) / totalDuration) * 100;
              const isActive = idx === activeSceneIndex;
              return (
                <button
                  key={item.scene.id}
                  type="button"
                  title={`${idx + 1}. ${item.scene.title}`}
                  onClick={() => {
                    setIsPlaying(false);
                    const nextT = item.start + 0.05;
                    currentTimeRef.current = nextT;
                    setCurrentTime(nextT);
                  }}
                  style={{ width: `${widthPct}%` }}
                  className={`h-full transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-amber-400'
                      : 'bg-slate-700 hover:bg-slate-500'
                  }`}
                />
              );
            })}
          </div>
        )}

        <input
          type="range"
          min={0}
          max={totalDuration}
          step={0.05}
          value={Math.min(currentTime, totalDuration)}
          onChange={handleSeek}
          aria-label="ভিডিও টাইমলাইন"
          className="w-full accent-amber-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isPlaying ? 'বিরতি' : 'চালান'}</span>
            </button>

            <button
              type="button"
              onClick={handleRestart}
              title="শুরু থেকে দেখুন"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              title={isMuted ? 'শব্দ চালু করুন' : 'শব্দ বন্ধ করুন'}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>

            {onToggleSubtitles && (
              <button
                type="button"
                onClick={onToggleSubtitles}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  project.subtitlesEnabled
                    ? 'bg-slate-700 text-amber-300'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Subtitles className="w-4 h-4" />
                <span>সাবটাইটেল</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-400 font-mono-tabular">
            <span>
              দৃশ্য {project.scenes.length > 0 ? activeSceneIndex + 1 : 0}/
              {project.scenes.length}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {formatTime(currentTime)} / {formatTime(totalDuration)}
            </span>
            <span aria-hidden="true">·</span>
            <span>{project.aspectRatio}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
