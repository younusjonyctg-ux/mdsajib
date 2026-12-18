import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Download,
  Film,
  FolderOpen,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  Menu,
  Mic,
  Redo2,
  Sparkles,
  Subtitles,
  Undo2,
  Wand2,
  X,
} from 'lucide-react';
import { AnimationEffectsView } from './components/AnimationEffectsView';
import { CreateAndStoryboardView } from './components/CreateAndStoryboardView';
import { DashboardView } from './components/DashboardView';
import { EpisodeBuilderView } from './components/EpisodeBuilderView';
import { ExportCenterView } from './components/ExportCenterView';
import { SavedProjectsView } from './components/SavedProjectsView';
import { SubtitleStudioView } from './components/SubtitleStudioView';
import { TemplatesLibraryView } from './components/TemplatesLibraryView';
import { TimelineEditorView } from './components/TimelineEditorView';
import { VoiceStudioView } from './components/VoiceStudioView';
import { VISUAL_TEMPLATES } from './data/templates';
import { registerProjectFonts } from './engine/fontLoader';
import {
  applyTemplateToProject,
  createDefaultProjects,
  normalizeProject,
  planMultiTemplateEpisodesAndScenes,
  planScenesFromScript,
  syncEpisodesToScenes,
} from './engine/scriptPlanner';
import { ExportResult } from './engine/videoExporter';
import {
  deleteCustomTemplate,
  deleteProjectById,
  loadAllProjects,
  loadCustomTemplates,
  loadFavoriteTemplateIds,
  loadRecentTemplateIds,
  pushRecentTemplateId,
  saveCustomTemplate,
  saveFavoriteTemplateIds,
  saveProject,
} from './storage/projectDb';
import {
  AspectRatio,
  BengaliFontFamily,
  CustomFontAsset,
  DEFAULT_SUBTITLE_SETTINGS,
  StudioProject,
  StudioSection,
  TransitionType,
  VIDEO_STYLES,
  VisualTemplate,
} from './types/studio';

const NAV_ITEMS: Array<{
  id: StudioSection;
  labelBn: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', labelBn: 'ড্যাশবোর্ড', icon: LayoutDashboard },
  { id: 'templates', labelBn: 'টেমপ্লেট লাইব্রেরি', icon: LayoutTemplate },
  { id: 'episodes', labelBn: 'এপিসোড বিল্ডার', icon: Film },
  { id: 'timeline', labelBn: 'টাইমলাইন এডিটর', icon: Clock },
  { id: 'ai-generator', labelBn: 'স্মার্ট স্ক্রিপ্ট ও AI', icon: Sparkles },
  { id: 'scenes', labelBn: 'সিন স্টুডিও', icon: Layers },
  { id: 'voice', labelBn: 'ভয়েস ও অডিও মিক্সার', icon: Mic },
  { id: 'subtitles', labelBn: 'সাবটাইটেল স্টুডিও', icon: Subtitles },
  { id: 'effects', labelBn: 'অ্যানিমেশন ও ট্রানজিশন', icon: Wand2 },
  { id: 'export', labelBn: 'প্রিভিউ ও এক্সপোর্ট', icon: Download },
  { id: 'projects', labelBn: 'প্রজেক্ট লাইব্রেরি', icon: FolderOpen },
];

