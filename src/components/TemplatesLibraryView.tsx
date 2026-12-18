import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  CheckSquare,
  Palette,
  Play,
  Plus,
  Search,
  Square,
  Star,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { VISUAL_TEMPLATES } from '../data/templates';
import { readFontFileToAsset } from '../engine/fontLoader';
import {
  AspectRatio,
  BENGALI_FONTS,
  BengaliFontFamily,
  CustomFontAsset,
  StudioProject,
  VIDEO_STYLES,
  VideoStyleId,
  VisualTemplate,
} from '../types/studio';
import { SelectedTemplatesPanel } from './SelectedTemplatesPanel';
import { StyleThumbnailCanvas } from './StyleThumbnailCanvas';

interface TemplatesLibraryViewProps {
  project: StudioProject;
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
  onAssignSelectedToEpisodes?: () => void;
  onToggleFavoriteTemplate: (templateId: string) => void;
  onApplyTemplate: (template: VisualTemplate, loadSampleScript?: boolean) => void;
  onCustomizeTheme: (patch: {
    customColors?: StudioProject['customColors'];
    customFont?: BengaliFontFamily;
  }) => void;
  onSaveAsCustomTemplate: (nameBn: string) => void;
  onDeleteCustomTemplate: (id: string) => void;
  onUploadCustomFont?: (font: CustomFontAsset) => void;
  onDeleteCustomFont?: (fontId: string) => void;
  embeddedInModal?: boolean;
}

type FilterTabId =
  | 'all'
  | VideoStyleId
  | 'favorites'
  | 'recent'
  | 'custom';

