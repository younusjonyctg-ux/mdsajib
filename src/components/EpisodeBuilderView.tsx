import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Film,
  ImagePlus,
  Layers,
  Mic,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { ANIMATION_PRESETS } from '../data/animationPresets';
import {
  BACKGROUND_LIBRARY,
  CHARACTER_LIBRARY,
  SFX_LIBRARY,
} from '../data/libraries';
import { VISUAL_TEMPLATES } from '../data/templates';
import { auditionSfx } from '../engine/audioEngine';
import { decodeAudioFileToAnalysis } from '../engine/audioSync';
import {
  episodeToPreviewProject,
  syncEpisodesToScenes,
} from '../engine/scriptPlanner';
import {
  BackgroundPresetId,
  CAMERA_LABELS,
  CameraMotion,
  CharacterId,
  EpisodeItem,
  SoundEffectId,
  StudioProject,
  TRANSITION_LABELS,
  TransitionType,
  VisualTemplate,
} from '../types/studio';
import { VideoCanvasPlayer } from './VideoCanvasPlayer';

interface EpisodeBuilderViewProps {
  project: StudioProject;
  customTemplates: VisualTemplate[];
  selectedTemplateIds: string[];
  onChangeProject: (updated: StudioProject) => void;
  onCombineAndPreviewFull: () => void;
}