export default function App() {
  const [projects, setProjects] = useState<StudioProject[]>(() =>
    createDefaultProjects()
  );
  const [customTemplates, setCustomTemplates] = useState<VisualTemplate[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string>(
    () => createDefaultProjects()[0].id
  );
  const [activeSection, setActiveSection] = useState<StudioSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Favorites, Recent & Multi-Select template states
  const [favoriteTemplateIds, setFavoriteTemplateIds] = useState<string[]>(() =>
    loadFavoriteTemplateIds()
  );
  const [recentTemplateIds, setRecentTemplateIds] = useState<string[]>(() =>
    loadRecentTemplateIds()
  );

  // Undo / Redo snapshots for the active project
  const [undoStack, setUndoStack] = useState<StudioProject[]>([]);
  const [redoStack, setRedoStack] = useState<StudioProject[]>([]);
  const [saveBadgeText, setSaveBadgeText] = useState<string>('সংরক্ষিত');

  useEffect(() => {
    let mounted = true;
    void loadAllProjects().then((loaded) => {
      if (!mounted || loaded.length === 0) return;
      setProjects(loaded);
      setActiveProjectId((curr) =>
        loaded.some((p) => p.id === curr) ? curr : loaded[0].id
      );
    });
    void loadCustomTemplates().then((tpls) => {
      if (mounted) setCustomTemplates(tpls);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || projects[0],
    [projects, activeProjectId]
  );

  useEffect(() => {
    if (activeProject) {
      void registerProjectFonts(activeProject);
    }
  }, [activeProject]);

  const selectedTemplateIds = useMemo(
    () =>
      activeProject?.selectedTemplateIds &&
      activeProject.selectedTemplateIds.length > 0
        ? activeProject.selectedTemplateIds
        : [activeProject?.templateId || VISUAL_TEMPLATES[0].id],
    [activeProject]
  );

  const persistUpdate = useCallback(
    (updated: StudioProject, recordUndo = true) => {
      const normalized = normalizeProject(updated);
      setProjects((prev) => {
        const current = prev.find((p) => p.id === normalized.id);
        if (recordUndo && current) {
          setUndoStack((u) => [...u.slice(-29), current]);
          setRedoStack([]);
        }
        const exists = prev.some((p) => p.id === normalized.id);
        const next = exists
          ? prev.map((p) => (p.id === normalized.id ? normalized : p))
          : [normalized, ...prev];
        return next.sort((a, b) => b.updatedAt - a.updatedAt);
      });
      setSaveBadgeText('সংরক্ষণ হচ্ছে...');
      void saveProject(normalized).then(() => {
        setSaveBadgeText('সংরক্ষিত');
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prevSnapshot = undoStack[undoStack.length - 1];
    setUndoStack((u) => u.slice(0, -1));
    if (activeProject && activeProject.id === prevSnapshot.id) {
      setRedoStack((r) => [...r.slice(-29), activeProject]);
    }
    persistUpdate(prevSnapshot, false);
  }, [undoStack, activeProject, persistUpdate]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const nextSnapshot = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    if (activeProject && activeProject.id === nextSnapshot.id) {
      setUndoStack((u) => [...u.slice(-29), activeProject]);
    }
    persistUpdate(nextSnapshot, false);
  }, [redoStack, activeProject, persistUpdate]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const switchActiveProject = (projId: string, nextSec?: StudioSection) => {
    setUndoStack([]);
    setRedoStack([]);
    setActiveProjectId(projId);
    if (nextSec) setActiveSection(nextSec);
  };

  const handleToggleFavoriteTemplate = (templateId: string) => {
    setFavoriteTemplateIds((prev) => {
      const next = prev.includes(templateId)
        ? prev.filter((id) => id !== templateId)
        : [templateId, ...prev];
      saveFavoriteTemplateIds(next);
      return next;
    });
  };

  const markTemplateRecent = (templateId: string) => {
    const next = pushRecentTemplateId(templateId);
    setRecentTemplateIds(next);
  };

  const handleToggleSelectTemplate = (templateId: string) => {
    const current = activeProject.selectedTemplateIds || [];
    const exists = current.includes(templateId);
    const next = exists
      ? current.filter((id) => id !== templateId)
      : [...current, templateId];
    if (!exists) markTemplateRecent(templateId);
    persistUpdate({
      ...activeProject,
      selectedTemplateIds: next,
      updatedAt: Date.now(),
    });
  };

  const handleReorderSelectedTemplates = (nextIds: string[]) => {
    persistUpdate({
      ...activeProject,
      selectedTemplateIds: nextIds,
      updatedAt: Date.now(),
    });
  };

  const handleRemoveSelectedTemplate = (templateId: string) => {
    const next = (activeProject.selectedTemplateIds || []).filter(
      (id) => id !== templateId
    );
    persistUpdate({
      ...activeProject,
      selectedTemplateIds: next,
      updatedAt: Date.now(),
    });
  };

  const handleClearSelectedTemplates = () => {
    persistUpdate({
      ...activeProject,
      selectedTemplateIds: [],
      updatedAt: Date.now(),
    });
  };

  const handleCreateProjectWithSelected = ({
    topicOrScript,
    aspectRatio,
  }: {
    topicOrScript: string;
    aspectRatio: AspectRatio;
  }) => {
    const pool =
      selectedTemplateIds.length > 0
        ? selectedTemplateIds
        : [VISUAL_TEMPLATES[0].id];

    const planned = planMultiTemplateEpisodesAndScenes({
      script: topicOrScript,
      selectedTemplateIds: pool,
      targetDurationSec: Math.max(20, pool.length * 6),
      customTemplates,
    });
    const tpl = planned.primaryTemplate;

    const newProj: StudioProject = {
      id: `proj_${Date.now()}`,
      title: planned.title,
      topic: topicOrScript.slice(0, 80),
      script: planned.script,
      style: tpl.category,
      templateId: tpl.id,
      selectedTemplateIds: pool,
      episodes: planned.episodes,
      customColors: {
        bgPrimary: tpl.bgPrimary,
        bgSecondary: tpl.bgSecondary,
        accentColor: tpl.accentColor,
        textColor: tpl.textColor,
      },
      customFont: tpl.fontFamily,
      customFonts: activeProject.customFonts || [],
      sfxVolume: 0.65,
      aspectRatio,
      resolution: '720p',
      targetDurationSec: Math.max(20, pool.length * 6),
      scenes: planned.scenes,
      voice: {
        mode: 'browser-tts',
        voiceURI: '',
        ttsVoiceName: 'Kore',
        ttsVoiceStyle: 'narrator',
        rate: 0.95,
        pitch: 1.0,
        volume: 1.0,
        pauseBetweenSec: 0.45,
        trimStartSec: 0,
        trimEndSec: 0,
        fadeInSec: 0.15,
        fadeOutSec: 0.25,
        syncStatus: 'unsynced',
      },
      music: {
        enabled: true,
        trackId: tpl.defaultMusicId,
        volume: 0.22,
        fadeInSec: 0.8,
        fadeOutSec: 1.2,
      },
      subtitlesEnabled: true,
      subtitleSettings: {
        ...DEFAULT_SUBTITLE_SETTINGS,
        fontFamily: tpl.fontFamily,
        highlightColor: tpl.accentColor,
      },
      sourceOrigin: 'template',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      exports: [],
    };

    persistUpdate(newProj, false);
    switchActiveProject(
      newProj.id,
      pool.length > 1 ? 'episodes' : 'export'
    );
  };

  const handleQuickCreate = ({
    input,
    templateId,
    aspectRatio,
  }: {
    input: string;
    templateId: string;
    aspectRatio: AspectRatio;
  }) => {
    markTemplateRecent(templateId);
    const planned = planMultiTemplateEpisodesAndScenes({
      script: input,
      selectedTemplateIds: [templateId],
      targetDurationSec: 25,
      customTemplates,
    });
    const tpl = planned.primaryTemplate;

    const newProj: StudioProject = {
      id: `proj_${Date.now()}`,
      title: planned.title,
      topic: input.slice(0, 64),
      script: planned.script,
      style: tpl.category,
      templateId: tpl.id,
      selectedTemplateIds: [tpl.id],
      episodes: planned.episodes,
      customColors: {
        bgPrimary: tpl.bgPrimary,
        bgSecondary: tpl.bgSecondary,
        accentColor: tpl.accentColor,
        textColor: tpl.textColor,
      },
      customFont: tpl.fontFamily,
      customFonts: [],
      sfxVolume: 0.65,
      aspectRatio,
      resolution: '720p',
      targetDurationSec: 25,
      scenes: planned.scenes,
      voice: {
        mode: 'browser-tts',
        voiceURI: '',
        ttsVoiceName: 'Kore',
        ttsVoiceStyle: 'narrator',
        rate: 0.95,
        pitch: 1.0,
        volume: 1.0,
        pauseBetweenSec: 0.45,
        trimStartSec: 0,
        trimEndSec: 0,
        fadeInSec: 0.15,
        fadeOutSec: 0.25,
        syncStatus: 'unsynced',
      },
      music: {
        enabled: true,
        trackId: tpl.defaultMusicId,
        volume: 0.22,
        fadeInSec: 0.8,
        fadeOutSec: 1.2,
      },
      subtitlesEnabled: true,
      subtitleSettings: {
        ...DEFAULT_SUBTITLE_SETTINGS,
        fontFamily: tpl.fontFamily,
        highlightColor: tpl.accentColor,
      },
      sourceOrigin: 'template',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      exports: [],
    };

    persistUpdate(newProj, false);
    switchActiveProject(newProj.id, 'export');
  };

  const handleCreateBlankProject = () => {
    const tpl = VISUAL_TEMPLATES[0];
    const newProj: StudioProject = {
      id: `proj_${Date.now()}`,
      title: 'নতুন বাংলা মোশন প্রজেক্ট',
      topic: '',
      script: '',
      style: 'educational',
      templateId: 'edu_01',
      selectedTemplateIds: ['edu_01'],
      episodes: [],
      customColors: {
        bgPrimary: VIDEO_STYLES.educational.bgPrimary,
        bgSecondary: VIDEO_STYLES.educational.bgSecondary,
        accentColor: VIDEO_STYLES.educational.accentColor,
        textColor: VIDEO_STYLES.educational.textColor,
      },
      customFont: 'Hind Siliguri',
      customFonts: [],
      sfxVolume: 0.65,
      aspectRatio: '16:9',
      resolution: '720p',
      targetDurationSec: 25,
      scenes: [],
      voice: {
        mode: 'browser-tts',
        voiceURI: '',
        ttsVoiceName: 'Kore',
        ttsVoiceStyle: 'narrator',
        rate: 0.95,
        pitch: 1.0,
        volume: 1.0,
        pauseBetweenSec: 0.45,
        trimStartSec: 0,
        trimEndSec: 0,
        fadeInSec: 0.15,
        fadeOutSec: 0.25,
      },
      music: {
        enabled: true,
        trackId: tpl.defaultMusicId,
        volume: 0.22,
        fadeInSec: 0.8,
        fadeOutSec: 1.2,
      },
      subtitlesEnabled: true,
      subtitleSettings: DEFAULT_SUBTITLE_SETTINGS,
      sourceOrigin: 'manual',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      exports: [],
    };
    persistUpdate(newProj, false);
    switchActiveProject(newProj.id, 'ai-generator');
  };

  const handleDuplicateProject = (proj: StudioProject) => {
    const copy: StudioProject = {
      ...proj,
      id: `proj_${Date.now()}`,
      title: `${proj.title} (অনুলিপি)`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      exports: [],
    };
    persistUpdate(copy, false);
    switchActiveProject(copy.id);
  };

  const handleDeleteProject = (id: string) => {
    void deleteProjectById(id);
    setProjects((prev) => {
      const remaining = prev.filter((p) => p.id !== id);
      if (remaining.length === 0) {
        const defaults = createDefaultProjects();
        setActiveProjectId(defaults[0].id);
        void saveProject(defaults[0]);
        return [defaults[0]];
      }
      if (activeProjectId === id) {
        setActiveProjectId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleApplyTemplate = (
    template: VisualTemplate,
    loadSampleScript = false
  ) => {
    markTemplateRecent(template.id);
    let updated = applyTemplateToProject(activeProject, template);
    if (loadSampleScript) {
      const scenes = planScenesFromScript({
        script: template.sampleScript,
        style: template.category,
        targetDurationSec: 20,
        template,
      });
      updated = normalizeProject({
        ...updated,
        title: template.nameBn,
        script: template.sampleScript,
        episodes: undefined,
        scenes,
        sourceOrigin: 'template',
      });
    }
    persistUpdate(updated);
    if (loadSampleScript) {
      setActiveSection('export');
    }
  };

  const handleAssignSelectedToEpisodes = () => {
    const pool = selectedTemplateIds;
    if (pool.length === 0) {
      setActiveSection('episodes');
      return;
    }
    const allTemplates = [...customTemplates, ...VISUAL_TEMPLATES];
    const currentEps = activeProject.episodes || [];
    const targetLen = Math.max(currentEps.length, pool.length);
    const nextEps = Array.from({ length: targetLen }).map((_, i) => {
      const tplId = pool[i % pool.length];
      const tpl = allTemplates.find((t) => t.id === tplId) || VISUAL_TEMPLATES[0];
      const existing = currentEps[i];
      if (existing) {
        return {
          ...existing,
          templateId: tpl.id,
          backgroundId: tpl.defaultBackgroundId || existing.backgroundId,
          characterId: tpl.defaultCharacterId || existing.characterId,
          animationPresetId: tpl.defaultAnimationPresetId,
          transition: i === 0 ? 'fade' : tpl.defaultTransition,
          sfxId: tpl.defaultSfxId || existing.sfxId,
        };
      }
      const line = tpl.sampleScript.split('\n')[0] || tpl.nameBn;
      return {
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
      };
    });
    const synced = syncEpisodesToScenes(
      { ...activeProject, episodes: nextEps },
      customTemplates
    );
    persistUpdate(synced);
    setActiveSection('episodes');
  };

  const handleSaveAsCustomTemplate = (nameBn: string) => {
    const stylePreset = VIDEO_STYLES[activeProject.style];
    const colors = activeProject.customColors || {
      bgPrimary: stylePreset.bgPrimary,
      bgSecondary: stylePreset.bgSecondary,
      accentColor: stylePreset.accentColor,
      textColor: stylePreset.textColor,
    };
    const newTpl: VisualTemplate = {
      id: `custom_tpl_${Date.now()}`,
      nameBn,
      category: activeProject.style,
      categoryLabelBn: 'কাস্টম টেমপ্লেট',
      descriptionBn: `প্রজেক্ট "${activeProject.title}" থেকে সংরক্ষিত কাস্টম ডিজাইন।`,
      bgPrimary: colors.bgPrimary,
      bgSecondary: colors.bgSecondary,
      accentColor: colors.accentColor,
      textColor: colors.textColor,
      fontFamily: activeProject.customFont || 'Hind Siliguri',
      bgPattern: stylePreset.bgPattern,
      defaultLayout: activeProject.scenes[0]?.layout || 'center-focus',
      defaultTransition:
        activeProject.scenes[0]?.transition || stylePreset.defaultTransition,
      defaultCameraMotion:
        activeProject.scenes[0]?.cameraMotion || 'zoom-in',
      defaultAnimationPresetId:
        activeProject.scenes[0]?.animationPresetId || 'fade_smooth',
      defaultMusicId: activeProject.music.trackId,
      previewAsset: activeProject.scenes[0]?.visualAsset || 'lightbulb',
      recommendedAspectRatio: activeProject.aspectRatio,
      sampleScript: activeProject.script || 'নমুনা বাংলা স্ক্রিপ্ট।',
      isCustom: true,
    };
    setCustomTemplates((prev) => [newTpl, ...prev]);
    void saveCustomTemplate(newTpl);
    persistUpdate({ ...activeProject, templateId: newTpl.id });
  };

  const handleDeleteCustomTemplate = (id: string) => {
    setCustomTemplates((prev) => prev.filter((t) => t.id !== id));
    void deleteCustomTemplate(id);
  };

  const handleUploadCustomFont = (font: CustomFontAsset) => {
    const nextFonts = [...(activeProject.customFonts || []), font];
    persistUpdate({
      ...activeProject,
      customFonts: nextFonts,
      customFont: font.name,
      updatedAt: Date.now(),
    });
  };

  const handleDeleteCustomFont = (fontId: string) => {
    const nextFonts = (activeProject.customFonts || []).filter(
      (f) => f.id !== fontId
    );
    persistUpdate({
      ...activeProject,
      customFonts: nextFonts,
      updatedAt: Date.now(),
    });
  };

  const handleExportCompleted = (result: ExportResult) => {
    persistUpdate(
      {
        ...activeProject,
        exports: [
          {
            id: `exp_${Date.now()}`,
            format: result.format,
            resolution: activeProject.resolution,
            aspectRatio: activeProject.aspectRatio,
            fileSizeBytes: result.blob.size,
            durationSec: result.durationSec,
            exportedAt: Date.now(),
          },
          ...activeProject.exports,
        ],
        updatedAt: Date.now(),
      },
      false
    );
  };

  const activeNavItem =
    NAV_ITEMS.find((n) => n.id === activeSection) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0E131D] border-r border-slate-800/80">
        <div className="h-16 px-5 flex items-center border-b border-slate-800/80">
          <button
            type="button"
            onClick={() => setActiveSection('dashboard')}
            className="text-lg font-bold tracking-tight text-slate-100 font-display whitespace-nowrap cursor-pointer"
          >
            Sajib Motion Studio
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-amber-500/15 text-amber-300'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.labelBn}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80 text-xs text-slate-500 space-y-1">
          <div className="text-slate-300 font-medium truncate">
            {activeProject.title}
          </div>
          <div className="font-mono-tabular">
            {activeProject.episodes?.length || 1} এপিসোড ·{' '}
            {activeProject.scenes.length} দৃশ্য · {activeProject.aspectRatio}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-[#0E131D] border-r border-slate-800 flex flex-col z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800">
              <span className="text-base font-bold text-slate-100 font-display">
                Sajib Motion Studio
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-left ${
                      isActive
                        ? 'bg-amber-500/15 text-amber-300'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.labelBn}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-8 border-b border-slate-800/80 bg-[#0B0F17]/95 sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-300 hover:bg-slate-800"
              aria-label="মেনু খুলুন"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-400 truncate">
              <span className="hidden sm:inline text-slate-500">স্টুডিও</span>
              <span className="hidden sm:inline text-slate-600">/</span>
              <span className="text-slate-100 font-medium truncate">
                {activeNavItem.labelBn}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1 text-[11px] text-emerald-400/90 mr-1">
              <Check className="w-3.5 h-3.5" />
              <span>{saveBadgeText}</span>
            </span>

            <button
              type="button"
              disabled={undoStack.length === 0}
              onClick={handleUndo}
              title="পূর্বাবস্থায় ফিরুন (Ctrl+Z)"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-200 cursor-pointer"
            >
              <Undo2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              disabled={redoStack.length === 0}
              onClick={handleRedo}
              title="আবার করুন (Ctrl+Y)"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-200 cursor-pointer"
            >
              <Redo2 className="w-4 h-4" />
            </button>

            {activeSection === 'export' ? (
              <button
                type="button"
                onClick={() => setActiveSection('scenes')}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium whitespace-nowrap cursor-pointer"
              >
                সিন স্টুডিও
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveSection('export')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>প্রিভিউ ও এক্সপোর্ট</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {activeSection === 'dashboard' && (
            <DashboardView
              projects={projects}
              activeProject={activeProject}
              customTemplates={customTemplates}
              selectedTemplateIds={selectedTemplateIds}
              favoriteTemplateIds={favoriteTemplateIds}
              recentTemplateIds={recentTemplateIds}
              onToggleSelectTemplate={handleToggleSelectTemplate}
              onReorderSelectedTemplates={handleReorderSelectedTemplates}
              onRemoveSelectedTemplate={handleRemoveSelectedTemplate}
              onClearSelectedTemplates={handleClearSelectedTemplates}
              onCreateProjectWithSelected={handleCreateProjectWithSelected}
              onToggleFavoriteTemplate={handleToggleFavoriteTemplate}
              onApplyTemplate={handleApplyTemplate}
              onCustomizeTheme={(patch) =>
                persistUpdate({
                  ...activeProject,
                  ...patch,
                  updatedAt: Date.now(),
                })
              }
              onSaveAsCustomTemplate={handleSaveAsCustomTemplate}
              onDeleteCustomTemplate={handleDeleteCustomTemplate}
              onUploadCustomFont={handleUploadCustomFont}
              onDeleteCustomFont={handleDeleteCustomFont}
              onQuickCreate={handleQuickCreate}
              onOpenProject={(proj, goToPreview) => {
                switchActiveProject(proj.id, goToPreview ? 'export' : 'scenes');
              }}
              onNavigate={(sec) => setActiveSection(sec)}
            />
          )}

          {(activeSection === 'ai-generator' || activeSection === 'scenes') && (
            <CreateAndStoryboardView
              project={activeProject}
              customTemplates={customTemplates}
              selectedTemplateIds={selectedTemplateIds}
              focusTab={activeSection}
              onChangeProject={(u) => persistUpdate(u)}
              onGoToExport={() => setActiveSection('export')}
            />
          )}

          {activeSection === 'episodes' && (
            <EpisodeBuilderView
              project={activeProject}
              customTemplates={customTemplates}
              selectedTemplateIds={selectedTemplateIds}
              onChangeProject={(u) => persistUpdate(u)}
              onCombineAndPreviewFull={() => {
                const synced = syncEpisodesToScenes(
                  activeProject,
                  customTemplates
                );
                persistUpdate(synced);
                setActiveSection('export');
              }}
            />
          )}

          {activeSection === 'timeline' && (
            <TimelineEditorView
              project={activeProject}
              customTemplates={customTemplates}
              onChangeProject={(u) => persistUpdate(u)}
              onGoToExport={() => setActiveSection('export')}
            />
          )}

          {activeSection === 'templates' && (
            <TemplatesLibraryView
              project={activeProject}
              customTemplates={customTemplates}
              selectedTemplateIds={selectedTemplateIds}
              favoriteTemplateIds={favoriteTemplateIds}
              recentTemplateIds={recentTemplateIds}
              onToggleSelectTemplate={handleToggleSelectTemplate}
              onReorderSelectedTemplates={handleReorderSelectedTemplates}
              onRemoveSelectedTemplate={handleRemoveSelectedTemplate}
              onClearSelectedTemplates={handleClearSelectedTemplates}
              onCreateProjectWithSelected={handleCreateProjectWithSelected}
              onAssignSelectedToEpisodes={handleAssignSelectedToEpisodes}
              onToggleFavoriteTemplate={handleToggleFavoriteTemplate}
              onApplyTemplate={handleApplyTemplate}
              onCustomizeTheme={(patch: {
                customColors?: StudioProject['customColors'];
                customFont?: BengaliFontFamily;
              }) =>
                persistUpdate({
                  ...activeProject,
                  ...patch,
                  updatedAt: Date.now(),
                })
              }
              onSaveAsCustomTemplate={handleSaveAsCustomTemplate}
              onDeleteCustomTemplate={handleDeleteCustomTemplate}
              onUploadCustomFont={handleUploadCustomFont}
              onDeleteCustomFont={handleDeleteCustomFont}
            />
          )}

          {activeSection === 'voice' && (
            <VoiceStudioView
              project={activeProject}
              onChangeProject={(u) => persistUpdate(u)}
            />
          )}

          {activeSection === 'subtitles' && (
            <SubtitleStudioView
              project={activeProject}
              customTemplates={customTemplates}
              onChangeProject={(u) => persistUpdate(u)}
            />
          )}

          {activeSection === 'effects' && (
            <AnimationEffectsView
              project={activeProject}
              onApplyPresetToScene={(sceneIdx, presetId) => {
                const nextScenes = activeProject.scenes.map((sc, i) =>
                  i === sceneIdx ? { ...sc, animationPresetId: presetId } : sc
                );
                persistUpdate({
                  ...activeProject,
                  scenes: nextScenes,
                  updatedAt: Date.now(),
                });
              }}
              onApplyPresetToAll={(presetId) => {
                const nextScenes = activeProject.scenes.map((sc) => ({
                  ...sc,
                  animationPresetId: presetId,
                }));
                persistUpdate({
                  ...activeProject,
                  scenes: nextScenes,
                  updatedAt: Date.now(),
                });
              }}
              onApplyTransitionToScene={(sceneIdx, transition: TransitionType) => {
                const nextScenes = activeProject.scenes.map((sc, i) =>
                  i === sceneIdx ? { ...sc, transition } : sc
                );
                persistUpdate({
                  ...activeProject,
                  scenes: nextScenes,
                  updatedAt: Date.now(),
                });
              }}
              onApplyTransitionToAll={(transition: TransitionType) => {
                const nextScenes = activeProject.scenes.map((sc, i) => ({
                  ...sc,
                  transition: i === 0 ? 'fade' : transition,
                }));
                persistUpdate({
                  ...activeProject,
                  scenes: nextScenes,
                  updatedAt: Date.now(),
                });
              }}
            />
          )}

          {activeSection === 'export' && (
            <ExportCenterView
              project={activeProject}
              customTemplates={customTemplates}
              onChangeProject={(u) => persistUpdate(u)}
              onExportCompleted={handleExportCompleted}
              mode="export"
            />
          )}

          {activeSection === 'projects' && (
            <SavedProjectsView
              projects={projects}
              customTemplates={customTemplates}
              activeProjectId={activeProject.id}
              onOpenProject={(proj) => {
                switchActiveProject(proj.id, 'scenes');
              }}
              onDuplicateProject={handleDuplicateProject}
              onDeleteProject={handleDeleteProject}
              onImportProject={(imported) => {
                persistUpdate(imported, false);
                switchActiveProject(imported.id);
              }}
              onCreateNew={handleCreateBlankProject}
            />
          )}
        </main>
      </div>
    </div>
  );
}