export const TemplatesLibraryView: React.FC<TemplatesLibraryViewProps> = ({
  project,
  customTemplates,
  selectedTemplateIds,
  favoriteTemplateIds,
  recentTemplateIds,
  onToggleSelectTemplate,
  onReorderSelectedTemplates,
  onRemoveSelectedTemplate,
  onClearSelectedTemplates,
  onCreateProjectWithSelected,
  onAssignSelectedToEpisodes,
  onToggleFavoriteTemplate,
  onApplyTemplate,
  onCustomizeTheme,
  onSaveAsCustomTemplate,
  onDeleteCustomTemplate,
  onUploadCustomFont,
  onDeleteCustomFont,
  embeddedInModal = false,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<FilterTabId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [customTplName, setCustomTplName] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [fontError, setFontError] = useState('');

  const allTemplates = useMemo(
    () => [...customTemplates, ...VISUAL_TEMPLATES],
    [customTemplates]
  );

  const categoryTabs: Array<{ id: FilterTabId; labelBn: string }> = useMemo(() => {
    const countOf = (cat: VideoStyleId) =>
      allTemplates.filter((t) => t.category === cat).length;
    return [
      { id: 'all', labelBn: `সবগুলো (${allTemplates.length})` },
      { id: 'islamic', labelBn: `ইসলামিক (${countOf('islamic')})` },
      { id: 'storytelling', labelBn: `বাংলা গল্প (${countOf('storytelling')})` },
      { id: 'cartoon', labelBn: `২ডি কার্টুন (${countOf('cartoon')})` },
      { id: 'educational', labelBn: `শিক্ষামূলক (${countOf('educational')})` },
      { id: 'infographic', labelBn: `ইনফোগ্রাফিক (${countOf('infographic')})` },
      { id: 'social', labelBn: `শর্টস ও রিলস (${countOf('social')})` },
      { id: 'science', labelBn: `বিজ্ঞান (${countOf('science')})` },
      { id: 'historical', labelBn: `ইতিহাস (${countOf('historical')})` },
      { id: 'motivational', labelBn: `অনুপ্রেরণা (${countOf('motivational')})` },
      { id: 'favorites', labelBn: `পছন্দসই (${favoriteTemplateIds.length})` },
      { id: 'recent', labelBn: `সাম্প্রতিক (${recentTemplateIds.length})` },
      { id: 'custom', labelBn: `আমার টেমপ্লেট (${customTemplates.length})` },
    ];
  }, [
    allTemplates,
    favoriteTemplateIds.length,
    recentTemplateIds.length,
    customTemplates.length,
  ]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let byCat: VisualTemplate[];
    if (categoryFilter === 'all') {
      byCat = allTemplates;
    } else if (categoryFilter === 'custom') {
      byCat = customTemplates;
    } else if (categoryFilter === 'favorites') {
      byCat = allTemplates.filter((t) => favoriteTemplateIds.includes(t.id));
    } else if (categoryFilter === 'recent') {
      byCat = recentTemplateIds
        .map((id) => allTemplates.find((t) => t.id === id))
        .filter((t): t is VisualTemplate => Boolean(t));
    } else {
      byCat = allTemplates.filter((t) => t.category === categoryFilter);
    }

    if (!q) return byCat;
    return byCat.filter(
      (t) =>
        t.nameBn.toLowerCase().includes(q) ||
        t.descriptionBn.toLowerCase().includes(q) ||
        t.categoryLabelBn.toLowerCase().includes(q) ||
        t.fontFamily.toLowerCase().includes(q)
    );
  }, [
    allTemplates,
    customTemplates,
    favoriteTemplateIds,
    recentTemplateIds,
    categoryFilter,
    searchQuery,
  ]);

  const activeStylePreset = VIDEO_STYLES[project.style];
  const currentColors = project.customColors || {
    bgPrimary: activeStylePreset.bgPrimary,
    bgSecondary: activeStylePreset.bgSecondary,
    accentColor: activeStylePreset.accentColor,
    textColor: activeStylePreset.textColor,
  };
  const currentFont = project.customFont || 'Hind Siliguri';
  const customFonts = project.customFonts || [];

  const handleSaveCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const label = customTplName.trim() || `${project.title} টেমপ্লেট`;
    onSaveAsCustomTemplate(label);
    setCustomTplName('');
    setSavedNotice(`"${label}" কাস্টম টেমপ্লেট হিসেবে সংরক্ষিত হয়েছে।`);
    setTimeout(() => setSavedNotice(''), 3500);
  };

  const handleFontUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    input.value = '';
    if (!file || !onUploadCustomFont) return;
    setFontError('');
    try {
      const asset = await readFontFileToAsset(file);
      onUploadCustomFont(asset);
      onCustomizeTheme({ customFont: asset.name });
      setSavedNotice(`কাস্টম ফন্ট "${asset.name}" যুক্ত ও সক্রিয় হয়েছে।`);
      setTimeout(() => setSavedNotice(''), 3500);
    } catch (err) {
      setFontError(
        err instanceof Error ? err.message : 'ফন্ট ফাইল আপলোড করা যায়নি।'
      );
    }
  };

  return (
    <div className="space-y-6">
      {!embeddedInModal && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-100">
              মাল্টি-টেমপ্লেট লাইব্রেরি ({allTemplates.length}টি স্বতন্ত্র টেমপ্লেট)
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              একসাথে একাধিক টেমপ্লেট নির্বাচন করুন, ড্র্যাগ করে ক্রম সাজান এবং প্রতিটিকে আলাদা Episode হিসেবে ব্যবহার করুন।
            </p>
          </div>
        </div>
      )}

      {/* Multi-Template Selected Panel */}
      <SelectedTemplatesPanel
        selectedTemplateIds={selectedTemplateIds}
        customTemplates={customTemplates}
        onReorder={onReorderSelectedTemplates}
        onRemove={onRemoveSelectedTemplate}
        onClearAll={onClearSelectedTemplates}
        onCreateProjectWithSelected={onCreateProjectWithSelected}
        onAssignToEpisodes={onAssignSelectedToEpisodes}
        compact={embeddedInModal}
      />

      {/* Live Color, Custom Font Upload & Save Custom Template */}
      {!embeddedInModal && (
        <section className="bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-100">
              বর্তমান প্রজেক্টের রঙ, কাস্টম ফন্ট ও টেমপ্লেট কাস্টমাইজেশন
            </h2>
            {savedNotice && (
              <span className="text-xs text-emerald-300">{savedNotice}</span>
            )}
          </div>

          {fontError && (
            <p className="text-xs text-rose-400">{fontError}</p>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                মূল ব্যাকগ্রাউন্ড
              </label>
              <input
                type="color"
                value={currentColors.bgPrimary}
                onChange={(e) =>
                  onCustomizeTheme({
                    customColors: { ...currentColors, bgPrimary: e.target.value },
                  })
                }
                className="w-full h-9 rounded bg-[#0B0F17] border border-slate-700 cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                দ্বিতীয় গ্রেডিয়েন্ট
              </label>
              <input
                type="color"
                value={currentColors.bgSecondary}
                onChange={(e) =>
                  onCustomizeTheme({
                    customColors: {
                      ...currentColors,
                      bgSecondary: e.target.value,
                    },
                  })
                }
                className="w-full h-9 rounded bg-[#0B0F17] border border-slate-700 cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                অ্যাকসেন্ট রঙ
              </label>
              <input
                type="color"
                value={currentColors.accentColor}
                onChange={(e) =>
                  onCustomizeTheme({
                    customColors: {
                      ...currentColors,
                      accentColor: e.target.value,
                    },
                  })
                }
                className="w-full h-9 rounded bg-[#0B0F17] border border-slate-700 cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                লেখার রঙ
              </label>
              <input
                type="color"
                value={currentColors.textColor}
                onChange={(e) =>
                  onCustomizeTheme({
                    customColors: { ...currentColors, textColor: e.target.value },
                  })
                }
                className="w-full h-9 rounded bg-[#0B0F17] border border-slate-700 cursor-pointer"
              />
            </div>

            <div className="col-span-2">
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] text-slate-400">
                  বাংলা / কাস্টম ফন্ট
                </label>
                {onUploadCustomFont && (
                  <label className="inline-flex items-center gap-1 text-[11px] text-amber-400 hover:text-amber-300 cursor-pointer">
                    <Upload className="w-3 h-3" />
                    <span>ফন্ট আপলোড (.ttf/.woff2)</span>
                    <input
                      type="file"
                      accept=".ttf,.otf,.woff,.woff2"
                      onChange={(e) => void handleFontUpload(e)}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
              <select
                value={currentFont}
                onChange={(e) =>
                  onCustomizeTheme({
                    customFont: e.target.value as BengaliFontFamily,
                  })
                }
                className="w-full h-9 rounded-lg bg-[#0B0F17] border border-slate-700 px-3 text-xs text-slate-100"
              >
                {BENGALI_FONTS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.labelBn}
                  </option>
                ))}
                {customFonts.map((cf) => (
                  <option key={cf.id} value={cf.name}>
                    কাস্টম: {cf.name} (.{cf.format})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {customFonts.length > 0 && onDeleteCustomFont && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Type className="w-3.5 h-3.5 text-amber-400" />
                আপলোডকৃত ফন্ট:
              </span>
              {customFonts.map((cf) => (
                <span
                  key={cf.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0B0F17] border border-slate-800 text-xs text-slate-200"
                >
                  <span>{cf.name}</span>
                  <button
                    type="button"
                    onClick={() => onDeleteCustomFont(cf.id)}
                    className="text-slate-500 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <form
            onSubmit={handleSaveCustom}
            className="flex flex-wrap gap-2 pt-2 border-t border-slate-800"
          >
            <input
              type="text"
              value={customTplName}
              onChange={(e) => setCustomTplName(e.target.value)}
              placeholder="নতুন কাস্টম টেমপ্লেটের নাম লিখুন..."
              className="flex-1 min-w-[200px] rounded-lg bg-[#0B0F17] border border-slate-700 px-3 py-2 text-xs text-slate-100"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold cursor-pointer"
            >
              <BookmarkPlus className="w-4 h-4" />
              <span>কাস্টম টেমপ্লেট হিসেবে সংরক্ষণ করুন</span>
            </button>
          </form>
        </section>
      )}

      {/* Category Filter Tabs & Search */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="টেমপ্লেটের নাম, ক্যাটাগরি বা ফন্ট দিয়ে খুঁজুন..."
            className="w-full rounded-xl bg-[#111827] border border-slate-800 pl-9 pr-3 py-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#111827] border border-slate-800 rounded-xl">
          {categoryTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                categoryFilter === tab.id
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
              }`}
            >
              {tab.labelBn}
            </button>
          ))}
        </div>
      </div>

      {/* Template Cards Grid */}
      {filteredTemplates.length === 0 ? (
        <div className="bg-[#111827] border border-slate-800 rounded-xl p-10 text-center text-sm text-slate-400">
          এই ফিল্টারে এখনো কোনো টেমপ্লেট পাওয়া যায়নি।
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredTemplates.map((tpl) => {
            const isPrimary = project.templateId === tpl.id;
            const selectedOrderIdx = selectedTemplateIds.indexOf(tpl.id);
            const isMultiSelected = selectedOrderIdx >= 0;
            const isFav = favoriteTemplateIds.includes(tpl.id);
            const isAnimating = previewingId === tpl.id;

            return (
              <div
                key={tpl.id}
                className={`bg-[#111827] border rounded-xl overflow-hidden flex flex-col justify-between transition-colors ${
                  isMultiSelected
                    ? 'border-amber-400 ring-1 ring-amber-400/35'
                    : isPrimary
                      ? 'border-amber-500/70'
                      : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="aspect-video w-full bg-[#070A10] border-b border-slate-800 relative">
                    <StyleThumbnailCanvas template={tpl} animate={isAnimating} />

                    {/* Top-left multi-select order indicator */}
                    {isMultiSelected && (
                      <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-500 text-slate-950 text-[11px] font-bold font-mono-tabular shadow">
                        <Check className="w-3 h-3" />
                        <span>#{selectedOrderIdx + 1}</span>
                      </span>
                    )}

                    {/* Top-right favorite star */}
                    <button
                      type="button"
                      onClick={() => onToggleFavoriteTemplate(tpl.id)}
                      title={isFav ? 'পছন্দসই থেকে সরান' : 'পছন্দসই তালিকাভুক্ত করুন'}
                      className={`absolute top-2.5 right-2.5 p-1.5 rounded-md border cursor-pointer transition-colors ${
                        isFav
                          ? 'bg-amber-500/90 text-slate-950 border-amber-400'
                          : 'bg-black/70 text-slate-300 border-white/15 hover:text-amber-300'
                      }`}
                    >
                      <Star
                        className="w-3.5 h-3.5"
                        fill={isFav ? 'currentColor' : 'none'}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setPreviewingId(isAnimating ? null : tpl.id)
                      }
                      className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-black/75 hover:bg-black text-slate-100 text-[11px] font-medium border border-white/15 cursor-pointer"
                    >
                      {isAnimating ? (
                        <>
                          <Square className="w-3 h-3 text-rose-400" />
                          <span>থামান</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3 text-amber-400" />
                          <span>নমুনা চালান</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                      <span>
                        {tpl.categoryLabelBn} · {tpl.fontFamily}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <span
                          className="w-3 h-3 rounded-sm border border-white/15"
                          style={{ backgroundColor: tpl.bgPrimary }}
                        />
                        <span
                          className="w-3 h-3 rounded-sm border border-white/15"
                          style={{ backgroundColor: tpl.accentColor }}
                        />
                      </div>
                    </div>

                    <h3 className="text-base font-semibold text-slate-100">
                      {tpl.nameBn}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {tpl.descriptionBn}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleSelectTemplate(tpl.id)}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        isMultiSelected
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {isMultiSelected ? (
                        <>
                          <CheckSquare className="w-3.5 h-3.5" />
                          <span>নির্বাচিত (#{selectedOrderIdx + 1})</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>নির্বাচন করুন</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onApplyTemplate(tpl, false)}
                      className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer whitespace-nowrap"
                    >
                      <Palette className="w-3.5 h-3.5" />
                      <span>{isPrimary ? 'সক্রিয়' : 'প্রয়োগ'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onApplyTemplate(tpl, true)}
                      className="px-2.5 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                    >
                      নমুনাসহ
                    </button>

                    {tpl.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomTemplate(tpl.id)}
                        title="কাস্টম টেমপ্লেট মুছুন"
                        className="p-2 rounded-lg bg-slate-800 hover:bg-rose-900/60 text-slate-400 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
