import React, { useState } from 'react';
import {
  AlertCircle,
  Loader2,
  RefreshCw,
  Sparkles,
  Subtitles,
} from 'lucide-react';
import { transcribeAudioDataUrl } from '../engine/audioEngine';
import {
  extractHighlightWords,
  splitBengaliScriptToSentences,
} from '../engine/scriptPlanner';
import {
  BENGALI_FONTS,
  BengaliFontFamily,
  DEFAULT_SUBTITLE_SETTINGS,
  StudioProject,
  SubtitleSettings,
  VisualTemplate,
} from '../types/studio';
import { VideoCanvasPlayer } from './VideoCanvasPlayer';

interface SubtitleStudioViewProps {
  project: StudioProject;
  customTemplates?: VisualTemplate[];
  onChangeProject: (updated: StudioProject) => void;
}

export const SubtitleStudioView: React.FC<SubtitleStudioViewProps> = ({
  project,
  customTemplates = [],
  onChangeProject,
}) => {
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const subSettings: SubtitleSettings = {
    ...DEFAULT_SUBTITLE_SETTINGS,
    ...(project.subtitleSettings || {}),
    enabled: project.subtitlesEnabled,
  };

  const updateSubSettings = (patch: Partial<SubtitleSettings>) => {
    const nextEnabled =
      patch.enabled !== undefined ? patch.enabled : project.subtitlesEnabled;
    onChangeProject({
      ...project,
      subtitlesEnabled: nextEnabled,
      subtitleSettings: {
        ...subSettings,
        ...patch,
        enabled: nextEnabled,
      },
      updatedAt: Date.now(),
    });
  };

  const handleGenerateFromScript = () => {
    if (project.scenes.length === 0) return;
    const updatedScenes = project.scenes.map((sc) => ({
      ...sc,
      subtitle: sc.narration.trim() || sc.title,
      highlightWords:
        sc.highlightWords && sc.highlightWords.length > 0
          ? sc.highlightWords
          : extractHighlightWords(sc.narration),
      subtitleStartOffsetSec: 0,
      subtitleEndOffsetSec: sc.durationSec,
    }));
    onChangeProject({
      ...project,
      subtitlesEnabled: true,
      scenes: updatedScenes,
      updatedAt: Date.now(),
    });
    setFeedback({
      type: 'success',
      text: `${updatedScenes.length}টি দৃশ্যের স্ক্রিপ্ট ও হাইলাইট শব্দসহ সাবটাইটেল সিঙ্ক করা হয়েছে।`,
    });
  };

  const handleTranscribeUploadedAudio = async () => {
    if (!project.voice.uploadedAudioDataUrl) {
      setFeedback({
        type: 'error',
        text: 'ট্রান্সক্রাইব করার জন্য প্রথমে ভয়েস স্টুডিওতে অডিও আপলোড, রেকর্ড বা TTS তৈরি করুন।',
      });
      return;
    }

    setIsTranscribing(true);
    setFeedback(null);
    try {
      const res = await transcribeAudioDataUrl(
        project.voice.uploadedAudioDataUrl
      );
      const lines = splitBengaliScriptToSentences(res.transcript);
      if (lines.length === 0) {
        setFeedback({
          type: 'error',
          text: 'অডিও থেকে কোনো বাংলা বাক্য পাওয়া যায়নি।',
        });
        return;
      }

      const updatedScenes = project.scenes.map((sc, idx) => {
        const matched = lines[idx] || sc.subtitle;
        return {
          ...sc,
          subtitle: matched,
          highlightWords: extractHighlightWords(matched),
        };
      });

      onChangeProject({
        ...project,
        subtitlesEnabled: true,
        scenes: updatedScenes,
        updatedAt: Date.now(),
      });
      setFeedback({
        type: 'success',
        text: `অডিও ট্রান্সক্রিপশন (${res.provider}) থেকে সাবটাইটেল আপডেট করা হয়েছে।`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'অডিও ট্রান্সক্রিপশন সম্পন্ন করা যায়নি।',
      });
    } finally {
      setIsTranscribing(false);
    }
  };

  const updateSceneSubtitle = (
    idx: number,
    patch: {
      subtitle?: string;
      highlightWordsText?: string;
      subtitleStartOffsetSec?: number;
      subtitleEndOffsetSec?: number;
    }
  ) => {
    const next = project.scenes.map((sc, i) => {
      if (i !== idx) return sc;
      const hw =
        patch.highlightWordsText !== undefined
          ? patch.highlightWordsText
              .split(',')
              .map((w) => w.trim())
              .filter(Boolean)
          : sc.highlightWords;
      return {
        ...sc,
        subtitle: patch.subtitle ?? sc.subtitle,
        highlightWords: hw,
        subtitleStartOffsetSec:
          patch.subtitleStartOffsetSec ?? sc.subtitleStartOffsetSec ?? 0,
        subtitleEndOffsetSec:
          patch.subtitleEndOffsetSec ??
          sc.subtitleEndOffsetSec ??
          sc.durationSec,
      };
    });
    onChangeProject({ ...project, scenes: next, updatedAt: Date.now() });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-100">
            বাংলা সাবটাইটেল ও টাইমিং স্টুডিও
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            বাক্য-ভিত্তিক সাবটাইটেল সিঙ্ক্রোনাইজেশন, গুরুত্বপূর্ণ শব্দ হাইলাইট এবং ফন্ট-রঙ-অবস্থান নিয়ন্ত্রণ।
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleGenerateFromScript}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
            <span>স্ক্রিপ্ট থেকে সাবটাইটেল তৈরি</span>
          </button>
          <button
            type="button"
            disabled={isTranscribing}
            onClick={handleTranscribeUploadedAudio}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-medium cursor-pointer disabled:opacity-50"
          >
            {isTranscribing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>অডিও থেকে ট্রান্সক্রাইব</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2 rounded-lg px-4 py-3 text-sm border ${
            feedback.type === 'error'
              ? 'bg-rose-950/50 border-rose-800 text-rose-200'
              : 'bg-emerald-950/50 border-emerald-800 text-emerald-200'
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Style Controls & Live Preview */}
        <div className="lg:col-span-5 space-y-5">
          <VideoCanvasPlayer
            project={project}
            customTemplates={customTemplates}
            compact
            onToggleSubtitles={() =>
              updateSubSettings({ enabled: !subSettings.enabled })
            }
          />

          <section className="bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Subtitles className="w-4 h-4 text-amber-400" />
                <span>সাবটাইটেল ডিজাইন সেটিংস</span>
              </h2>
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={subSettings.enabled}
                  onChange={(e) =>
                    updateSubSettings({ enabled: e.target.checked })
                  }
                  className="accent-amber-500 w-4 h-4"
                />
                <span>ভিডিওতে দেখান</span>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  ফন্ট
                </label>
                <select
                  value={subSettings.fontFamily}
                  onChange={(e) =>
                    updateSubSettings({
                      fontFamily: e.target.value as BengaliFontFamily,
                    })
                  }
                  className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-2.5 py-2 text-xs text-slate-100"
                >
                  {BENGALI_FONTS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.labelBn}
                    </option>
                  ))}
                  {(project.customFonts || []).map((cf) => (
                    <option key={cf.id} value={cf.name}>
                      কাস্টম: {cf.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  ফন্ট সাইজ
                </label>
                <select
                  value={subSettings.fontSize}
                  onChange={(e) =>
                    updateSubSettings({
                      fontSize: e.target.value as SubtitleSettings['fontSize'],
                    })
                  }
                  className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-2.5 py-2 text-xs text-slate-100"
                >
                  <option value="small">ছোট</option>
                  <option value="medium">মাঝারি</option>
                  <option value="large">বড়</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  অবস্থান
                </label>
                <select
                  value={subSettings.position}
                  onChange={(e) =>
                    updateSubSettings({
                      position: e.target.value as SubtitleSettings['position'],
                    })
                  }
                  className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-2.5 py-2 text-xs text-slate-100"
                >
                  <option value="bottom">নিচে (ডিফল্ট)</option>
                  <option value="center">মাঝখানে</option>
                  <option value="top">উপরে</option>
                </select>
              </div>

              <div className="flex items-end gap-3">
                <div className="flex-1">
                  <label className="block text-[11px] text-slate-400 mb-1">
                    মূল রঙ
                  </label>
                  <input
                    type="color"
                    value={subSettings.textColor}
                    onChange={(e) =>
                      updateSubSettings({ textColor: e.target.value })
                    }
                    className="w-full h-8 rounded bg-[#0B0F17] border border-slate-700 cursor-pointer"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-[11px] text-slate-400 mb-1">
                    হাইলাইট
                  </label>
                  <input
                    type="color"
                    value={subSettings.highlightColor}
                    onChange={(e) =>
                      updateSubSettings({ highlightColor: e.target.value })
                    }
                    className="w-full h-8 rounded bg-[#0B0F17] border border-slate-700 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 items-center">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1 font-mono-tabular">
                  ব্যাকগ্রাউন্ড বক্স ({Math.round(subSettings.bgOpacity * 100)}%)
                </label>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={subSettings.bgOpacity}
                  onChange={(e) =>
                    updateSubSettings({ bgOpacity: Number(e.target.value) })
                  }
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer pt-4">
                <input
                  type="checkbox"
                  checked={subSettings.shadowEnabled}
                  onChange={(e) =>
                    updateSubSettings({ shadowEnabled: e.target.checked })
                  }
                  className="accent-amber-500 w-4 h-4"
                />
                <span>টেক্সট শ্যাডো</span>
              </label>
            </div>
          </section>
        </div>

        {/* Right: Sentence-Level Subtitle Synchronization & Highlight Editor */}
        <section className="lg:col-span-7 bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                বাক্য-ভিত্তিক সাবটাইটেল ও টাইমিং সংশোধন
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                গুরুত্বপূর্ণ শব্দ কমা (,) দিয়ে লিখলে ভিডিওতে হাইলাইট রঙে দেখাবে
              </p>
            </div>
          </div>

          {project.scenes.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">
              এখনো কোনো দৃশ্য তৈরি হয়নি। সিন স্টুডিও বা AI ভিডিও জেনারেটর থেকে দৃশ্য তৈরি করুন।
            </p>
          ) : (
            <div className="space-y-3">
              {project.scenes.map((sc, idx) => {
                const subStart = sc.subtitleStartOffsetSec ?? 0;
                const subEnd = sc.subtitleEndOffsetSec ?? sc.durationSec;
                return (
                  <div
                    key={sc.id}
                    className="bg-[#0B0F17] border border-slate-800 rounded-lg p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-amber-400 font-mono-tabular">
                        দৃশ্য #{idx + 1} · {sc.title}
                      </span>
                      <span className="text-slate-400 font-mono-tabular">
                        দৃশ্যের সময়: {sc.durationSec}s
                        {sc.speechDurationSec
                          ? ` (কথা: ${sc.speechDurationSec}s)`
                          : ''}
                      </span>
                    </div>

                    <textarea
                      rows={2}
                      value={sc.subtitle}
                      onChange={(e) =>
                        updateSceneSubtitle(idx, { subtitle: e.target.value })
                      }
                      className="w-full rounded bg-[#111827] border border-slate-800 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1">
                          হাইলাইট শব্দ (কমা দিয়ে)
                        </label>
                        <input
                          type="text"
                          value={(sc.highlightWords || []).join(', ')}
                          onChange={(e) =>
                            updateSceneSubtitle(idx, {
                              highlightWordsText: e.target.value,
                            })
                          }
                          placeholder="যেমন: ধৈর্য, সাফল্য"
                          className="w-full rounded bg-[#111827] border border-slate-800 px-2.5 py-1.5 text-xs text-slate-200"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1 font-mono-tabular">
                          শুরু অফসেট ({subStart.toFixed(1)}s)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={Math.max(0, sc.durationSec - 0.5)}
                          step={0.1}
                          value={subStart}
                          onChange={(e) =>
                            updateSceneSubtitle(idx, {
                              subtitleStartOffsetSec: Math.max(
                                0,
                                Number(e.target.value) || 0
                              ),
                            })
                          }
                          className="w-full rounded bg-[#111827] border border-slate-800 px-2.5 py-1.5 text-xs font-mono-tabular text-slate-200"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1 font-mono-tabular">
                          শেষ অফসেট ({subEnd.toFixed(1)}s)
                        </label>
                        <input
                          type="number"
                          min={0.5}
                          max={sc.durationSec}
                          step={0.1}
                          value={subEnd}
                          onChange={(e) =>
                            updateSceneSubtitle(idx, {
                              subtitleEndOffsetSec: Math.min(
                                sc.durationSec,
                                Number(e.target.value) || sc.durationSec
                              ),
                            })
                          }
                          className="w-full rounded bg-[#111827] border border-slate-800 px-2.5 py-1.5 text-xs font-mono-tabular text-slate-200"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
