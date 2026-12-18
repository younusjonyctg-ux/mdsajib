import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Cpu,
  ImagePlus,
  Layers,
  Loader2,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Volume2,
  Wand2,
  X,
} from 'lucide-react';
import { ANIMATION_PRESETS } from '../data/animationPresets';
import {
  BACKGROUND_LIBRARY,
  CHARACTER_LIBRARY,
  SFX_LIBRARY,
} from '../data/libraries';
import { VISUAL_TEMPLATES } from '../data/templates';
import {
  AiProviderStatus,
  checkAiStatus,
  generateAiStoryAndStoryboard,
} from '../engine/aiProvider';
import { auditionSfx, generateProviderTtsClips } from '../engine/audioEngine';
import {
  applyTtsResponseToScenes,
  buildTimingsFromScenes,
} from '../engine/audioSync';
import {
  applyTemplateToProject,
  generateLocalTemplateScript,
  planMultiTemplateEpisodesAndScenes,
  planScenesFromScript,
} from '../engine/scriptPlanner';
import {
  AspectRatio,
  BackgroundPresetId,
  CAMERA_LABELS,
  CameraMotion,
  CharacterId,
  LAYOUT_LABELS,
  LayoutType,
  Resolution,
  SceneItem,
  SoundEffectId,
  StudioProject,
  TRANSITION_LABELS,
  TransitionType,
  TTS_VOICE_STYLES,
  VIDEO_STYLES,
  VideoStyleId,
  VISUAL_ASSETS,
  VisualAssetId,
  VisualTemplate,
} from '../types/studio';

interface CreateAndStoryboardViewProps {
  project: StudioProject;
  customTemplates: VisualTemplate[];
  selectedTemplateIds?: string[];
  focusTab: 'ai-generator' | 'scenes';
  onChangeProject: (updated: StudioProject) => void;
  onGoToExport: () => void;
}

