import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  Film,
  Music,
  Scissors,
  Trash2,
  Volume2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { VISUAL_TEMPLATES } from '../data/templates';
import { buildTimingsFromScenes } from '../engine/audioSync';
import { SceneItem, StudioProject, VisualTemplate } from '../types/studio';
import { VideoCanvasPlayer } from './VideoCanvasPlayer';

interface TimelineEditorViewProps {
  project: StudioProject;
  customTemplates: VisualTemplate[];
  onChangeProject: (updated: StudioProject) => void;
  onGoToExport: () => void;
}

export const TimelineEditorView: React.FC<TimelineEditorViewProps> = ({
  project,
  customTemplates,
  onChangeProject,
  onGoToExport,
}) => {
  const [pxPerSec, setPxPerSec] = useState(56);
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(
    () => project.scenes[0]?.id || null
  );
  const [seekSignal, setSeekSignal] = useState<{
    timeSec: number;
    nonce: number;
  } | null>(null);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);

  const resizeStateRef = useRef<{
    sceneId: string;
    startX: number;
    origDur: number;
  } | null>(null);

  const allTemplates = useMemo(
    () => [...customTemplates, ...VISUAL_TEMPLATES],
    [customTemplates]
  );

  const timelineItems = useMemo(() => {
    let cursor = 0;
    return project.scenes.map((sc, idx) => {
      const startSec = cursor;
      const dur = Math.max(1.5, sc.durationSec);
      cursor += dur;
      const tpl = allTemplates.find((t) => t.id === (sc.templateId || project.templateId));
      return {
        scene: sc,
        idx,
        startSec,
        endSec: cursor,
        durationSec: dur,
        accentColor: sc.accentColor || tpl?.accentColor || '#F59E0B',
        templateName: tpl?.nameBn || 'ডিফল্ট',
      };
    });
  }, [project.scenes, project.templateId, allTemplates]);

  const totalDuration = useMemo(
    () => timelineItems.reduce((s, item) => s + item.durationSec, 0),
    [timelineItems]
  );

  const commitScenes = (nextScenes: SceneItem[]) => {
    const reindexed = nextScenes.map((s, i) => ({ ...s, index: i }));
    onChangeProject({
      ...project,
      scenes: reindexed,
      voice: {
        ...project.voice,
        sceneAudioTimings: buildTimingsFromScenes(reindexed),
      },
      updatedAt: Date.now(),
    });
  };

  const selectedIndex = project.scenes.findIndex((s) => s.id === selectedSceneId);
  const activeIdx = selectedIndex >= 0 ? selectedIndex : 0;
  const activeScene = project.scenes[activeIdx] || null;

  const jumpToTime = (sec: number, sceneId?: string) => {
    if (sceneId) setSelectedSceneId(sceneId);
    setSeekSignal({ timeSec: sec, nonce: Date.now() });
  };

  const handleResizeDuration = (sceneId: string, newDur: number) => {
    const next = project.scenes.map((sc) => {
      if (sc.id !== sceneId) return sc;
      const minAllowed = sc.speechDurationSec ? Math.max(2, sc.speechDurationSec) : 2;
      const clamped = Math.max(minAllowed, Math.min(30, Number(newDur.toFixed(1))));
      return {
        ...sc,
        durationSec: clamped,
        subtitleEndOffsetSec: clamped,
      };
    });
    commitScenes(next);
  };

  const handleMoveScene = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= project.scenes.length) return;
    const copy = [...project.scenes];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    commitScenes(copy);
  };

  const handleDuplicateScene = (idx: number) => {
    const orig = project.scenes[idx];
    if (!orig) return;
    const copy: SceneItem = {
      ...orig,
      id: `scene_${Date.now()}_dup`,
      title: `${orig.title} (কপি)`,
    };
    const next = [...project.scenes];
    next.splice(idx + 1, 0, copy);
    commitScenes(next);
    setSelectedSceneId(copy.id);
  };

  const handleSplitScene = (idx: number) => {
    const orig = project.scenes[idx];
    if (!orig) return;
    const words = orig.narration.trim().split(/\s+/);
    const halfWords = Math.max(1, Math.ceil(words.length / 2));
    const partA = words.slice(0, halfWords).join(' ') || orig.narration;
    const partB = words.slice(halfWords).join(' ') || orig.narration;
    const halfDur = Math.max(2, Number((orig.durationSec / 2).toFixed(1)));

    const firstHalf: SceneItem = {
      ...orig,
      narration: partA,
      subtitle: partA,
      durationSec: halfDur,
      speechDurationSec: undefined,
      subtitleEndOffsetSec: halfDur,
    };
    const secondHalf: SceneItem = {
      ...orig,
      id: `scene_${Date.now()}_split`,
      title: `${orig.title} (অংশ ২)`,
      narration: partB,
      subtitle: partB,
      durationSec: halfDur,
      speechDurationSec: undefined,
      subtitleStartOffsetSec: 0,
      subtitleEndOffsetSec: halfDur,
    };

    const next = [...project.scenes];
    next.splice(idx, 1, firstHalf, secondHalf);
    commitScenes(next);
    setSelectedSceneId(secondHalf.id);
  };

  const handleDeleteScene = (idx: number) => {
    if (project.scenes.length <= 1) return;
    const next = project.scenes.filter((_, i) => i !== idx);
    commitScenes(next);
    setSelectedSceneId(next[Math.min(idx, next.length - 1)]?.id || null);
  };

  const startHandlePointerDown = (
    e: React.PointerEvent,
    sceneId: string,
    origDur: number
  ) => {
    e.stopPropagation();
    resizeStateRef.current = { sceneId, startX: e.clientX, origDur };
    const onMove = (ev: PointerEvent) => {
      const st = resizeStateRef.current;
      if (!st) return;
      const dx = ev.clientX - st.startX;
      const deltaSec = dx / pxPerSec;
      handleResizeDuration(st.sceneId, st.origDur + deltaSec);
    };
    const onUp = () => {
      resizeStateRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const timelineWidthPx = Math.max(640, Math.ceil(totalDuration * pxPerSec) + 40);
  const playheadLeftPx = Math.min(timelineWidthPx - 4, currentTimeSec * pxPerSec);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-100">
            অ্যাডভান্সড মাল্টি-ট্র্যাক টাইমলাইন এডিটর
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            দৃশ্যের সময়কাল টেনে বা বাটনে পরিবর্তন করুন, স্প্লিট/ডুপ্লিকেট/রিঅর্ডার করুন এবং অডিও ও সাবটাইটেল ট্র্যাক নিয়ন্ত্রণ করুন।
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToExport}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Film className="w-4 h-4" />
          <span>পূর্ণ ভিডিও এক্সপোর্ট করুন</span>
        </button>
      </div>

      {/* Live Video Preview + Selected Scene Quick Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7">
          <VideoCanvasPlayer
            project={project}
            customTemplates={customTemplates}
            compact
            seekSignal={seekSignal}
            onTimeTick={(t) => setCurrentTimeSec(t)}
          />
        </div>

        <div className="lg:col-span-5 bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4">
          {activeScene ? (
            <>
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                <div>
                  <span className="text-[11px] font-mono-tabular text-amber-400">
                    নির্বাচিত সিন #{activeIdx + 1}
                  </span>
                  <h2 className="text-sm font-semibold text-slate-100 truncate">
                    {activeScene.title}
                  </h2>
                </div>
                <span className="text-xs font-mono-tabular text-slate-300">
                  {activeScene.durationSec.toFixed(1)}s
                </span>
              </div>

              <p className="text-xs text-slate-300 bg-[#0B0F17] border border-slate-800 rounded-lg p-3 leading-relaxed">
                {activeScene.narration}
              </p>

              <div className="space-y-2">
                <label className="block text-[11px] text-slate-400 font-mono-tabular">
                  দৃশ্যের সময়কাল: {activeScene.durationSec.toFixed(1)} সেকেন্ড
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleResizeDuration(
                        activeScene.id,
                        activeScene.durationSec - 0.5
                      )
                    }
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                  >
                    -0.5s
                  </button>
                  <input
                    type="range"
                    min={2}
                    max={25}
                    step={0.5}
                    value={activeScene.durationSec}
                    onChange={(e) =>
                      handleResizeDuration(
                        activeScene.id,
                        Number(e.target.value)
                      )
                    }
                    className="flex-1 accent-amber-500 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleResizeDuration(
                        activeScene.id,
                        activeScene.durationSec + 0.5
                      )
                    }
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                  >
                    +0.5s
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  disabled={activeIdx === 0}
                  onClick={() => handleMoveScene(activeIdx, -1)}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-xs text-slate-200 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>বামে সরান</span>
                </button>
                <button
                  type="button"
                  disabled={activeIdx === project.scenes.length - 1}
                  onClick={() => handleMoveScene(activeIdx, 1)}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-xs text-slate-200 cursor-pointer"
                >
                  <span>ডানে সরান</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleSplitScene(activeIdx)}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-amber-300 cursor-pointer"
                >
                  <Scissors className="w-3.5 h-3.5" />
                  <span>স্প্লিট করুন</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicateScene(activeIdx)}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>ডুপ্লিকেট</span>
                </button>
                <button
                  type="button"
                  disabled={project.scenes.length <= 1}
                  onClick={() => handleDeleteScene(activeIdx)}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-rose-900/60 disabled:opacity-35 text-xs text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>সিন মুছুন</span>
                </button>
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-400 py-8 text-center">
              টাইমলাইনে কোনো দৃশ্য নেই।
            </p>
          )}
        </div>
      </div>

      {/* Horizontal Multi-Track Timeline */}
      <section className="bg-[#111827] border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-800">
          <div className="text-xs text-slate-300 font-mono-tabular">
            মোট দৃশ্য: {project.scenes.length} · মোট দৈর্ঘ্য: {totalDuration.toFixed(1)}s · প্লেহেড:{' '}
            {currentTimeSec.toFixed(1)}s
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPxPerSec((z) => Math.max(24, z - 12))}
              title="জুম আউট"
              className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <input
              type="range"
              min={24}
              max={120}
              step={4}
              value={pxPerSec}
              onChange={(e) => setPxPerSec(Number(e.target.value))}
              className="w-24 accent-amber-500 cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setPxPerSec((z) => Math.min(120, z + 12))}
              title="জুম ইন"
              className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <div
            className="relative bg-[#070A10] border border-slate-800 rounded-lg p-3 space-y-2.5"
            style={{ width: `${timelineWidthPx}px` }}
          >
            {/* Playhead vertical marker */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-amber-400 z-20 pointer-events-none"
              style={{ left: `${playheadLeftPx + 12}px` }}
            />

            {/* Time Ruler */}
            <div className="relative h-5 border-b border-slate-800 flex items-center text-[10px] font-mono-tabular text-slate-500">
              {Array.from({ length: Math.ceil(totalDuration) + 1 }).map((_, sec) =>
                sec % 2 === 0 ? (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => jumpToTime(sec)}
                    style={{ left: `${sec * pxPerSec}px` }}
                    className="absolute top-0 hover:text-amber-400 cursor-pointer"
                  >
                    |{sec}s
                  </button>
                ) : null
              )}
            </div>

            {/* Track 1: Video Scenes */}
            <div>
              <div className="text-[10px] text-slate-400 mb-1">
                ভিডিও দৃশ্য ট্র্যাক (ডান প্রান্ত টেনে সময় বদলান)
              </div>
              <div className="flex items-stretch h-16">
                {timelineItems.map((item) => {
                  const widthPx = Math.max(54, item.durationSec * pxPerSec);
                  const isSel = item.scene.id === activeScene?.id;
                  return (
                    <div
                      key={item.scene.id}
                      onClick={() => jumpToTime(item.startSec + 0.05, item.scene.id)}
                      style={{
                        width: `${widthPx}px`,
                        borderColor: isSel ? '#F59E0B' : '#1E293B',
                      }}
                      className={`relative shrink-0 h-full rounded-md border-2 bg-[#111827] px-2 py-1.5 mr-0.5 overflow-hidden cursor-pointer select-none flex flex-col justify-between ${
                        isSel ? 'ring-1 ring-amber-400/50' : ''
                      }`}
                    >
                      <div
                        className="absolute inset-x-0 top-0 h-1"
                        style={{ backgroundColor: item.accentColor }}
                      />
                      <div className="text-[11px] font-semibold text-slate-100 truncate pt-0.5">
                        #{item.idx + 1} {item.scene.title}
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono-tabular">
                        <span className="truncate max-w-[70%]">{item.templateName}</span>
                        <span>{item.durationSec.toFixed(1)}s</span>
                      </div>

                      {/* Resize right edge handle */}
                      <div
                        onPointerDown={(e) =>
                          startHandlePointerDown(e, item.scene.id, item.durationSec)
                        }
                        title="টেনে দৃশ্যের সময় পরিবর্তন করুন"
                        className="absolute right-0 top-0 bottom-0 w-2 bg-amber-500/20 hover:bg-amber-400 cursor-ew-resize"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Track 2: Subtitles */}
            <div>
              <div className="text-[10px] text-slate-400 mb-1">
                সাবটাইটেল ট্র্যাক
              </div>
              <div className="flex items-center h-9">
                {timelineItems.map((item) => {
                  const widthPx = Math.max(54, item.durationSec * pxPerSec);
                  return (
                    <div
                      key={`sub_${item.scene.id}`}
                      onClick={() => jumpToTime(item.startSec + 0.05, item.scene.id)}
                      style={{ width: `${widthPx}px` }}
                      className="shrink-0 h-full mr-0.5 rounded bg-slate-900/90 border border-slate-800 px-2 flex items-center text-[10px] text-slate-300 truncate cursor-pointer"
                    >
                      {project.subtitlesEnabled ? item.scene.subtitle : 'সাবটাইটেল বন্ধ'}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Track 3: Audio (Voice + SFX + Music) */}
            <div>
              <div className="text-[10px] text-slate-400 mb-1">
                অডিও, ভয়েসওভার ও SFX ট্র্যাক
              </div>
              <div className="flex items-center h-9 mb-1">
                {timelineItems.map((item) => {
                  const widthPx = Math.max(54, item.durationSec * pxPerSec);
                  const hasEpVoice = Boolean(item.scene.voiceoverDataUrl);
                  const hasSfx = item.scene.sfxId && item.scene.sfxId !== 'none';
                  return (
                    <div
                      key={`aud_${item.scene.id}`}
                      style={{ width: `${widthPx}px` }}
                      className="shrink-0 h-full mr-0.5 rounded bg-emerald-950/40 border border-emerald-800/50 px-2 flex items-center gap-1.5 text-[10px] text-emerald-200 truncate"
                    >
                      <Volume2 className="w-3 h-3 shrink-0 text-emerald-400" />
                      <span className="truncate">
                        {hasEpVoice
                          ? item.scene.voiceoverName || 'ভয়েস'
                          : project.voice.uploadedAudioName || 'ভয়েস'}
                        {hasSfx ? ` · SFX:${item.scene.sfxId}` : ''}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="h-7 rounded bg-indigo-950/35 border border-indigo-800/40 px-2.5 flex items-center gap-2 text-[10px] text-indigo-200">
                <Music className="w-3 h-3 text-indigo-400 shrink-0" />
                <span>
                  {project.music.enabled
                    ? `ব্যাকগ্রাউন্ড মিউজিক: ${project.music.trackId} (${Math.round(project.music.volume * 100)}%)`
                    : 'ব্যাকগ্রাউন্ড মিউজিক বন্ধ'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
