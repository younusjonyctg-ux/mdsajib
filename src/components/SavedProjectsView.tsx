import React, { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  FolderOpen,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { VISUAL_TEMPLATES } from '../data/templates';
import {
  exportProjectToJsonFile,
  parseImportedProjectJson,
} from '../storage/projectDb';
import {
  StudioProject,
  VIDEO_STYLES,
  VideoStyleId,
  VisualTemplate,
} from '../types/studio';
import { StyleThumbnailCanvas } from './StyleThumbnailCanvas';

interface SavedProjectsViewProps {
  projects: StudioProject[];
  customTemplates: VisualTemplate[];
  activeProjectId: string;
  onOpenProject: (project: StudioProject) => void;
  onDuplicateProject: (project: StudioProject) => void;
  onDeleteProject: (id: string) => void;
  onImportProject: (project: StudioProject) => void;
  onCreateNew: () => void;
}

export const SavedProjectsView: React.FC<SavedProjectsViewProps> = ({
  projects,
  customTemplates,
  activeProjectId,
  onOpenProject,
  onDuplicateProject,
  onDeleteProject,
  onImportProject,
  onCreateNew,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [styleFilter, setStyleFilter] = useState<'all' | VideoStyleId>('all');
  const [importError, setImportError] = useState('');
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const allTemplates = [...customTemplates, ...VISUAL_TEMPLATES];

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      const matchesStyle = styleFilter === 'all' || p.style === styleFilter;
      const matchesText =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.topic.toLowerCase().includes(q) ||
        p.script.toLowerCase().includes(q);
      return matchesStyle && matchesText;
    });
  }, [projects, searchQuery, styleFilter]);

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = parseImportedProjectJson(String(reader.result || ''));
        onImportProject(imported);
      } catch (err) {
        setImportError(
          err instanceof Error
            ? err.message
            : 'প্রজেক্ট ফাইল ইম্পোর্ট করা যায়নি।'
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100">
            প্রজেক্ট লাইব্রেরি ও সংরক্ষিত ইতিহাস
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            সব প্রজেক্ট IndexedDB-তে স্বয়ংক্রিয়ভাবে সংরক্ষিত থাকে। চাইলে JSON ফাইল হিসেবে ব্যাকআপ বা ইম্পোর্ট করতে পারবেন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={importInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4 text-amber-400" />
            <span>প্রজেক্ট ইম্পোর্ট (.json)</span>
          </button>

          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন প্রজেক্ট</span>
          </button>
        </div>
      </div>

      {importError && (
        <div className="rounded-lg bg-rose-950/50 border border-rose-800 px-4 py-3 text-xs text-rose-200">
          {importError}
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="প্রজেক্টের নাম বা স্ক্রিপ্ট খুঁজুন..."
            className="w-full rounded-lg bg-[#111827] border border-slate-800 pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>

        <select
          value={styleFilter}
          onChange={(e) =>
            setStyleFilter(e.target.value as 'all' | VideoStyleId)
          }
          className="rounded-lg bg-[#111827] border border-slate-800 px-3 py-2 text-sm text-slate-200"
        >
          <option value="all">সব স্টাইল</option>
          {Object.values(VIDEO_STYLES).map((st) => (
            <option key={st.id} value={st.id}>
              {st.nameBn}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#111827] border border-slate-800 rounded-xl p-12 text-center space-y-3">
          <p className="text-sm text-slate-400">
            এই ফিল্টার অনুযায়ী কোনো প্রজেক্ট পাওয়া যায়নি।
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setStyleFilter('all');
            }}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
          >
            ফিল্টার রিসেট করুন
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((proj) => {
            const isActive = proj.id === activeProjectId;
            const totalSec = Math.round(
              proj.scenes.reduce((s, x) => s + x.durationSec, 0)
            );
            const tpl = allTemplates.find((t) => t.id === proj.templateId);
            return (
              <div
                key={proj.id}
                className={`bg-[#111827] border rounded-xl overflow-hidden flex flex-col justify-between ${
                  isActive ? 'border-amber-500/70' : 'border-slate-800'
                }`}
              >
                <div>
                  <div className="aspect-video w-full bg-[#070A10] border-b border-slate-800">
                    <StyleThumbnailCanvas styleId={proj.style} template={tpl} />
                  </div>
                  <div className="p-4 space-y-1.5">
                    <div className="text-xs text-slate-400 font-mono-tabular">
                      {tpl?.nameBn || VIDEO_STYLES[proj.style].nameBn} ·{' '}
                      {proj.aspectRatio} · {proj.resolution}
                    </div>
                    <h2 className="text-base font-semibold text-slate-100 truncate">
                      {proj.title}
                    </h2>
                    <p className="text-xs text-slate-400 font-mono-tabular">
                      {proj.scenes.length} দৃশ্য · {totalSec} সেকেন্ড · এক্সপোর্ট:{' '}
                      {proj.exports.length}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenProject(proj)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>খুলুন</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => exportProjectToJsonFile(proj)}
                    title="প্রজেক্ট ফাইল (.sajib.json) ডাউনলোড করুন"
                    className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateProject(proj)}
                    title="অনুলিপি তৈরি করুন"
                    className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProject(proj.id)}
                    title="মুছে ফেলুন"
                    className="p-2 rounded-lg bg-slate-800 hover:bg-rose-900/60 text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