export const CreateAndStoryboardView: React.FC<CreateAndStoryboardViewProps> = ({
  project,
  customTemplates,
  selectedTemplateIds = [],
  focusTab,
  onChangeProject,
  onGoToExport,
}) => {
  const [aiStatus, setAiStatus] = useState<AiProviderStatus | null>(null);
  const [sceneCountTarget, setSceneCountTarget] = useState(5);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [isAutoAssemblingVoice, setIsAutoAssemblingVoice] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'info' | 'error' | 'success';
    text: string;
  } | null>(null);

  useEffect(() => {
    void checkAiStatus().then(setAiStatus);
  }, []);

  const allTemplates = [...customTemplates, ...VISUAL_TEMPLATES];

  const updateField = <K extends keyof StudioProject>(
    key: K,
    value: StudioProject[K]
  ) => {
    onChangeProject({
      ...project,
      [key]: value,
      updatedAt: Date.now(),
    });
  };

  const handleGenerateLocalTemplate = () => {
    if (!project.topic.trim()) {
      setStatusMessage({
        type: 'error',
        text: 'গল্প তৈরির আগে অনুগ্রহ করে ভিডিওর বিষয় (টপিক) লিখুন।',
      });
      return;
    }

    const generated = generateLocalTemplateScript({
      topic: project.topic,
      style: project.style,
      sceneCount: sceneCountTarget,
    });

    const tpl = allTemplates.find((t) => t.id === project.templateId);
    const scenes = planScenesFromScript({
      script: generated.script,
      style: project.style,
      targetDurationSec: project.targetDurationSec,
      template: tpl,
    });

    onChangeProject({
      ...project,
      title: project.title.trim() || generated.title,
      script: generated.script,
      scenes,
      sourceOrigin: 'template',
      updatedAt: Date.now(),
    });

    setStatusMessage({
      type: 'success',
      text: `স্থানীয় টেমপ্লেট ইঞ্জিন থেকে ${scenes.length}টি দৃশ্যের স্ক্রিপ্ট ও স্টোরিবোর্ড তৈরি হয়েছে।`,
    });
  };

  const handleGenerateWithAi = async () => {
    if (!project.topic.trim()) {
      setStatusMessage({
        type: 'error',
        text: 'AI গল্প তৈরির জন্য অনুগ্রহ করে একটি বিষয় লিখুন।',
      });
      return;
    }

    setIsGeneratingAi(true);
    setStatusMessage(null);
    try {
      const result = await generateAiStoryAndStoryboard({
        topic: project.topic,
        style: project.style,
        sceneCount: sceneCountTarget,
        durationSeconds: project.targetDurationSec,
      });

      onChangeProject({
        ...project,
        title: result.projectTitle || project.topic,
        script: result.fullScript,
        scenes: result.scenes,
        sourceOrigin: 'ai-assisted',
        updatedAt: Date.now(),
      });

      setStatusMessage({
        type: 'success',
        text: `AI অ্যাডাপ্টার (${result.provider}) ব্যবহার করে ${result.scenes.length}টি দৃশ্যের স্টোরিবোর্ড তৈরি হয়েছে।`,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'AI প্রোভাইডার থেকে উত্তর পাওয়া যায়নি।';
      setStatusMessage({
        type: 'error',
        text: `${msg} চাইলে আপনি বিনামূল্যে "স্থানীয় টেমপ্লেট দিয়ে গল্প লিখুন" বাটন ব্যবহার করতে পারেন।`,
      });
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleSmartMultiEpisodeBuild = () => {
    const sourceText = project.script.trim() || project.topic.trim();
    if (!sourceText) {
      setStatusMessage({
        type: 'error',
        text: 'দৃশ্য ও এপিসোড সাজানোর আগে বিষয় বা বাংলা/English স্ক্রিপ্ট লিখুন।',
      });
      return;
    }

    const templatePool =
      selectedTemplateIds.length > 0
        ? selectedTemplateIds
        : project.selectedTemplateIds && project.selectedTemplateIds.length > 0
          ? project.selectedTemplateIds
          : [project.templateId || VISUAL_TEMPLATES[0].id];

    const planned = planMultiTemplateEpisodesAndScenes({
      title: project.title,
      topic: project.topic,
      script: sourceText,
      selectedTemplateIds: templatePool,
      targetDurationSec: project.targetDurationSec,
      customTemplates,
    });

    onChangeProject({
      ...project,
      script: planned.script,
      episodes: planned.episodes,
      scenes: planned.scenes,
      selectedTemplateIds: templatePool,
      updatedAt: Date.now(),
    });

    setStatusMessage({
      type: 'success',
      text: `${planned.episodes.length}টি এপিসোড ও ${planned.scenes.length}টি মাল্টি-টেমপ্লেট দৃশ্যে গল্পটি স্বয়ংক্রিয়ভাবে ভাগ করা হয়েছে!`,
    });
  };

  const handleAutoBuildScenes = async (withTtsSync = false) => {
    if (!project.script.trim()) {
      setStatusMessage({
        type: 'error',
        text: 'দৃশ্য সাজানোর আগে স্ক্রিপ্ট এডিটরে বাংলা বা English লেখা লিখুন।',
      });
      return;
    }

    const tpl = allTemplates.find((t) => t.id === project.templateId);
    const planned = planScenesFromScript({
      script: project.script,
      style: project.style,
      targetDurationSec: project.targetDurationSec,
      template: tpl,
    });

    if (!withTtsSync) {
      onChangeProject({
        ...project,
        scenes: planned,
        sourceOrigin:
          project.sourceOrigin === 'ai-assisted' ? 'manual' : project.sourceOrigin,
        updatedAt: Date.now(),
      });
      setStatusMessage({
        type: 'success',
        text: `স্ক্রিপ্ট বিশ্লেষণ করে স্বয়ংক্রিয়ভাবে ${planned.length}টি অ্যানিমেটেড দৃশ্য সাজানো হয়েছে।`,
      });
      return;
    }

    setIsAutoAssemblingVoice(true);
    setStatusMessage(null);
    try {
      const styleObj =
        TTS_VOICE_STYLES.find((s) => s.id === project.voice.ttsVoiceStyle) ||
        TTS_VOICE_STYLES[0];
      const res = await generateProviderTtsClips({
        sentences: planned.map((s) => s.narration),
        voiceName: project.voice.ttsVoiceName || 'Kore',
        voiceStyle: styleObj.prompt,
      });
      const pauseSec = project.voice.pauseBetweenSec ?? 0.45;
      const applied = await applyTtsResponseToScenes({
        clips: res.clips,
        scenes: planned,
        pauseBetweenSec: pauseSec,
        voiceName: res.voiceName,
      });

      onChangeProject({
        ...project,
        scenes: applied.syncedScenes,
        voice: {
          ...project.voice,
          mode: 'provider-tts',
          uploadedAudioName: `Bengali TTS (${res.voiceName})`,
          uploadedAudioDataUrl: applied.combinedAudioDataUrl,
          trimStartSec: 0,
          trimEndSec: 0,
          measuredAudioDurationSec: applied.totalDurationSec,
          syncStatus: 'synced-tts',
          syncNoteBn: applied.syncNoteBn,
          sceneAudioTimings: applied.timings,
        },
        updatedAt: Date.now(),
      });

      setStatusMessage({
        type: 'success',
        text: applied.syncNoteBn,
      });
    } catch (err) {
      onChangeProject({
        ...project,
        scenes: planned,
        updatedAt: Date.now(),
      });
      setStatusMessage({
        type: 'error',
        text: `দৃশ্যগুলো সাজানো হয়েছে, তবে TTS তৈরি করা যায়নি: ${
          err instanceof Error ? err.message : 'TTS অকার্যকর'
        }`,
      });
    } finally {
      setIsAutoAssemblingVoice(false);
    }
  };

  const updateScene = (index: number, patch: Partial<SceneItem>) => {
    const next = project.scenes.map((sc, idx) => {
      if (idx !== index) return sc;
      const merged = { ...sc, ...patch };
      if (
        patch.durationSec !== undefined &&
        sc.speechDurationSec &&
        patch.durationSec < sc.speechDurationSec
      ) {
        merged.durationSec = sc.speechDurationSec;
        setStatusMessage({
          type: 'info',
          text: `দৃশ্য #${idx + 1}-এ ন্যূনতম ${sc.speechDurationSec} সেকেন্ড কথা রয়েছে, তাই অডিও কেটে যাওয়া রোধে সময় এর নিচে নামানো হয়নি।`,
        });
      }
      return merged;
    });

    onChangeProject({
      ...project,
      scenes: next,
      voice: {
        ...project.voice,
        sceneAudioTimings: buildTimingsFromScenes(next),
      },
      updatedAt: Date.now(),
    });
  };

  const handleSceneImageUpload = (
    index: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (!file) return;
    const validExt = /\.(png|jpg|jpeg|svg|webp)$/i.test(file.name);
    if (!file.type.startsWith('image/') && !validExt) {
      setStatusMessage({
        type: 'error',
        text: 'অনুগ্রহ করে PNG, SVG বা JPG ছবি নির্বাচন করুন।',
      });
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setStatusMessage({
        type: 'error',
        text: 'ছবির আকার ৪ মেগাবাইটের কম হতে হবে।',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      updateScene(index, {
        customImageDataUrl: String(reader.result || ''),
        customImageName: file.name,
      });
    };
    reader.readAsDataURL(file);
  };

  const moveScene = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= project.scenes.length) return;
    const copy = [...project.scenes];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    const reindexed = copy.map((s, i) => ({ ...s, index: i }));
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

  const deleteScene = (index: number) => {
    const filtered = project.scenes
      .filter((_, i) => i !== index)
      .map((s, i) => ({ ...s, index: i }));
    onChangeProject({
      ...project,
      scenes: filtered,
      voice: {
        ...project.voice,
        sceneAudioTimings: buildTimingsFromScenes(filtered),
      },
      updatedAt: Date.now(),
    });
  };

  const addBlankScene = () => {
    const idx = project.scenes.length;
    const stylePreset = VIDEO_STYLES[project.style];
    const newScene: SceneItem = {
      id: `scene_${Date.now()}_${idx}`,
      index: idx,
      templateId: project.templateId,
      title: `নতুন দৃশ্য ${idx + 1}`,
      narration: 'নতুন দৃশ্যের বর্ণনা এখানে লিখুন।',
      subtitle: 'নতুন দৃশ্যের বর্ণনা এখানে লিখুন।',
      visualDescription: stylePreset.nameBn,
      durationSec: 5,
      layout: 'center-focus',
      visualAsset: 'lightbulb',
      characterId: 'none',
      backgroundId: 'auto',
      sfxId: 'none',
      cameraMotion: 'zoom-in',
      transition: stylePreset.defaultTransition,
      accentColor: project.customColors?.accentColor || stylePreset.accentColor,
      animationPresetId: 'fade_smooth',
      subtitleStartOffsetSec: 0,
      subtitleEndOffsetSec: 5,
    };
    updateField('scenes', [...project.scenes, newScene]);
  };

  const totalSceneDuration = project.scenes.reduce(
    (sum, s) => sum + s.durationSec,
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-100">
            {focusTab === 'ai-generator'
              ? 'স্মার্ট স্ক্রিপ্ট-টু-ভিডিও ও গল্প জেনারেটর'
              : 'সিন স্টুডিও ও স্টোরিবোর্ড এডিটর'}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {focusTab === 'ai-generator'
              ? 'বাংলা বা English স্ক্রিপ্ট বিশ্লেষণ করে এপিসোড, মাল্টি-টেমপ্লেট দৃশ্য, চরিত্র, অ্যানিমেশন, ভয়েস ও সাবটাইটেল তৈরি করুন।'
              : 'প্রতিটি দৃশ্যের টেমপ্লেট, চরিত্র, ব্যাকগ্রাউন্ড, SFX, কাস্টম PNG/SVG ছবি, অ্যানিমেশন ও সময় নিয়ন্ত্রণ করুন।'}
          </p>
        </div>
      </div>

      {/* Project Global Settings Strip */}
      <section className="bg-[#111827] border border-slate-800 rounded-xl p-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div className="lg:col-span-2">
            <label className="block text-xs text-slate-400 mb-1.5">
              প্রজেক্টের শিরোনাম
            </label>
            <input
              type="text"
              value={project.title}
              onChange={(e) => updateField('title', e.target.value)}
              className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              মূল টেমপ্লেট / স্টাইল
            </label>
            <select
              value={project.templateId || ''}
              onChange={(e) => {
                const tpl = allTemplates.find((t) => t.id === e.target.value);
                if (tpl) {
                  onChangeProject(applyTemplateToProject(project, tpl));
                }
              }}
              className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
            >
              <option value="" disabled>
                টেমপ্লেট বাছাই করুন
              </option>
              {allTemplates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.categoryLabelBn} — {tpl.nameBn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              ফরম্যাট ও রেজোলিউশন
            </label>
            <div className="flex gap-2">
              <select
                value={project.aspectRatio}
                onChange={(e) =>
                  updateField('aspectRatio', e.target.value as AspectRatio)
                }
                className="flex-1 rounded-lg bg-[#0B0F17] border border-slate-700 px-2.5 py-2 text-sm font-mono-tabular text-slate-100"
              >
                <option value="16:9">16:9</option>
                <option value="9:16">9:16</option>
                <option value="1:1">1:1</option>
              </select>
              <select
                value={project.resolution}
                onChange={(e) =>
                  updateField('resolution', e.target.value as Resolution)
                }
                className="flex-1 rounded-lg bg-[#0B0F17] border border-slate-700 px-2.5 py-2 text-sm font-mono-tabular text-slate-100"
              >
                <option value="720p">720p</option>
                <option value="1080p">1080p</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onGoToExport}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>প্রিভিউ ও এক্সপোর্ট</span>
            </button>
          </div>
        </div>
      </section>

      {statusMessage && (
        <div
          className={`rounded-lg px-4 py-3 text-sm border ${
            statusMessage.type === 'error'
              ? 'bg-rose-950/50 border-rose-800 text-rose-200'
              : statusMessage.type === 'success'
                ? 'bg-emerald-950/50 border-emerald-800 text-emerald-200'
                : 'bg-slate-800 border-slate-700 text-slate-200'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: AI Story + Script Editor */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-100">
                  গল্প ও স্টোরিবোর্ড জেনারেটর
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {aiStatus?.available
                    ? `AI অ্যাডাপ্টার সংযুক্ত (${aiStatus.providerName})`
                    : 'লোকাল স্মার্ট ইঞ্জিন সক্রিয় — বিনামূল্যে অফলাইনে কাজ করবে'}
                </p>
              </div>
              <Cpu className="w-4 h-4 text-amber-400 shrink-0 mt-1" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">
                  ভিডিওর মূল বিষয় (টপিক)
                </label>
                <input
                  type="text"
                  value={project.topic}
                  onChange={(e) => updateField('topic', e.target.value)}
                  placeholder="যেমন: সময় ব্যবস্থাপনা, মহাকাশ"
                  className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-3 py-2 text-sm text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">
                  ক্যাটাগরি স্টাইল
                </label>
                <select
                  value={project.style}
                  onChange={(e) =>
                    updateField('style', e.target.value as VideoStyleId)
                  }
                  className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-3 py-2 text-sm text-slate-100"
                >
                  {Object.values(VIDEO_STYLES).map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.nameBn}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">
                  দৃশ্য সংখ্যা
                </label>
                <select
                  value={sceneCountTarget}
                  onChange={(e) => setSceneCountTarget(Number(e.target.value))}
                  className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-3 py-2 text-sm font-mono-tabular text-slate-100"
                >
                  {[3, 4, 5, 6, 7, 8].map((n) => (
                    <option key={n} value={n}>
                      {n}টি দৃশ্য
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">
                  লক্ষ্য সময়কাল ({project.targetDurationSec}s)
                </label>
                <input
                  type="range"
                  min={15}
                  max={90}
                  step={5}
                  value={project.targetDurationSec}
                  onChange={(e) =>
                    updateField('targetDurationSec', Number(e.target.value))
                  }
                  className="w-full accent-amber-500 mt-2 cursor-pointer"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={handleGenerateLocalTemplate}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-medium transition-colors cursor-pointer"
              >
                <Wand2 className="w-4 h-4 text-amber-400" />
                <span>স্থানীয় টেমপ্লেট দিয়ে গল্প লিখুন (ফ্রি)</span>
              </button>

              <button
                type="button"
                disabled={isGeneratingAi}
                onClick={handleGenerateWithAi}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-50 text-amber-300 border border-amber-500/30 text-sm font-medium transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {isGeneratingAi
                    ? 'AI গল্প তৈরি করছে...'
                    : 'AI অ্যাডাপ্টার দিয়ে গল্প তৈরি করুন'}
                </span>
              </button>
            </div>
          </div>

          <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-100">
                স্মার্ট স্ক্রিপ্ট এডিটর (বাংলা / English)
              </h2>
              <span className="text-xs text-slate-400 font-mono-tabular">
                {project.script.trim()
                  ? `${project.script.trim().split(/\s+/).length} শব্দ`
                  : '০ শব্দ'}
              </span>
            </div>

            <textarea
              rows={8}
              value={project.script}
              onChange={(e) => updateField('script', e.target.value)}
              placeholder="প্রতিটি বাক্য বা নতুন লাইন আলাদা অ্যানিমেটেড দৃশ্য ও Episode-এ রূপান্তরিত হবে..."
              className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-3.5 py-3 text-sm text-slate-100 leading-relaxed focus:outline-none focus:border-amber-500"
            />

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleSmartMultiEpisodeBuild}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>গল্পকে স্বয়ংক্রিয় এপিসোড ও মাল্টি-টেমপ্লেট সিন-এ ভাগ করুন</span>
              </button>

              <button
                type="button"
                onClick={() => void handleAutoBuildScenes(false)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-xs transition-colors cursor-pointer"
              >
                <Layers className="w-4 h-4 text-amber-400" />
                <span>একক টেমপ্লেটে দৃশ্য সাজান</span>
              </button>

              {aiStatus?.ttsAvailable && (
                <button
                  type="button"
                  disabled={isAutoAssemblingVoice}
                  onClick={() => void handleAutoBuildScenes(true)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-amber-300 text-xs font-semibold transition-colors cursor-pointer"
                >
                  {isAutoAssemblingVoice ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>দৃশ্য, বাংলা ভয়েস ও সিঙ্ক হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>দৃশ্য + বাংলা TTS ভয়েস + অটো সিঙ্ক একসাথে</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Advanced Scene Studio */}
        <div className="lg:col-span-7 bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                স্বয়ংক্রিয় স্টোরিবোর্ড ও সিন স্টুডিও
              </h2>
              <p className="text-xs text-slate-400 mt-0.5 font-mono-tabular">
                মোট {project.scenes.length}টি দৃশ্য · মোট সময়{' '}
                {totalSceneDuration.toFixed(1)}s ·{' '}
                {project.voice.syncStatus === 'synced-tts'
                  ? 'TTS অডিও সিঙ্কড'
                  : project.voice.syncStatus === 'synced-waveform'
                    ? 'ওয়েভফর্ম সিঙ্কড'
                    : 'টেমপ্লেট টাইমিং'}
              </p>
            </div>

            <button
              type="button"
              onClick={addBlankScene}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>দৃশ্য যোগ</span>
            </button>
          </div>

          {project.scenes.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm text-slate-400">
                এখনো কোনো দৃশ্য তৈরি করা হয়নি। বাম পাশ থেকে স্ক্রিপ্ট লিখে দৃশ্য সাজান।
              </p>
              <button
                type="button"
                onClick={addBlankScene}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>প্রথম দৃশ্য যোগ করুন</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {project.scenes.map((scene, idx) => (
                <div
                  key={scene.id}
                  className="bg-[#0B0F17] border border-slate-800 rounded-lg p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                      <span className="text-xs font-mono-tabular text-amber-400 font-semibold">
                        #{String(idx + 1).padStart(2, '0')}
                      </span>
                      <input
                        type="text"
                        value={scene.title}
                        onChange={(e) =>
                          updateScene(idx, { title: e.target.value })
                        }
                        className="flex-1 bg-transparent border-b border-slate-800 focus:border-amber-500 text-sm font-semibold text-slate-100 py-0.5 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-1">
                      <label
                        title="কাস্টম ছবি (PNG/SVG/JPG) আপলোড করুন"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800/80 hover:bg-slate-700 text-[11px] text-slate-200 cursor-pointer"
                      >
                        <ImagePlus className="w-3.5 h-3.5 text-amber-400" />
                        <span>ছবি</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/svg+xml,image/webp"
                          onChange={(e) => handleSceneImageUpload(idx, e)}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => moveScene(idx, -1)}
                        disabled={idx === 0}
                        title="উপরে নিন"
                        className="p-1.5 rounded bg-slate-800/80 hover:bg-slate-700 disabled:opacity-30 text-slate-300 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveScene(idx, 1)}
                        disabled={idx === project.scenes.length - 1}
                        title="নিচে নিন"
                        className="p-1.5 rounded bg-slate-800/80 hover:bg-slate-700 disabled:opacity-30 text-slate-300 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteScene(idx)}
                        title="দৃশ্য মুছুন"
                        className="p-1.5 rounded bg-slate-800/80 hover:bg-rose-900/60 text-slate-400 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {scene.customImageDataUrl && (
                    <div className="flex items-center justify-between gap-2 bg-[#111827] border border-slate-800 rounded px-2.5 py-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={scene.customImageDataUrl}
                          alt={scene.customImageName || 'Custom scene image'}
                          className="w-7 h-7 object-contain rounded bg-black/40"
                        />
                        <span className="text-xs text-slate-300 truncate">
                          {scene.customImageName || 'কাস্টম ছবি যুক্ত'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateScene(idx, {
                            customImageDataUrl: undefined,
                            customImageName: undefined,
                          })
                        }
                        className="text-slate-400 hover:text-rose-400 cursor-pointer"
                        title="কাস্টম ছবি সরান"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        ন্যারেশন / মূল বার্তা
                      </label>
                      <textarea
                        rows={2}
                        value={scene.narration}
                        onChange={(e) =>
                          updateScene(idx, {
                            narration: e.target.value,
                            subtitle: e.target.value,
                          })
                        }
                        className="w-full rounded bg-[#111827] border border-slate-800 px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        দৃশ্যের বর্ণনা
                      </label>
                      <textarea
                        rows={2}
                        value={scene.visualDescription}
                        onChange={(e) =>
                          updateScene(idx, {
                            visualDescription: e.target.value,
                          })
                        }
                        className="w-full rounded bg-[#111827] border border-slate-800 px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  {/* Per-Scene Template, Character, Background & SFX */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        সিন টেমপ্লেট
                      </label>
                      <select
                        value={scene.templateId || project.templateId || ''}
                        onChange={(e) => {
                          const t = allTemplates.find((x) => x.id === e.target.value);
                          updateScene(idx, {
                            templateId: e.target.value,
                            accentColor: t?.accentColor || scene.accentColor,
                            animationPresetId:
                              t?.defaultAnimationPresetId || scene.animationPresetId,
                          });
                        }}
                        className="w-full rounded bg-[#111827] border border-slate-800 px-2 py-1.5 text-xs text-slate-200"
                      >
                        {allTemplates.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.nameBn}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        চরিত্র লাইব্রেরি
                      </label>
                      <select
                        value={scene.characterId || 'none'}
                        onChange={(e) =>
                          updateScene(idx, {
                            characterId: e.target.value as CharacterId,
                          })
                        }
                        className="w-full rounded bg-[#111827] border border-slate-800 px-2 py-1.5 text-xs text-slate-200"
                      >
                        {CHARACTER_LIBRARY.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nameBn}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        ব্যাকগ্রাউন্ড
                      </label>
                      <select
                        value={scene.backgroundId || 'auto'}
                        onChange={(e) =>
                          updateScene(idx, {
                            backgroundId: e.target.value as BackgroundPresetId,
                          })
                        }
                        className="w-full rounded bg-[#111827] border border-slate-800 px-2 py-1.5 text-xs text-slate-200"
                      >
                        {BACKGROUND_LIBRARY.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.nameBn}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        সাউন্ড ইফেক্ট (SFX)
                      </label>
                      <div className="flex items-center gap-1">
                        <select
                          value={scene.sfxId || 'none'}
                          onChange={(e) =>
                            updateScene(idx, {
                              sfxId: e.target.value as SoundEffectId,
                            })
                          }
                          className="flex-1 rounded bg-[#111827] border border-slate-800 px-2 py-1.5 text-xs text-slate-200"
                        >
                          {SFX_LIBRARY.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.nameBn}
                            </option>
                          ))}
                        </select>
                        {scene.sfxId && scene.sfxId !== 'none' && (
                          <button
                            type="button"
                            onClick={() => void auditionSfx(scene.sfxId!, 0.7)}
                            title="SFX শুনুন"
                            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-400 cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        ভেক্টর আইকন
                      </label>
                      <select
                        value={scene.visualAsset}
                        onChange={(e) =>
                          updateScene(idx, {
                            visualAsset: e.target.value as VisualAssetId,
                          })
                        }
                        className="w-full rounded bg-[#111827] border border-slate-800 px-2 py-1.5 text-xs text-slate-200"
                      >
                        {VISUAL_ASSETS.map((va) => (
                          <option key={va.id} value={va.id}>
                            {va.labelBn}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        লেআউট
                      </label>
                      <select
                        value={scene.layout}
                        onChange={(e) =>
                          updateScene(idx, {
                            layout: e.target.value as LayoutType,
                          })
                        }
                        className="w-full rounded bg-[#111827] border border-slate-800 px-2 py-1.5 text-xs text-slate-200"
                      >
                        {Object.entries(LAYOUT_LABELS).map(([k, lbl]) => (
                          <option key={k} value={k}>
                            {lbl}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        অ্যানিমেশন প্রিসেট
                      </label>
                      <select
                        value={scene.animationPresetId || 'fade_smooth'}
                        onChange={(e) =>
                          updateScene(idx, {
                            animationPresetId: e.target.value,
                          })
                        }
                        className="w-full rounded bg-[#111827] border border-slate-800 px-2 py-1.5 text-xs text-slate-200"
                      >
                        {ANIMATION_PRESETS.map((ap) => (
                          <option key={ap.id} value={ap.id}>
                            {ap.nameBn}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        ক্যামেরা মোশন
                      </label>
                      <select
                        value={scene.cameraMotion}
                        onChange={(e) =>
                          updateScene(idx, {
                            cameraMotion: e.target.value as CameraMotion,
                          })
                        }
                        className="w-full rounded bg-[#111827] border border-slate-800 px-2 py-1.5 text-xs text-slate-200"
                      >
                        {Object.entries(CAMERA_LABELS).map(([k, lbl]) => (
                          <option key={k} value={k}>
                            {lbl}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        ট্রানজিশন
                      </label>
                      <select
                        value={scene.transition}
                        onChange={(e) =>
                          updateScene(idx, {
                            transition: e.target.value as TransitionType,
                          })
                        }
                        className="w-full rounded bg-[#111827] border border-slate-800 px-2 py-1.5 text-xs text-slate-200"
                      >
                        {Object.entries(TRANSITION_LABELS).map(([k, lbl]) => (
                          <option key={k} value={k}>
                            {lbl}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        সময় (সে.)
                      </label>
                      <input
                        type="number"
                        min={2}
                        max={25}
                        step={0.5}
                        value={scene.durationSec}
                        onChange={(e) =>
                          updateScene(idx, {
                            durationSec: Math.max(
                              2,
                              Math.min(25, Number(e.target.value) || 4)
                            ),
                          })
                        }
                        className="w-full rounded bg-[#111827] border border-slate-800 px-2 py-1.5 text-xs font-mono-tabular text-slate-200"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
