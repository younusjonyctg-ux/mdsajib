import React, { useState } from 'react';
import {
  ArrowRight,
  Clock,
  Film,
  FolderOpen,
  Layers,
  LayoutTemplate,
  Play,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { VISUAL_TEMPLATES } from '../data/templates';
import {
  AspectRatio,
  BengaliFontFamily,
  CustomFontAsset,
  StudioProject,
  StudioSection,
  VIDEO_STYLES,
  VisualTemplate,
} from '../types/studio';
import { StyleThumbnailCanvas } from './StyleThumbnailCanvas';
import { TemplatesLibraryView } from './TemplatesLibraryView';

interface DashboardViewProps {
  projects: StudioProject[];
  activeProject: StudioProject;
  customTemplates: VisualTemplate[];
  selectedTemplateIds: string[];
  favoriteTemplateIds: string[];
  recentTemplateIds: string[];
  onToggleSelectTemplate: (templateId: string) => void;
  onReorderSelectedTemplates: (nextIds: string[]) => void;
  onRemoveSelectedTemplate: (templateId: string) => void;
  onClearSelectedTemplates: () => void;
  onCreateProjectWithSelected: (params: {
    topicOrScript: string;
    aspectRatio: AspectRatio;
  }) => void;
  onToggleFavoriteTemplate: (templateId: string) => void;
  onApplyTemplate: (template: VisualTemplate, loadSampleScript?: boolean) => void;
  onCustomizeTheme: (patch: {
    customColors?: StudioProject['customColors'];
    customFont?: BengaliFontFamily;
  }) => void;
  onSaveAsCustomTemplate: (nameBn: string) => void;
  onDeleteCustomTemplate: (id: string) => void;
  onUploadCustomFont: (font: CustomFontAsset) => void;
  onDeleteCustomFont: (fontId: string) => void;
  onQuickCreate: (params: {
    input: string;
    templateId: string;
    aspectRatio: AspectRatio;
  }) => void;
  onOpenProject: (project: StudioProject, goToPreview?: boolean) => void;
  onNavigate: (section: StudioSection) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  projects,
  activeProject,
  customTemplates,
  selectedTemplateIds,
  favoriteTemplateIds,
  recentTemplateIds,
  onToggleSelectTemplate,
  onReorderSelectedTemplates,
  onRemoveSelectedTemplate,
  onClearSelectedTemplates,
  onCreateProjectWithSelected,
  onToggleFavoriteTemplate,
  onApplyTemplate,
  onCustomizeTheme,
  onSaveAsCustomTemplate,
  onDeleteCustomTemplate,
  onUploadCustomFont,
  onDeleteCustomFont,
  onQuickCreate,
  onOpenProject,
  onNavigate,
}) => {
  const [quickInput, setQuickInput] = useState('');
  const [quickTemplateId, setQuickTemplateId] = useState<string>(
    VISUAL_TEMPLATES[0].id
  );
  const [quickRatio, setQuickRatio] = useState<AspectRatio>('16:9');
  const [errorMsg, setErrorMsg] = useState('');
  const [showTemplateModal, setShowTemplateModal] = useState(false);

  const allTemplates = [...customTemplates, ...VISUAL_TEMPLATES];
  const activeTemplate = allTemplates.find(
    (t) => t.id === activeProject.templateId
  );

  const selectedTemplates = selectedTemplateIds
    .map((id) => allTemplates.find((t) => t.id === id))
    .filter((t): t is VisualTemplate => Boolean(t));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickInput.trim()) {
      setErrorMsg('অনুগ্রহ করে ভিডিওর বিষয় বা বাংলা/English স্ক্রিপ্ট লিখুন।');
      return;
    }
    setErrorMsg('');
    if (selectedTemplateIds.length > 1) {
      onCreateProjectWithSelected({
        topicOrScript: quickInput.trim(),
        aspectRatio: quickRatio,
      });
    } else {
      onQuickCreate({
        input: quickInput.trim(),
        templateId: selectedTemplateIds[0] || quickTemplateId,
        aspectRatio: quickRatio,
      });
    }
  };

  const quickExamples = [
    {
      label: 'রমজানের শিক্ষা ও আত্মশুদ্ধি',
      templateId: 'islamic_01',
      text: 'রমজান আমাদের ধৈর্য ও সংযমের শিক্ষা দেয়।\nসেহরি ও ইফতারের মাধ্যমে জীবনে শৃঙ্খলা তৈরি হয়।\nঅসহায় মানুষের পাশে দাঁড়ানোই প্রকৃত মানবিকতা।',
    },
    {
      label: 'সৌরজগৎ কীভাবে কাজ করে',
      templateId: 'science_01',
      text: 'সূর্যের মহাকর্ষ বলের কারণে সব গ্রহ নির্দিষ্ট কক্ষপথে ঘোরে।\nপৃথিবী নিজ অক্ষে ঘুরতে ঘুরতে দিন ও রাত তৈরি করে।\nআধুনিক মহাকাশ বিজ্ঞান আমাদের অজানা রহস্য উদঘাটন করছে।',
    },
    {
      label: 'লক্ষ্য অর্জনের ৫ মিনিটের সূত্র',
      templateId: 'motiv_01',
      text: 'প্রতিদিনের ছোট অভ্যাসই দীর্ঘমেয়াদি সাফল্য এনে দেয়।\nবড় কাজ শুরু করতে ভয় পেলে প্রথম ৫ মিনিট চেষ্টা করুন।\nধারাবাহিকতা আপনার আত্মবিশ্বাস বহুগুণ বাড়িয়ে দেবে।',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Dashboard Multi-Template Library Modal */}
      {showTemplateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div className="bg-[#0B0F17] border border-slate-700 rounded-2xl w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3 bg-[#111827]">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-100">
                  টেমপ্লেট লাইব্রেরি — একাধিক টেমপ্লেট নির্বাচন করুন ({allTemplates.length}টি)
                </h2>
                <p className="text-xs text-slate-400">
                  পছন্দমতো একাধিক টেমপ্লেট বাছাই করে প্রজেক্ট তৈরি করুন বা এপিসোডে বসান
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTemplateModal(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>সম্পন্ন</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <TemplatesLibraryView
                project={activeProject}
                customTemplates={customTemplates}
                selectedTemplateIds={selectedTemplateIds}
                favoriteTemplateIds={favoriteTemplateIds}
                recentTemplateIds={recentTemplateIds}
                onToggleSelectTemplate={onToggleSelectTemplate}
                onReorderSelectedTemplates={onReorderSelectedTemplates}
                onRemoveSelectedTemplate={onRemoveSelectedTemplate}
                onClearSelectedTemplates={onClearSelectedTemplates}
                onCreateProjectWithSelected={(params) => {
                  setShowTemplateModal(false);
                  onCreateProjectWithSelected(params);
                }}
                onAssignSelectedToEpisodes={() => {
                  setShowTemplateModal(false);
                  onNavigate('episodes');
                }}
                onToggleFavoriteTemplate={onToggleFavoriteTemplate}
                onApplyTemplate={onApplyTemplate}
                onCustomizeTheme={onCustomizeTheme}
                onSaveAsCustomTemplate={onSaveAsCustomTemplate}
                onDeleteCustomTemplate={onDeleteCustomTemplate}
                onUploadCustomFont={onUploadCustomFont}
                onDeleteCustomFont={onDeleteCustomFont}
                embeddedInModal
              />
            </div>
          </div>
        </div>
      )}

      {/* Hero One-Click Multi-Template Studio Generator */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-[#111827] border border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-100 leading-tight">
              স্ক্রিপ্ট বা বিষয় লিখুন, স্বয়ংক্রিয়ভাবে অ্যানিমেটেড ভিডিও তৈরি করুন
            </h1>
            <p className="text-sm sm:text-base text-slate-400 leading-relaxed max-w-2xl">
              কোনো ম্যানুয়াল ঝামেলা ছাড়াই বাংলা বা English স্ক্রিপ্টকে একাধিক Episode-এ ভাগ করে {allTemplates.length}+ টেমপ্লেট, চরিত্র, অ্যানিমেশন, ভয়েস ও সাবটাইটেলসহ পূর্ণ ভিডিও তৈরি করুন।
            </p>

            <form onSubmit={handleSubmit} className="space-y-4 pt-2">
              <div>
                <label
                  htmlFor="quick-script-input"
                  className="block text-xs font-medium text-slate-300 mb-2"
                >
                  ভিডিওর বিষয় অথবা সম্পূর্ণ বাংলা / English স্ক্রিপ্ট লিখুন
                </label>
                <textarea
                  id="quick-script-input"
                  rows={4}
                  value={quickInput}
                  onChange={(e) => {
                    setQuickInput(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="উদাহরণ: সময়ের সঠিক ব্যবহার মানুষের জীবন বদলে দেয়। প্রতিদিন একটি করে নতুন দক্ষতা অর্জন করলে এক বছরে বড় পরিবর্তন আসে..."
                  className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                />
                {errorMsg && (
                  <p className="mt-1.5 text-xs text-rose-400">{errorMsg}</p>
                )}
              </div>

              {/* Multi-Template Selection Strip + Direct Modal Launcher */}
              <div className="bg-[#0B0F17] border border-slate-800 rounded-lg p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-300">
                    নির্বাচিত টেমপ্লেট ({selectedTemplates.length}টি)
                  </span>
                  <div className="flex items-center gap-2">
                    {selectedTemplates.length > 0 && (
                      <button
                        type="button"
                        onClick={onClearSelectedTemplates}
                        className="text-[11px] text-slate-400 hover:text-rose-300 cursor-pointer"
                      >
                        সব সরান
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowTemplateModal(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-xs font-semibold cursor-pointer"
                    >
                      <LayoutTemplate className="w-3.5 h-3.5" />
                      <span>টেমপ্লেট লাইব্রেরি খুলুন (মাল্টি-সিলেক্ট)</span>
                    </button>
                  </div>
                </div>

                {selectedTemplates.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedTemplates.map((tpl, idx) => (
                      <span
                        key={`${tpl.id}_${idx}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#111827] border border-slate-700 text-xs text-slate-200"
                      >
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: tpl.accentColor }}
                        />
                        <span className="text-amber-400 font-mono-tabular">
                          Ep {idx + 1}:
                        </span>
                        <span>{tpl.nameBn}</span>
                        <button
                          type="button"
                          onClick={() => onRemoveSelectedTemplate(tpl.id)}
                          className="text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    একাধিক টেমপ্লেট বেছে নিলে প্রতিটি Episode আলাদা ডিজাইনে তৈরি হবে।
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">
                    একক টেমপ্লেট ({allTemplates.length}টি উপলব্ধ)
                  </label>
                  <select
                    value={quickTemplateId}
                    onChange={(e) => setQuickTemplateId(e.target.value)}
                    className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                  >
                    {allTemplates.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.categoryLabelBn} — {tpl.nameBn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">
                    ভিডিও ফরম্যাট
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#0B0F17] border border-slate-700 rounded-lg">
                    {(['16:9', '9:16', '1:1'] as AspectRatio[]).map((ratio) => (
                      <button
                        key={ratio}
                        type="button"
                        onClick={() => setQuickRatio(ratio)}
                        className={`py-1.5 text-xs font-mono-tabular rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          quickRatio === ratio
                            ? 'bg-amber-500 text-slate-950 font-semibold'
                            : 'text-slate-400 hover:text-slate-100'
                        }`}
                      >
                        {ratio}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Wand2 className="w-4 h-4" />
                  <span>
                    {selectedTemplateIds.length > 1
                      ? `নির্বাচিত ${selectedTemplateIds.length}টি টেমপ্লেট দিয়ে তৈরি করুন`
                      : 'এক ক্লিকে ভিডিও তৈরি করুন'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('episodes')}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>এপিসোড বিল্ডার</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('timeline')}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span>টাইমলাইন এডিটর</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('ai-generator')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>AI জেনারেটর</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-800">
            <p className="text-xs text-slate-400 mb-2">
              দ্রুত নমুনা স্ক্রিপ্ট দিয়ে পরীক্ষা করুন:
            </p>
            <div className="flex flex-wrap gap-2">
              {quickExamples.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => {
                    setQuickInput(ex.text);
                    setQuickTemplateId(ex.templateId);
                    setErrorMsg('');
                  }}
                  className="text-xs px-3 py-1.5 rounded-md bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Active Project Card */}
        <div className="lg:col-span-5 bg-[#111827] border border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-100">
                বর্তমান সক্রিয় প্রজেক্ট
              </h2>
              <span className="text-xs text-slate-400 font-mono-tabular">
                {activeProject.aspectRatio} · {activeProject.resolution}
              </span>
            </div>

            <div className="aspect-video w-full rounded-lg overflow-hidden border border-slate-800 bg-[#070A10]">
              <StyleThumbnailCanvas
                styleId={activeProject.style}
                template={activeTemplate}
                animate
              />
            </div>

            <div>
              <h3 className="text-lg font-semibold text-slate-100 truncate">
                {activeProject.title}
              </h3>
              <p className="text-xs text-slate-400 mt-1 font-mono-tabular">
                {activeTemplate?.nameBn || VIDEO_STYLES[activeProject.style].nameBn}{' '}
                · {activeProject.episodes?.length || 1} এপিসোড ·{' '}
                {activeProject.scenes.length}টি দৃশ্য ·{' '}
                {Math.round(
                  activeProject.scenes.reduce((s, x) => s + x.durationSec, 0)
                )}{' '}
                সেকেন্ড
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-4">
            <button
              type="button"
              onClick={() => onOpenProject(activeProject, true)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-medium transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>প্রিভিউ</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('episodes')}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>এপিসোড</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('scenes')}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>সিন স্টুডিও</span>
            </button>
          </div>
        </div>
      </section>

      {/* Recent Sample & Saved Projects */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">
              নমুনা ও সাম্প্রতিক প্রজেক্টসমূহ
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              যেকোনো প্রজেক্ট সরাসরি প্লে করুন বা নিজের মতো পরিবর্তন করুন
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('projects')}
            className="inline-flex items-center gap-1.5 text-sm text-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
          >
            <FolderOpen className="w-4 h-4" />
            <span>প্রজেক্ট লাইব্রেরি</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {projects.slice(0, 6).map((proj) => {
            const totalSec = Math.round(
              proj.scenes.reduce((acc, s) => acc + s.durationSec, 0)
            );
            const tpl = allTemplates.find((t) => t.id === proj.templateId);
            return (
              <div
                key={proj.id}
                className="bg-[#111827] border border-slate-800 hover:border-slate-700 rounded-xl overflow-hidden transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-video w-full bg-[#070A10] border-b border-slate-800">
                    <StyleThumbnailCanvas
                      styleId={proj.style}
                      template={tpl}
                    />
                  </div>
                  <div className="p-4 space-y-1.5">
                    <div className="text-xs text-slate-400 font-mono-tabular">
                      {tpl?.nameBn || VIDEO_STYLES[proj.style].nameBn} ·{' '}
                      {proj.aspectRatio}
                    </div>
                    <h3 className="text-base font-semibold text-slate-100 truncate">
                      {proj.title}
                    </h3>
                    <p className="text-xs text-slate-400 font-mono-tabular">
                      {proj.episodes?.length || 1} এপিসোড · {proj.scenes.length} দৃশ্য ·{' '}
                      {totalSec} সেকেন্ড
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenProject(proj, true)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium transition-colors cursor-pointer"
                  >
                    <Film className="w-3.5 h-3.5" />
                    <span>প্রিভিউ দেখুন</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenProject(proj, false)}
                    className="px-3 py-2 rounded-lg bg-slate-800/60 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors cursor-pointer"
                  >
                    খুলুন
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