export const EpisodeBuilderView: React.FC<EpisodeBuilderViewProps> = ({
  project,
  customTemplates,
  selectedTemplateIds,
  onChangeProject,
  onCombineAndPreviewFull,
}) => {
  const [previewEpisodeId, setPreviewEpisodeId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState('');

  const allTemplates = useMemo(
    () => [...customTemplates, ...VISUAL_TEMPLATES],
    [customTemplates]
  );

  const episodes: EpisodeItem[] = project.episodes || [];

  const commitEpisodes = (nextEpisodes: EpisodeItem[]) => {
    const indexed = nextEpisodes.map((ep, i) => ({ ...ep, index: i }));
    const synced = syncEpisodesToScenes(
      { ...project, episodes: indexed },
      customTemplates
    );
    onChangeProject(synced);
  };

  const updateEpisode = (id: string, patch: Partial<EpisodeItem>) => {
    const next = episodes.map((ep) => (ep.id === id ? { ...ep, ...patch } : ep));
    commitEpisodes(next);
  };

  const handleTemplateChange = (ep: EpisodeItem, nextTemplateId: string) => {
    const tpl = allTemplates.find((t) => t.id === nextTemplateId);
    updateEpisode(ep.id, {
      templateId: nextTemplateId,
      backgroundId: tpl?.defaultBackgroundId || ep.backgroundId,
      characterId: tpl?.defaultCharacterId || ep.characterId,
      animationPresetId: tpl?.defaultAnimationPresetId || ep.animationPresetId,
      transition: tpl?.defaultTransition || ep.transition,
      cameraMotion: tpl?.defaultCameraMotion || ep.cameraMotion,
      sfxId: tpl?.defaultSfxId || ep.sfxId,
    });
  };

  const handleAddEpisode = () => {
    const idx = episodes.length;
    const tplId =
      selectedTemplateIds[idx % Math.max(1, selectedTemplateIds.length)] ||
      project.templateId ||
      VISUAL_TEMPLATES[0].id;
    const tpl = allTemplates.find((t) => t.id === tplId) || VISUAL_TEMPLATES[0];
    const sampleLine =
      tpl.sampleScript.split('\n')[0] || 'নতুন এপিসোডের বাংলা বর্ণনা।';

    const newEp: EpisodeItem = {
      id: `ep_${Date.now()}_${idx}`,
      index: idx,
      title: `Episode ${String(idx + 1).padStart(2, '0')} — নতুন অধ্যায়`,
      templateId: tpl.id,
      script: sampleLine,
      backgroundId: tpl.defaultBackgroundId || 'auto',
      characterId: tpl.defaultCharacterId || 'none',
      animationPresetId: tpl.defaultAnimationPresetId,
      transition: tpl.defaultTransition,
      cameraMotion: tpl.defaultCameraMotion,
      subtitle: sampleLine,
      durationSec: 6,
      sfxId: tpl.defaultSfxId || 'whoosh',
    };
    commitEpisodes([...episodes, newEp]);
  };

  const handleDuplicateEpisode = (ep: EpisodeItem) => {
    const copy: EpisodeItem = {
      ...ep,
      id: `ep_${Date.now()}_copy`,
      title: `${ep.title} (কপি)`,
    };
    const pos = episodes.findIndex((e) => e.id === ep.id);
    const next = [...episodes];
    next.splice(pos + 1, 0, copy);
    commitEpisodes(next);
  };

  const handleDeleteEpisode = (id: string) => {
    if (episodes.length <= 1) {
      setStatusMsg('কমপক্ষে ১টি এপিসোড থাকা প্রয়োজন।');
      return;
    }
    commitEpisodes(episodes.filter((e) => e.id !== id));
    if (previewEpisodeId === id) setPreviewEpisodeId(null);
  };

  const handleMoveEpisode = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= episodes.length) return;
    const copy = [...episodes];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    commitEpisodes(copy);
  };

  const handleDistributeSelectedTemplates = () => {
    if (selectedTemplateIds.length === 0) return;
    const baseCount = Math.max(episodes.length, selectedTemplateIds.length);
    const next: EpisodeItem[] = [];
    for (let i = 0; i < baseCount; i++) {
      const tplId = selectedTemplateIds[i % selectedTemplateIds.length];
      const tpl = allTemplates.find((t) => t.id === tplId) || VISUAL_TEMPLATES[0];
      const existing = episodes[i];
      if (existing) {
        next.push({
          ...existing,
          templateId: tpl.id,
          backgroundId: tpl.defaultBackgroundId || existing.backgroundId,
          characterId: tpl.defaultCharacterId || existing.characterId,
          animationPresetId: tpl.defaultAnimationPresetId,
          transition: i === 0 ? 'fade' : tpl.defaultTransition,
          sfxId: tpl.defaultSfxId || existing.sfxId,
        });
      } else {
        const line = tpl.sampleScript.split('\n')[0] || tpl.nameBn;
        next.push({
          id: `ep_${Date.now()}_${i}`,
          index: i,
          title: `Episode ${String(i + 1).padStart(2, '0')} — ${tpl.nameBn}`,
          templateId: tpl.id,
          script: line,
          backgroundId: tpl.defaultBackgroundId || 'auto',
          characterId: tpl.defaultCharacterId || 'none',
          animationPresetId: tpl.defaultAnimationPresetId,
          transition: tpl.defaultTransition,
          cameraMotion: tpl.defaultCameraMotion,
          subtitle: line,
          durationSec: 6,
          sfxId: tpl.defaultSfxId || 'whoosh',
        });
      }
    }
    commitEpisodes(next);
    setStatusMsg(
      `${selectedTemplateIds.length}টি নির্বাচিত টেমপ্লেট সব এপিসোডে বসানো ও সিঙ্ক করা হয়েছে।`
    );
  };

  const handleEpisodeImageUpload = (
    ep: EpisodeItem,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const input = e.target;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setStatusMsg('ছবির আকার ৪ মেগাবাইটের কম হতে হবে।');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      updateEpisode(ep.id, {
        customImageDataUrl: String(reader.result || ''),
        customImageName: file.name,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleEpisodeAudioUpload = async (
    ep: EpisodeItem,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const input = e.target;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      const decoded = await decodeAudioFileToAnalysis(file, 80);
      updateEpisode(ep.id, {
        voiceoverDataUrl: decoded.dataUrl,
        voiceoverName: file.name,
        durationSec: Math.max(
          ep.durationSec,
          Math.ceil(decoded.durationSec + 0.5)
        ),
      });
      setStatusMsg(
        `"${ep.title}"-এ ভয়েসওভার "${file.name}" (${decoded.durationSec.toFixed(1)}s) যুক্ত ও সিঙ্ক হয়েছে।`
      );
    } catch (err) {
      setStatusMsg(
        err instanceof Error ? err.message : 'ভয়েসওভার ফাইল ডিকোড করা যায়নি।'
      );
    }
  };

  const previewEpisode = useMemo(
    () => episodes.find((e) => e.id === previewEpisodeId) || null,
    [episodes, previewEpisodeId]
  );

  const previewProject = useMemo(() => {
    if (!previewEpisode) return null;
    return episodeToPreviewProject(project, previewEpisode, customTemplates);
  }, [project, previewEpisode, customTemplates]);

  const totalDurationSec = episodes.reduce((s, e) => s + e.durationSec, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-100">
            এপিসোড ও মাল্টি-টেমপ্লেট স্টোরি বিল্ডার
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            প্রতিটি Episode-এর জন্য আলাদা টেমপ্লেট, চরিত্র, ব্যাকগ্রাউন্ড, ভয়েসওভার, অ্যানিমেশন ও SFX সেট করুন এবং আলাদা বা একসাথে প্রিভিউ দেখুন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedTemplateIds.length > 0 && (
            <button
              type="button"
              onClick={handleDistributeSelectedTemplates}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                নির্বাচিত {selectedTemplateIds.length}টি টেমপ্লেট এপিসোডে বসান
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={handleAddEpisode}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>নতুন এপিসোড</span>
          </button>
          <button
            type="button"
            onClick={onCombineAndPreviewFull}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Film className="w-4 h-4" />
            <span>সব Episode একত্র করে পূর্ণ ভিডিও দেখুন ({totalDurationSec}s)</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-lg bg-emerald-950/50 border border-emerald-800 px-4 py-2.5 text-xs text-emerald-200 flex items-center justify-between gap-2">
          <span>{statusMsg}</span>
          <button
            type="button"
            onClick={() => setStatusMsg('')}
            className="text-emerald-400 hover:text-emerald-200 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Independent Episode Preview Modal/Drawer */}
      {previewEpisode && previewProject && (
        <section className="bg-[#111827] border border-amber-500/40 rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-mono-tabular text-amber-400">
                স্বতন্ত্র এপিসোড প্রিভিউ
              </span>
              <h2 className="text-base font-semibold text-slate-100">
                {previewEpisode.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setPreviewEpisodeId(null)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>বন্ধ করুন</span>
            </button>
          </div>
          <VideoCanvasPlayer
            project={previewProject}
            customTemplates={customTemplates}
            compact
          />
        </section>
      )}

      {/* Episodes List */}
      <div className="space-y-4">
        {episodes.map((ep, idx) => {
          const epTpl = allTemplates.find((t) => t.id === ep.templateId);
          return (
            <div
              key={ep.id}
              className="bg-[#111827] border border-slate-800 rounded-xl p-4 sm:p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
                <div className="flex items-center gap-3 flex-1 min-w-[220px]">
                  <span
                    className="w-3 h-8 rounded-sm shrink-0"
                    style={{
                      background: `linear-gradient(180deg, ${epTpl?.bgPrimary || '#0F172A'}, ${epTpl?.accentColor || '#F59E0B'})`,
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] text-amber-400 font-mono-tabular">
                      EPISODE {String(idx + 1).padStart(2, '0')} · {epTpl?.nameBn || ep.templateId}
                    </div>
                    <input
                      type="text"
                      value={ep.title}
                      onChange={(e) =>
                        updateEpisode(ep.id, { title: e.target.value })
                      }
                      className="w-full bg-transparent text-sm sm:text-base font-semibold text-slate-100 focus:outline-none border-b border-transparent focus:border-amber-500 py-0.5"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewEpisodeId(
                        previewEpisodeId === ep.id ? null : ep.id
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>এপিসোড প্রিভিউ</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDuplicateEpisode(ep)}
                    title="অনুলিপি করুন"
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveEpisode(idx, -1)}
                    title="উপরে নিন"
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === episodes.length - 1}
                    onClick={() => handleMoveEpisode(idx, 1)}
                    title="নিচে নিন"
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteEpisode(ep.id)}
                    title="মুছুন"
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/60 text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Quick-select from user's multi-selected templates */}
              {selectedTemplateIds.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-slate-400 flex items-center gap-1 mr-1">
                    <Layers className="w-3.5 h-3.5 text-amber-400" />
                    দ্রুত টেমপ্লেট:
                  </span>
                  {selectedTemplateIds.map((tid) => {
                    const t = allTemplates.find((x) => x.id === tid);
                    if (!t) return null;
                    const active = ep.templateId === tid;
                    return (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => handleTemplateChange(ep, tid)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                          active
                            ? 'bg-amber-500 text-slate-950 font-semibold'
                            : 'bg-[#0B0F17] border border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {t.nameBn}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    এপিসোড স্ক্রিপ্ট (প্রতি লাইন/বাক্য আলাদা সিন হবে)
                  </label>
                  <textarea
                    rows={3}
                    value={ep.script}
                    onChange={(e) =>
                      updateEpisode(ep.id, {
                        script: e.target.value,
                        subtitle: e.target.value.split('\n')[0] || ep.subtitle,
                      })
                    }
                    className="w-full rounded-lg bg-[#0B0F17] border border-slate-800 px-3 py-2 text-xs text-slate-100 leading-relaxed focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    কাস্টম সাবটাইটেল (এক-সিন এপিসোডের জন্য)
                  </label>
                  <textarea
                    rows={3}
                    value={ep.subtitle}
                    onChange={(e) =>
                      updateEpisode(ep.id, { subtitle: e.target.value })
                    }
                    className="w-full rounded-lg bg-[#0B0F17] border border-slate-800 px-3 py-2 text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
                <div className="sm:col-span-2 lg:col-span-2">
                  <label className="block text-[11px] text-slate-400 mb-1">
                    টেমপ্লেট
                  </label>
                  <select
                    value={ep.templateId}
                    onChange={(e) => handleTemplateChange(ep, e.target.value)}
                    className="w-full rounded-lg bg-[#0B0F17] border border-slate-800 px-2.5 py-1.5 text-xs text-slate-100"
                  >
                    {allTemplates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.categoryLabelBn} — {t.nameBn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    ব্যাকগ্রাউন্ড
                  </label>
                  <select
                    value={ep.backgroundId}
                    onChange={(e) =>
                      updateEpisode(ep.id, {
                        backgroundId: e.target.value as BackgroundPresetId,
                      })
                    }
                    className="w-full rounded-lg bg-[#0B0F17] border border-slate-800 px-2 py-1.5 text-xs text-slate-100"
                  >
                    {BACKGROUND_LIBRARY.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.nameBn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    চরিত্র
                  </label>
                  <select
                    value={ep.characterId}
                    onChange={(e) =>
                      updateEpisode(ep.id, {
                        characterId: e.target.value as CharacterId,
                      })
                    }
                    className="w-full rounded-lg bg-[#0B0F17] border border-slate-800 px-2 py-1.5 text-xs text-slate-100"
                  >
                    {CHARACTER_LIBRARY.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nameBn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    অ্যানিমেশন
                  </label>
                  <select
                    value={ep.animationPresetId}
                    onChange={(e) =>
                      updateEpisode(ep.id, {
                        animationPresetId: e.target.value,
                      })
                    }
                    className="w-full rounded-lg bg-[#0B0F17] border border-slate-800 px-2 py-1.5 text-xs text-slate-100"
                  >
                    {ANIMATION_PRESETS.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.nameBn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    ট্রানজিশন
                  </label>
                  <select
                    value={ep.transition}
                    onChange={(e) =>
                      updateEpisode(ep.id, {
                        transition: e.target.value as TransitionType,
                      })
                    }
                    className="w-full rounded-lg bg-[#0B0F17] border border-slate-800 px-2 py-1.5 text-xs text-slate-100"
                  >
                    {Object.entries(TRANSITION_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1 font-mono-tabular">
                    সময় (সেকেন্ড)
                  </label>
                  <input
                    type="number"
                    min={3}
                    max={60}
                    step={0.5}
                    value={ep.durationSec}
                    onChange={(e) =>
                      updateEpisode(ep.id, {
                        durationSec: Math.max(
                          3,
                          Math.min(60, Number(e.target.value) || 5)
                        ),
                      })
                    }
                    className="w-full rounded-lg bg-[#0B0F17] border border-slate-800 px-2.5 py-1.5 text-xs font-mono-tabular text-slate-100"
                  />
                </div>
              </div>

              {/* Camera, SFX & Uploads row */}
              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-800/70">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-400">ক্যামেরা:</span>
                  <select
                    value={ep.cameraMotion}
                    onChange={(e) =>
                      updateEpisode(ep.id, {
                        cameraMotion: e.target.value as CameraMotion,
                      })
                    }
                    className="rounded bg-[#0B0F17] border border-slate-800 px-2 py-1 text-xs text-slate-200"
                  >
                    {Object.entries(CAMERA_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-400">SFX:</span>
                  <select
                    value={ep.sfxId || 'none'}
                    onChange={(e) =>
                      updateEpisode(ep.id, {
                        sfxId: e.target.value as SoundEffectId,
                      })
                    }
                    className="rounded bg-[#0B0F17] border border-slate-800 px-2 py-1 text-xs text-slate-200"
                  >
                    {SFX_LIBRARY.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nameBn}
                      </option>
                    ))}
                  </select>
                  {ep.sfxId && ep.sfxId !== 'none' && (
                    <button
                      type="button"
                      onClick={() => void auditionSfx(ep.sfxId!, 0.7)}
                      title="SFX শুনে দেখুন"
                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-400 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    {ep.customImageName ? ep.customImageName : 'PNG/SVG ছবি আপলোড'}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/svg+xml,image/jpeg,image/webp"
                    onChange={(e) => handleEpisodeImageUpload(ep, e)}
                    className="hidden"
                  />
                </label>

                {ep.customImageDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      updateEpisode(ep.id, {
                        customImageDataUrl: undefined,
                        customImageName: undefined,
                      })
                    }
                    className="text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    ছবি সরান
                  </button>
                )}

                <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs cursor-pointer">
                  <Mic className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    {ep.voiceoverName ? ep.voiceoverName : 'এপিসোড ভয়েস আপলোড'}
                  </span>
                  <input
                    type="file"
                    accept=".mp3,.wav,.m4a,.ogg,.aac,audio/*"
                    onChange={(e) => void handleEpisodeAudioUpload(ep, e)}
                    className="hidden"
                  />
                </label>

                {ep.voiceoverDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      updateEpisode(ep.id, {
                        voiceoverDataUrl: undefined,
                        voiceoverName: undefined,
                      })
                    }
                    className="text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    ভয়েস সরান
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
