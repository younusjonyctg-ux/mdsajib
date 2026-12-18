import {
  CameraMotion,
  LayoutType,
  SceneItem,
  VIDEO_STYLES,
  VideoStyleId,
  VisualAssetId,
  VISUAL_ASSETS,
} from '../types/studio';

export interface AiProviderStatus {
  available: boolean;
  ttsAvailable: boolean;
  providerName: string;
  ttsProviderName: string;
  model: string | null;
  ttsModel: string | null;
}

export interface AiStoryResponse {
  provider: string;
  projectTitle: string;
  fullScript: string;
  scenes: SceneItem[];
}

const VALID_ASSETS = new Set<string>(VISUAL_ASSETS.map((a) => a.id));
const VALID_LAYOUTS = new Set<LayoutType>([
  'center-focus',
  'split-left',
  'split-right',
  'kinetic-quote',
  'timeline-card',
  'stat-spotlight',
]);
const VALID_CAMERAS = new Set<CameraMotion>([
  'zoom-in',
  'zoom-out',
  'pan-left',
  'pan-right',
  'ken-burns',
  'static',
]);

export async function checkAiStatus(): Promise<AiProviderStatus> {
  try {
    const res = await fetch('/api/ai/status');
    if (!res.ok) {
      return {
        available: false,
        ttsAvailable: false,
        providerName: 'Local Procedural Engine',
        ttsProviderName: 'Browser SpeechSynthesis',
        model: null,
        ttsModel: null,
      };
    }
    return (await res.json()) as AiProviderStatus;
  } catch {
    return {
      available: false,
      ttsAvailable: false,
      providerName: 'Local Procedural Engine',
      ttsProviderName: 'Browser SpeechSynthesis',
      model: null,
      ttsModel: null,
    };
  }
}

export async function generateAiStoryAndStoryboard(params: {
  topic: string;
  style: VideoStyleId;
  sceneCount: number;
  durationSeconds: number;
}): Promise<AiStoryResponse> {
  const stylePreset = VIDEO_STYLES[params.style];
  const res = await fetch('/api/ai/generate-story', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      topic: params.topic,
      styleLabel: stylePreset.nameBn,
      sceneCount: params.sceneCount,
      durationSeconds: params.durationSeconds,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'এআই স্টোরিবোর্ড তৈরি করা যায়নি।');
  }

  const rawScenes = Array.isArray(data.scenes) ? data.scenes : [];
  const normalizedScenes: SceneItem[] = rawScenes.map(
    (s: Record<string, unknown>, idx: number) => {
      const assetCandidate = String(s.visualAsset || '');
      const layoutCandidate = String(s.layout || '') as LayoutType;
      const cameraCandidate = String(s.cameraMotion || '') as CameraMotion;
      const dur = Math.max(3.5, Math.min(14, Number(s.durationSec) || 6));

      return {
        id: `ai_scene_${Date.now()}_${idx}`,
        index: idx,
        title: String(s.title || `দৃশ্য ${idx + 1}`),
        narration: String(s.narration || ''),
        subtitle: String(s.subtitle || s.narration || ''),
        visualDescription: String(s.visualDescription || stylePreset.nameBn),
        durationSec: dur,
        layout: VALID_LAYOUTS.has(layoutCandidate)
          ? layoutCandidate
          : 'center-focus',
        visualAsset: VALID_ASSETS.has(assetCandidate)
          ? (assetCandidate as VisualAssetId)
          : 'lightbulb',
        cameraMotion: VALID_CAMERAS.has(cameraCandidate)
          ? cameraCandidate
          : 'zoom-in',
        transition: idx === 0 ? 'fade' : stylePreset.defaultTransition,
        accentColor: stylePreset.accentColor,
        animationPresetId: 'fade_smooth',
        subtitleStartOffsetSec: 0,
        subtitleEndOffsetSec: dur,
      };
    }
  );

  return {
    provider: String(data.provider || 'gemini-4-hydrogen'),
    projectTitle: String(data.projectTitle || params.topic),
    fullScript: String(
      data.fullScript || normalizedScenes.map((s) => s.narration).join('\n')
    ),
    scenes: normalizedScenes,
  };
}
