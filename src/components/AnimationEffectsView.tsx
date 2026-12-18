import React, { useMemo, useState } from 'react';
import { Check, Play, Search, Sparkles, Square } from 'lucide-react';
import {
  ANIMATION_CATEGORY_LABELS,
  ANIMATION_PRESETS,
} from '../data/animationPresets';
import {
  AnimationCategory,
  StudioProject,
  TRANSITION_LABELS,
  TransitionType,
} from '../types/studio';
import { StyleThumbnailCanvas } from './StyleThumbnailCanvas';

interface AnimationEffectsViewProps {
  project: StudioProject;
  onApplyPresetToScene: (sceneIndex: number, presetId: string) => void;
  onApplyPresetToAll: (presetId: string) => void;
  onApplyTransitionToScene?: (sceneIndex: number, transition: TransitionType) => void;
  onApplyTransitionToAll?: (transition: TransitionType) => void;
}

export const AnimationEffectsView: React.FC<AnimationEffectsViewProps> = ({
  project,
  onApplyPresetToScene,
  onApplyPresetToAll,
  onApplyTransitionToScene,
  onApplyTransitionToAll,
}) => {
  const [category, setCategory] = useState<'all' | AnimationCategory>('all');
  const [search, setSearch] = useState('');
  const [targetSceneIdx, setTargetSceneIdx] = useState(0);
  const [playingPresetId, setPlayingPresetId] = useState<string | null>(
    ANIMATION_PRESETS[0].id
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ANIMATION_PRESETS.filter((p) => {
      const catOk = category === 'all' || p.category === category;
      const textOk =
        !q ||
        p.nameBn.toLowerCase().includes(q) ||
        p.descriptionBn.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [category, search]);

  const activeScene = project.scenes[targetSceneIdx] || project.scenes[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100">
            অ্যানিমেশন ও ট্রানজিশন লাইব্রেরি ({ANIMATION_PRESETS.length}টি প্রিসেট ·{' '}
            {Object.keys(TRANSITION_LABELS).length}টি ট্রানজিশন)
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            ফেইড, স্লাইড, জুম, বাউন্স, টাইপরাইটার, ফ্লোটিং, ঘূর্ণন, প্যারালাক্স এবং দৃশ্য ট্রানজিশন লাইভ প্রিভিউ দেখে যুক্ত করুন।
          </p>
        </div>

        {project.scenes.length > 0 && (
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-400">লক্ষ্য দৃশ্য:</label>
            <select
              value={targetSceneIdx}
              onChange={(e) => setTargetSceneIdx(Number(e.target.value))}
              className="rounded-lg bg-[#111827] border border-slate-700 px-3 py-2 text-xs text-slate-100"
            >
              {project.scenes.map((sc, i) => (
                <option key={sc.id} value={i}>
                  #{i + 1} · {sc.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Scene Transition Library */}
      {onApplyTransitionToScene && onApplyTransitionToAll && (
        <section className="bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-100">
              সিন ট্রানজিশন লাইব্রেরি (Scene Transitions)
            </h2>
            {activeScene && (
              <span className="text-xs text-amber-400 font-mono-tabular">
                বর্তমান: {TRANSITION_LABELS[activeScene.transition]}
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {(Object.entries(TRANSITION_LABELS) as Array<[TransitionType, string]>).map(
              ([trKey, trLabel]) => {
                const isActive = activeScene?.transition === trKey;
                return (
                  <div
                    key={trKey}
                    className={`rounded-lg border p-3 flex items-center justify-between gap-2 ${
                      isActive
                        ? 'bg-amber-500/10 border-amber-500/50'
                        : 'bg-[#0B0F17] border-slate-800'
                    }`}
                  >
                    <span className="text-xs font-medium text-slate-100 truncate">
                      {trLabel}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={project.scenes.length === 0}
                        onClick={() =>
                          onApplyTransitionToScene(targetSceneIdx, trKey)
                        }
                        className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer disabled:opacity-40 ${
                          isActive
                            ? 'bg-amber-500 text-slate-950 font-semibold'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                        }`}
                      >
                        {isActive ? 'সক্রিয়' : 'দিন'}
                      </button>
                      <button
                        type="button"
                        disabled={project.scenes.length === 0}
                        onClick={() => onApplyTransitionToAll(trKey)}
                        className="px-2 py-1 rounded bg-slate-800/80 hover:bg-slate-700 text-amber-300 text-[11px] cursor-pointer disabled:opacity-40"
                      >
                        সব
                      </button>
                    </div>
                  </div>
                );
              }
            )}
          </div>
        </section>
      )}

      {/* Category & Search Filters */}
      <div className="space-y-3">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="অ্যানিমেশন প্রিসেট খুঁজুন..."
            className="w-full rounded-lg bg-[#111827] border border-slate-800 pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#111827] border border-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => setCategory('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              category === 'all'
                ? 'bg-amber-500 text-slate-950 font-semibold'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            সবগুলো ({ANIMATION_PRESETS.length})
          </button>
          {(Object.keys(ANIMATION_CATEGORY_LABELS) as AnimationCategory[]).map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  category === cat
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {ANIMATION_CATEGORY_LABELS[cat]}
              </button>
            )
          )}
        </div>
      </div>

      {/* Effects Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map((preset) => {
          const isApplied = activeScene?.animationPresetId === preset.id;
          const isPlaying = playingPresetId === preset.id;
          return (
            <div
              key={preset.id}
              className={`bg-[#111827] border rounded-xl overflow-hidden flex flex-col justify-between ${
                isApplied ? 'border-amber-500' : 'border-slate-800'
              }`}
            >
              <div>
                <div className="aspect-video w-full bg-[#070A10] border-b border-slate-800 relative">
                  <StyleThumbnailCanvas
                    animationPreset={preset}
                    animate={isPlaying}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPlayingPresetId(isPlaying ? null : preset.id)
                    }
                    className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded bg-black/75 text-slate-100 text-[11px] border border-white/15 cursor-pointer"
                  >
                    {isPlaying ? (
                      <>
                        <Square className="w-3 h-3 text-rose-400" />
                        <span>থামান</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3 text-amber-400" />
                        <span>প্লে</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="p-3.5 space-y-1.5">
                  <div className="text-[11px] text-slate-400">
                    {ANIMATION_CATEGORY_LABELS[preset.category]}
                  </div>
                  <h2 className="text-sm font-semibold text-slate-100">
                    {preset.nameBn}
                  </h2>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {preset.descriptionBn}
                  </p>
                </div>
              </div>

              <div className="px-3.5 pb-3.5 flex items-center gap-2">
                <button
                  type="button"
                  disabled={project.scenes.length === 0}
                  onClick={() =>
                    onApplyPresetToScene(targetSceneIdx, preset.id)
                  }
                  className={`flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-40 ${
                    isApplied
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-100'
                  }`}
                >
                  {isApplied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>সক্রিয়</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>দৃশ্যে দিন</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={project.scenes.length === 0}
                  onClick={() => onApplyPresetToAll(preset.id)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800/70 hover:bg-slate-700 text-amber-300 text-xs cursor-pointer disabled:opacity-40"
                >
                  সব দৃশ্যে
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
