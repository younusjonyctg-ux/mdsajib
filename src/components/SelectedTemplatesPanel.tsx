import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Layers,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { VISUAL_TEMPLATES } from '../data/templates';
import { AspectRatio, VisualTemplate } from '../types/studio';

interface SelectedTemplatesPanelProps {
  selectedTemplateIds: string[];
  customTemplates?: VisualTemplate[];
  onReorder: (nextIds: string[]) => void;
  onRemove: (templateId: string) => void;
  onClearAll?: () => void;
  onCreateProjectWithSelected: (params: {
    topicOrScript: string;
    aspectRatio: AspectRatio;
  }) => void;
  onAssignToEpisodes?: () => void;
  compact?: boolean;
}

export const SelectedTemplatesPanel: React.FC<SelectedTemplatesPanelProps> = ({
  selectedTemplateIds,
  customTemplates = [],
  onReorder,
  onRemove,
  onClearAll,
  onCreateProjectWithSelected,
  onAssignToEpisodes,
  compact = false,
}) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [topicInput, setTopicInput] = useState('');
  const [ratio, setRatio] = useState<AspectRatio>('16:9');

  const allTemplates = [...customTemplates, ...VISUAL_TEMPLATES];
  const resolvedTemplates = selectedTemplateIds
    .map((id) => allTemplates.find((t) => t.id === id))
    .filter((t): t is VisualTemplate => Boolean(t));

  const moveItem = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= selectedTemplateIds.length) return;
    const next = [...selectedTemplateIds];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onReorder(next);
  };

  const handleDrop = (dropIndex: number) => {
    if (dragIndex === null || dragIndex === dropIndex) {
      setDragIndex(null);
      return;
    }
    const next = [...selectedTemplateIds];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(dropIndex, 0, moved);
    onReorder(next);
    setDragIndex(null);
  };

  return (
    <section className="bg-[#111827] border border-amber-500/35 rounded-xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm sm:text-base font-semibold text-slate-100 flex items-center gap-2">
            <Layers className="w-4 h-4 text-amber-400" />
            <span>
              নির্বাচিত টেমপ্লেট তালিকা ({resolvedTemplates.length}টি সিলেক্টেড)
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            ড্র্যাগ করে বা তীর চিহ্ন দিয়ে ক্রম সাজান — প্রতিটি টেমপ্লেট আলাদা Episode হিসেবে যুক্ত হবে।
          </p>
        </div>

        {resolvedTemplates.length > 0 && onClearAll && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/70 text-slate-300 hover:text-rose-300 text-xs cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>সব সরান</span>
          </button>
        )}
      </div>

      {resolvedTemplates.length === 0 ? (
        <div className="bg-[#0B0F17] border border-dashed border-slate-700 rounded-lg p-4 text-xs text-slate-400 text-center">
          নিচের লাইব্রেরি থেকে এক বা একাধিক টেমপ্লেটের "নির্বাচন করুন" বাটনে ক্লিক করুন।
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {resolvedTemplates.map((tpl, idx) => (
              <div
                key={`${tpl.id}_${idx}`}
                draggable
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDrop(idx)}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border bg-[#0B0F17] transition-colors ${
                  dragIndex === idx
                    ? 'border-amber-400 opacity-70'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <GripVertical className="w-4 h-4 text-slate-500 cursor-grab shrink-0" />
                  <span
                    className="w-3 h-7 rounded-sm shrink-0"
                    style={{
                      background: `linear-gradient(180deg, ${tpl.bgPrimary}, ${tpl.accentColor})`,
                    }}
                  />
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono-tabular text-amber-400">
                      Episode {String(idx + 1).padStart(2, '0')} · {tpl.categoryLabelBn}
                    </div>
                    <div className="text-xs font-medium text-slate-100 truncate">
                      {tpl.nameBn}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, -1)}
                    title="আগে নিন"
                    className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300 cursor-pointer"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === resolvedTemplates.length - 1}
                    onClick={() => moveItem(idx, 1)}
                    title="পরে নিন"
                    className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300 cursor-pointer"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(tpl.id)}
                    title="তালিকা থেকে বাদ দিন"
                    className="p-1 rounded bg-slate-800 hover:bg-rose-900/60 text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-2 border-t border-slate-800 items-center">
            {!compact && (
              <div className="lg:col-span-5">
                <input
                  type="text"
                  value={topicInput}
                  onChange={(e) => setTopicInput(e.target.value)}
                  placeholder="বিষয় বা বাংলা/English স্ক্রিপ্ট লিখুন (ঐচ্ছিক)..."
                  className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>
            )}

            <div className={compact ? 'lg:col-span-4' : 'lg:col-span-3'}>
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#0B0F17] border border-slate-700 rounded-lg">
                {(['16:9', '9:16', '1:1'] as AspectRatio[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRatio(r)}
                    className={`py-1 text-xs font-mono-tabular rounded cursor-pointer ${
                      ratio === r
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div
              className={`${
                compact ? 'lg:col-span-8' : 'lg:col-span-4'
              } flex flex-wrap gap-2 justify-end`}
            >
              {onAssignToEpisodes && (
                <button
                  type="button"
                  onClick={onAssignToEpisodes}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  <Layers className="w-3.5 h-3.5 text-amber-400" />
                  <span>এপিসোডে বসান</span>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  onCreateProjectWithSelected({
                    topicOrScript:
                      topicInput.trim() ||
                      resolvedTemplates.map((t) => t.sampleScript.split('\n')[0]).join('\n'),
                    aspectRatio: ratio,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  নির্বাচিত {resolvedTemplates.length}টি টেমপ্লেট দিয়ে প্রজেক্ট তৈরি করুন
                </span>
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
};
