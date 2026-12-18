import { getTemplateById, VISUAL_TEMPLATES } from '../data/templates';
import {
  CameraMotion,
  DEFAULT_SUBTITLE_SETTINGS,
  EpisodeItem,
  LayoutType,
  SceneItem,
  StudioProject,
  TransitionType,
  VIDEO_STYLES,
  VideoStyleId,
  VisualAssetId,
  VISUAL_ASSETS,
  VisualTemplate,
} from '../types/studio';

const KEYWORD_ASSET_MAP: Array<{ keywords: string[]; asset: VisualAssetId }> = [
  {
    keywords: [
      'মসজিদ',
      'নামাজ',
      'সালাত',
      'ইবাদত',
      'ইসলাম',
      'আল্লাহ',
      'রমজান',
      'চাঁদ',
      'mosque',
      'islam',
      'prayer',
      'ramadan',
    ],
    asset: 'mosque',
  },
  {
    keywords: [
      'কুরআন',
      'হাদিস',
      'কিতাব',
      'বই',
      'জ্ঞান',
      'পড়া',
      'আয়াত',
      'quran',
      'hadith',
      'book',
      'verse',
    ],
    asset: 'quran',
  },
  {
    keywords: ['ফানুস', 'আলো', 'রোজ', 'সাহরি', 'ইফতার', 'রাত', 'নূর', 'lantern', 'light'],
    asset: 'lantern',
  },
  {
    keywords: ['পরমাণু', 'অণু', 'ইলেকট্রন', 'পদার্থ', 'রাসায়নিক', 'শক্তি', 'atom', 'physics', 'energy'],
    asset: 'atom',
  },
  {
    keywords: ['গ্রহ', 'পৃথিবী', 'মহাকাশ', 'সূর্য', 'নক্ষত্র', 'সৌরজগৎ', 'planet', 'space', 'solar'],
    asset: 'planet',
  },
  {
    keywords: ['রকেট', 'উৎক্ষেপণ', 'অভিযান', 'গতি', 'মহাকাশযান', 'rocket', 'launch'],
    asset: 'rocket',
  },
  {
    keywords: ['ডিএনএ', 'জিন', 'কোষ', 'প্রাণ', 'জীববিজ্ঞান', 'শরীর', 'dna', 'biology', 'cell'],
    asset: 'dna',
  },
  {
    keywords: ['গবেষণা', 'পরীক্ষা', 'অণুবীক্ষণ', 'ল্যাব', 'বিজ্ঞান', 'science', 'research', 'lab'],
    asset: 'microscope',
  },
  {
    keywords: ['প্রযুক্তি', 'কম্পিউটার', 'সফটওয়্যার', 'ডিজিটাল', 'এআই', 'সার্কিট', 'ai', 'tech', 'software'],
    asset: 'circuit',
  },
  {
    keywords: ['সময়', 'ঘড়ি', 'অতীত', 'ভবিষ্যৎ', 'মিনিট', 'সেকেন্ড', 'বয়স', 'time', 'clock', 'future'],
    asset: 'clock',
  },
  {
    keywords: ['ভোর', 'সূর্যোদয়', 'সকাল', 'নতুন', 'আশা', 'পাহাড়', 'sunrise', 'morning', 'hope'],
    asset: 'sunrise',
  },
  {
    keywords: ['সাফল্য', 'জয়', 'লক্ষ্য', 'চ্যাম্পিয়ন', 'পুরস্কার', 'অর্জন', 'success', 'goal', 'win'],
    asset: 'trophy',
  },
  {
    keywords: ['ধারণা', 'আইডিয়া', 'বুদ্ধি', 'সৃজনশীল', 'চিন্তা', 'idea', 'creative', 'mind'],
    asset: 'lightbulb',
  },
  {
    keywords: [
      'উন্নতি',
      'গ্রাফ',
      'অর্থনীতি',
      'ব্যবসা',
      'হিসাব',
      'সংখ্যা',
      'ডেটা',
      'ডাটা',
      'শতাংশ',
      'chart',
      'data',
      'stat',
      'business',
      'growth',
    ],
    asset: 'chart',
  },
  {
    keywords: ['শিক্ষা', 'বিদ্যালয়', 'বিশ্ববিদ্যালয়', 'ছাত্র', 'পরীক্ষা', 'শিখুন', 'school', 'learn', 'education'],
    asset: 'graduation',
  },
  {
    keywords: ['বিশ্ব', 'মানচিত্র', 'দেশ', 'বাংলাদেশ', 'ভ্রমণ', 'পৃথিবীর', 'world', 'global', 'map'],
    asset: 'globe',
  },
  {
    keywords: ['ইতিহাস', 'দলিল', 'পত্র', 'লিপি', 'প্রাচীন', 'ঐতিহ্য', 'history', 'ancient', 'heritage'],
    asset: 'scroll',
  },
  {
    keywords: ['সভ্যতা', 'স্তম্ভ', 'স্থাপত্য', 'রাজ্য', 'সম্রাট', 'দুর্গ', 'empire', 'architecture'],
    asset: 'pillar',
  },
  {
    keywords: ['দিক', 'পথ', 'যাত্রা', 'কম্পাস', 'অভিযাত্রী', 'journey', 'compass', 'path'],
    asset: 'compass',
  },
  {
    keywords: ['গল্প', 'বক্তা', 'বলছি', 'শুনুন', 'মানুষ', 'বন্ধু', 'story', 'character', 'friend'],
    asset: 'narrator',
  },
  {
    keywords: ['ঘোষণা', 'বার্তা', 'সাবস্ক্রাইব', 'শেয়ার', 'ভিডিও', 'দেখুন', 'shorts', 'subscribe', 'share'],
    asset: 'megaphone',
  },
  {
    keywords: ['ভালোবাসা', 'দয়া', 'মানবতা', 'সহযোগিতা', 'দান', 'হৃদয়', 'kindness', 'love', 'help'],
    asset: 'heart',
  },
  {
    keywords: ['প্রকৃতি', 'গাছ', 'পরিবেশ', 'সবুজ', 'বৃক্ষ', 'পানি', 'nature', 'tree', 'green'],
    asset: 'tree',
  },
  {
    keywords: ['আকাশ', 'তারা', 'স্বপ্ন', 'রাত্রি', 'কল্পনা', 'star', 'dream', 'night'],
    asset: 'stars',
  },
];

const STYLE_DEFAULT_ASSETS: Record<VideoStyleId, VisualAssetId[]> = {
  islamic: ['mosque', 'quran', 'lantern', 'heart', 'stars'],
  storytelling: ['narrator', 'sunrise', 'compass', 'lantern', 'tree'],
  cartoon: ['narrator', 'lightbulb', 'rocket', 'trophy', 'megaphone'],
  educational: ['graduation', 'lightbulb', 'chart', 'globe', 'clock'],
  infographic: ['chart', 'circuit', 'lightbulb', 'globe', 'trophy'],
  social: ['megaphone', 'chart', 'lightbulb', 'trophy', 'circuit'],
  motivational: ['sunrise', 'trophy', 'rocket', 'compass', 'lightbulb'],
  historical: ['scroll', 'pillar', 'globe', 'clock', 'compass'],
  science: ['atom', 'planet', 'dna', 'microscope', 'rocket'],
};

const LAYOUT_ROTATION: LayoutType[] = [
  'center-focus',
  'split-left',
  'split-right',
  'kinetic-quote',
  'timeline-card',
  'stat-spotlight',
  'infographic-split',
  'step-list',
];

const CAMERA_ROTATION: CameraMotion[] = [
  'zoom-in',
  'pan-right',
  'ken-burns',
  'pan-left',
  'zoom-out',
];

const TRANSITION_ROTATION: TransitionType[] = [
  'fade',
  'slide-left',
  'slide-right',
  'zoom-cross',
  'wipe',
  'dissolve',
  'scale-pop',
];

const EPISODE_DEFAULT_TITLES_BN = [
  'Episode 01 — গল্পের শুরু',
  'Episode 02 — মূল ঘটনা ও বিশ্লেষণ',
  'Episode 03 — গুরুত্বপূর্ণ শিক্ষা',
  'Episode 04 — গল্পের সমাপ্তি',
  'Episode 05 — বিশেষ সংযোজন',
  'Episode 06 — চূড়ান্ত বার্তা',
];

export function matchAssetForSentence(
  sentence: string,
  style: VideoStyleId,
  index: number
): VisualAssetId {
  const lower = sentence.toLowerCase();
  for (const entry of KEYWORD_ASSET_MAP) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      return entry.asset;
    }
  }
  const defaults = STYLE_DEFAULT_ASSETS[style] || STYLE_DEFAULT_ASSETS.educational;
  return defaults[index % defaults.length];
}

export function buildSceneTitle(sentence: string, index: number): string {
  const clean = sentence
    .replace(/[।.!?,"'‘’“”]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = clean.split(' ').filter(Boolean);
  if (words.length === 0) {
    return `দৃশ্য ${index + 1}`;
  }
  const slice = words.slice(0, Math.min(4, words.length)).join(' ');
  return words.length > 4 ? `${slice}...` : slice;
}

export function buildSubtitle(sentence: string): string {
  const clean = sentence.trim();
  if (clean.length <= 92) return clean;
  return `${clean.slice(0, 89).trim()}...`;
}

export function extractHighlightWords(sentence: string): string[] {
  const clean = sentence.replace(/[।.,!?'"‘’“”]/g, ' ').trim();
  const words = clean.split(/\s+/).filter((w) => w.length >= 4);
  if (words.length === 0) return [];
  const longest = [...words].sort((a, b) => b.length - a.length);
  return longest.slice(0, 2);
}

export function generateSceneDescription(
  sentence: string,
  style: VideoStyleId,
  asset: VisualAssetId
): string {
  const assetLabel =
    VISUAL_ASSETS.find((a) => a.id === asset)?.labelBn || 'অ্যানিমেটেড আইকন';
  const styleLabel = VIDEO_STYLES[style].nameBn;
  const snippet = buildSceneTitle(sentence, 0);
  return `${styleLabel} আবহে "${assetLabel}" ভেক্টর ইলাস্ট্রেশন ও "${snippet}" বিষয়ক কাইনেটিক উপস্থাপনা।`;
}

export function splitBengaliScriptToSentences(script: string): string[] {
  const rawLines = script
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (rawLines.length === 0) return [];

  const rawParts: string[] = [];
  for (const line of rawLines) {
    const cleaned = line.replace(/[।|]+/g, '।').trim();
    // Split on Bengali dari (।), ?, ! or non-numeric period followed by whitespace
    const parts = cleaned
      .split(/(?<=[।!?])\s+|(?<=[^\d]\.)\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 1);
    rawParts.push(...parts);
  }

  if (rawParts.length === 0) return [];

  if (rawParts.length === 1 && rawParts[0].split(/\s+/).length > 26) {
    const words = rawParts[0].split(/\s+/);
    const chunks: string[] = [];
    for (let i = 0; i < words.length; i += 14) {
      chunks.push(words.slice(i, i + 14).join(' '));
    }
    return chunks.slice(0, 24);
  }

  const merged: string[] = [];
  for (const part of rawParts) {
    const wordCount = part.split(/\s+/).length;
    if (merged.length > 0 && wordCount < 3) {
      merged[merged.length - 1] = `${merged[merged.length - 1]} ${part}`;
    } else {
      merged.push(part);
    }
  }

  return merged.slice(0, 24);
}

export function planScenesFromScript(params: {
  script: string;
  style: VideoStyleId;
  targetDurationSec: number;
  template?: VisualTemplate;
  episodeId?: string;
}): SceneItem[] {
  const { script, style, targetDurationSec, template, episodeId } = params;
  const sentences = splitBengaliScriptToSentences(script);

  if (sentences.length === 0) {
    return [];
  }

  const preset = VIDEO_STYLES[style];
  const accent = template?.accentColor || preset.accentColor;
  const totalWords = sentences.reduce(
    (sum, s) => sum + Math.max(4, s.split(/\s+/).length),
    0
  );

  return sentences.map((sentence, idx) => {
    const words = Math.max(4, sentence.split(/\s+/).length);
    const proportional = Math.round((words / totalWords) * targetDurationSec);
    const durationSec = Math.max(3.5, Math.min(12, proportional || 5));
    const asset = matchAssetForSentence(sentence, style, idx);

    return {
      id: `scene_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      index: idx,
      episodeId,
      templateId: template?.id,
      title: buildSceneTitle(sentence, idx),
      narration: sentence,
      subtitle: buildSubtitle(sentence),
      visualDescription: generateSceneDescription(sentence, style, asset),
      durationSec,
      layout:
        idx === 0
          ? template?.defaultLayout || 'center-focus'
          : LAYOUT_ROTATION[idx % LAYOUT_ROTATION.length],
      visualAsset: asset,
      characterId: template?.defaultCharacterId || 'none',
      backgroundId: template?.defaultBackgroundId || 'auto',
      sfxId: idx === 0 ? template?.defaultSfxId || 'none' : 'none',
      sfxVolume: 0.7,
      cameraMotion:
        idx === 0 && template
          ? template.defaultCameraMotion
          : CAMERA_ROTATION[idx % CAMERA_ROTATION.length],
      transition:
        idx === 0
          ? 'fade'
          : template?.defaultTransition ||
            TRANSITION_ROTATION[idx % TRANSITION_ROTATION.length],
      accentColor: accent,
      animationPresetId: template?.defaultAnimationPresetId || 'fade_smooth',
      highlightWords: extractHighlightWords(sentence),
      subtitleStartOffsetSec: 0,
      subtitleEndOffsetSec: durationSec,
    };
  });
}

export function applyTemplateToProject(
  project: StudioProject,
  template: VisualTemplate
): StudioProject {
  const existingSelected = project.selectedTemplateIds || [];
  const nextSelected = existingSelected.includes(template.id)
    ? existingSelected
    : [template.id, ...existingSelected];

  return {
    ...project,
    style: template.category,
    templateId: template.id,
    selectedTemplateIds: nextSelected,
    customColors: {
      bgPrimary: template.bgPrimary,
      bgSecondary: template.bgSecondary,
      accentColor: template.accentColor,
      textColor: template.textColor,
    },
    customFont: template.fontFamily,
    aspectRatio: template.recommendedAspectRatio || project.aspectRatio,
    music: {
      ...project.music,
      trackId: template.defaultMusicId,
    },
    subtitleSettings: {
      ...(project.subtitleSettings || DEFAULT_SUBTITLE_SETTINGS),
      fontFamily: template.fontFamily,
      highlightColor: template.accentColor,
    },
    scenes: project.scenes.map((sc, idx) => ({
      ...sc,
      templateId: template.id,
      accentColor: template.accentColor,
      animationPresetId: template.defaultAnimationPresetId,
      characterId: template.defaultCharacterId || sc.characterId || 'none',
      backgroundId: template.defaultBackgroundId || sc.backgroundId || 'auto',
      transition: idx === 0 ? 'fade' : template.defaultTransition,
      layout: idx === 0 ? template.defaultLayout : sc.layout,
    })),
    updatedAt: Date.now(),
  };
}

export function generateLocalTemplateScript(params: {
  topic: string;
  style: VideoStyleId;
  sceneCount?: number;
}): { title: string; script: string } {
  const cleanTopic = params.topic.trim() || 'জ্ঞানের আলো';
  const count = Math.max(3, Math.min(7, params.sceneCount || 5));

  const templatesByStyle: Record<VideoStyleId, string[]> = {
    islamic: [
      `${cleanTopic} আমাদের আত্মিক শান্তি ও নৈতিক জীবনের এক উজ্জ্বল দিকনির্দেশনা।`,
      `পবিত্র কুরআন ও সুন্নাহর আলোকে প্রতিটি মানুষের জীবনে সত্য ও ন্যায়ের চর্চা জরুরি।`,
      `দৈনন্দিন ব্যস্ততার মাঝেও ধৈর্য, কৃতজ্ঞতা ও মানবসেবা আমাদের হৃদয়কে আলোকিত করে।`,
      `নিয়মিত ভালো কাজ ও সৎ নিয়ত একজন মানুষের দুনিয়া ও আখিরাতের কল্যাণ বয়ে আনে।`,
      `আসুন, ${cleanTopic} বিষয়ে আমরা নিজেরা সচেতন হই এবং সবার মাঝে কল্যাণের বার্তা ছড়িয়ে দিই।`,
    ],
    storytelling: [
      `একটি ছোট্ট ভাবনা থেকেই শুরু হয়েছিল ${cleanTopic} নিয়ে আমাদের আজকের গল্প।`,
      `প্রতিটি মানুষের পথচলায় এমন কিছু মুহূর্ত আসে যা পুরো দৃষ্টিভঙ্গি বদলে দেয়।`,
      `অন্ধকার যত গভীরই হোক, ধৈর্য আর আশার আলো ঠিকই নতুন পথ দেখায়।`,
      `সময়ের স্রোতে আমরা বুঝতে পারি, প্রকৃত শক্তি লুকিয়ে থাকে আমাদের ভেতরের বিশ্বাসে।`,
      `${cleanTopic}-এর এই গল্পটি আমাদের মনে করিয়ে দেয় প্রতিটি দিনই নতুন শুরুর সুযোগ।`,
    ],
    cartoon: [
      `হ্যালো বন্ধুরা, আজ আমরা সহজ ও মজার উপায়ে জানব ${cleanTopic} সম্পর্কে!`,
      `প্রথমেই বুঝতে হবে কেন ${cleanTopic} আমাদের দৈনন্দিন জীবনে এত গুরুত্বপূর্ণ।`,
      `ছোট ছোট ধাপ অনুসরণ করলে যেকোনো কঠিন বিষয়ই পানির মতো সহজ হয়ে যায়।`,
      `সঠিক অভ্যাস আর কৌতূহল নিয়ে এগোলে দারুণ সব ফলাফল পাওয়া সম্ভব।`,
      `ভিডিওটি ভালো লাগলে বন্ধুদের সাথে শেয়ার করুন এবং নতুন কিছু শেখা চালিয়ে যান!`,
    ],
    educational: [
      `আজকের শিক্ষামূলক পর্বে আমরা ধাপে ধাপে শিখব ${cleanTopic}-এর মূল ধারণা।`,
      `যেকোনো বিষয় গভীরভাবে বুঝতে হলে এর মৌলিক কাঠামো ও কারণ জানা প্রয়োজন।`,
      `বাস্তব জীবনের উদাহরণের মাধ্যমে বিষয়টি পর্যবেক্ষণ করলে ধারণাটি দ্রুত স্পষ্ট হয়।`,
      `নিয়মিত অনুশীলন ও বিশ্লেষণমূলক চিন্তা আমাদের দক্ষতা কয়েক গুণ বাড়িয়ে দেয়।`,
      `সংক্ষেপে, ${cleanTopic} আয়ত্ত করতে পারলে শিক্ষাজীবন ও কর্মক্ষেত্রে এগিয়ে থাকা সহজ হয়।`,
    ],
    infographic: [
      `আজকের ইনফোগ্রাফিক বিশ্লেষণে দেখুন ${cleanTopic} সম্পর্কিত ৩টি গুরুত্বপূর্ণ তথ্য ও পরিসংখ্যান।`,
      `সঠিক ডেটা ও তুলনামূলক চিত্র আমাদের সিদ্ধান্ত গ্রহণের গতি ৪০ শতাংশ পর্যন্ত বাড়িয়ে দেয়।`,
      `প্রথম ধাপে লক্ষ্য নির্ধারণ এবং দ্বিতীয় ধাপে ধারাবাহিক অগ্রগতি পরিমাপ করা জরুরি।`,
      `তথ্য-প্রমাণ ভিত্তিক পরিকল্পনা অনুসরণ করলে ঝুঁকি কমে এবং সাফল্যের হার বহুগুণ বাড়ে।`,
      `${cleanTopic} নিয়ে এই ভিজ্যুয়াল রিপোর্টটি সংরক্ষণ করুন এবং আপনার দলের সাথে শেয়ার করুন।`,
    ],
    motivational: [
      `${cleanTopic} কেবল একটি শব্দ নয়, এটি নিজেকে নতুন করে গড়ে তোলার প্রত্যয়।`,
      `বড় সাফল্যের জন্য এক দিনে নয়, প্রতিদিন ছোট ছোট পদক্ষেপ নিতে হয়।`,
      `বাধা এলে থেমে যাবেন না, বরং প্রতিটি চ্যালেঞ্জকে শেখার সুযোগ হিসেবে দেখুন।`,
      `আপনার সময়, মনোযোগ ও ধারাবাহিক পরিশ্রমই আপনাকে স্বপ্নের শিখরে পৌঁছে দেবে।`,
      `আজ থেকেই শুরু করুন, কারণ আপনার সেরা সময় এখনই তৈরি হচ্ছে।`,
    ],
    historical: [
      `ইতিহাসের পাতায় ${cleanTopic} একটি অত্যন্ত তাৎপর্যপূর্ণ অধ্যায় হিসেবে বিবেচিত।`,
      `শতাব্দীর পর শতাব্দী ধরে মানুষের চিন্তা, সংস্কৃতি ও সমাজে এর গভীর প্রভাব পড়েছে।`,
      `প্রাচীন দলিল ও স্থাপত্য আজও সেই সময়ের জ্ঞান ও সৃজনশীলতার সাক্ষ্য বহন করে।`,
      `অতীতের অভিজ্ঞতা ও শিক্ষা থেকেই গড়ে উঠেছে আমাদের আজকের আধুনিক সভ্যতা।`,
      `ইতিহাস জানা মানে কেবল অতীত দেখা নয়, বরং ভবিষ্যতের সঠিক পথ তৈরি করা।`,
    ],
    science: [
      `বিজ্ঞানের বিস্ময়কর জগতে ${cleanTopic} একটি অত্যন্ত আকর্ষণীয় গবেষণার বিষয়।`,
      `ক্ষুদ্রতম কণা থেকে শুরু করে বিশাল মহাকাশ পর্যন্ত প্রতিটি নিয়ম সুনির্দিষ্ট সূত্রে বাঁধা।`,
      `পর্যবেক্ষণ ও পরীক্ষার মাধ্যমে বিজ্ঞানীরা এই প্রাকৃতিক রহস্যগুলোর সমাধান খুঁজে বের করেন।`,
      `আধুনিক প্রযুক্তি ও গবেষণায় ${cleanTopic} আমাদের জীবনযাত্রাকে আরও সহজ ও উন্নত করছে।`,
      `কৌতূহলই বিজ্ঞানের চালিকাশক্তি—তাই প্রশ্ন করুন এবং নতুন সত্য আবিষ্কার করুন।`,
    ],
    social: [
      `মাত্র কয়েক সেকেন্ডে জেনে নিন ${cleanTopic} সম্পর্কে সবচেয়ে গুরুত্বপূর্ণ তিনটি তথ্য!`,
      `অনেকেই বিষয়টি জানলেও সঠিক কৌশল না জানায় কাঙ্ক্ষিত ফল পান না।`,
      `ধারাবাহিকতা ও সঠিক পরিকল্পনা অনুসরণ করলে দ্রুত পরিবর্তন চোখে পড়ে।`,
      `তথ্যটি গুরুত্বপূর্ণ মনে হলে সংরক্ষণ করুন এবং অন্যদের জানার সুযোগ করে দিন।`,
    ],
  };

  const lines = (templatesByStyle[params.style] || templatesByStyle.educational).slice(
    0,
    count
  );
  return {
    title: cleanTopic,
    script: lines.join('\n'),
  };
}

export function syncEpisodesToScenes(
  project: StudioProject,
  customTemplates: VisualTemplate[] = []
): StudioProject {
  const episodes = project.episodes || [];
  if (episodes.length === 0) {
    return project;
  }

  const allTemplates = [...customTemplates, ...VISUAL_TEMPLATES];
  const existingByEpId = new Map<string, SceneItem[]>();
  for (const sc of project.scenes) {
    if (sc.episodeId) {
      const list = existingByEpId.get(sc.episodeId) || [];
      list.push(sc);
      existingByEpId.set(sc.episodeId, list);
    }
  }

  const nextScenes: SceneItem[] = [];
  let sceneGlobalIdx = 0;

  episodes.forEach((ep, epIdx) => {
    const tpl =
      allTemplates.find((t) => t.id === ep.templateId) ||
      getTemplateById(ep.templateId) ||
      VISUAL_TEMPLATES[0];
    const sentences = splitBengaliScriptToSentences(ep.script);
    const lines = sentences.length > 0 ? sentences : [ep.subtitle || ep.title];
    const prevEpScenes = existingByEpId.get(ep.id) || [];

    const totalEpDur = Math.max(3, ep.durationSec || lines.length * 5);
    const totalWords = lines.reduce(
      (sum, l) => sum + Math.max(3, l.split(/\s+/).length),
      0
    );

    lines.forEach((line, lineIdx) => {
      const words = Math.max(3, line.split(/\s+/).length);
      const propDur =
        lines.length === 1
          ? totalEpDur
          : Math.max(
              2.5,
              Number(((words / totalWords) * totalEpDur).toFixed(1))
            );
      const prevMatch = prevEpScenes[lineIdx];
      const asset = matchAssetForSentence(line, tpl.category, sceneGlobalIdx);

      nextScenes.push({
        id:
          prevMatch?.id ||
          `scene_${ep.id}_${lineIdx}_${Math.random().toString(36).slice(2, 5)}`,
        index: sceneGlobalIdx,
        episodeId: ep.id,
        templateId: tpl.id,
        title:
          lines.length === 1
            ? ep.title
            : `${ep.title.split('—')[0].trim()} · ${buildSceneTitle(line, lineIdx)}`,
        narration: line,
        subtitle:
          lines.length === 1 && ep.subtitle.trim()
            ? ep.subtitle.trim()
            : buildSubtitle(line),
        visualDescription: generateSceneDescription(line, tpl.category, asset),
        durationSec: propDur,
        layout:
          lineIdx === 0
            ? tpl.defaultLayout
            : LAYOUT_ROTATION[sceneGlobalIdx % LAYOUT_ROTATION.length],
        visualAsset: asset,
        characterId: ep.characterId ?? tpl.defaultCharacterId ?? 'none',
        backgroundId: ep.backgroundId ?? tpl.defaultBackgroundId ?? 'auto',
        sfxId: lineIdx === 0 ? ep.sfxId ?? tpl.defaultSfxId ?? 'none' : 'none',
        sfxVolume: prevMatch?.sfxVolume ?? 0.75,
        cameraMotion: ep.cameraMotion || tpl.defaultCameraMotion,
        transition:
          sceneGlobalIdx === 0
            ? 'fade'
            : ep.transition || tpl.defaultTransition,
        accentColor: tpl.accentColor,
        animationPresetId:
          ep.animationPresetId || tpl.defaultAnimationPresetId,
        customImageDataUrl: ep.customImageDataUrl || prevMatch?.customImageDataUrl,
        customImageName: ep.customImageName || prevMatch?.customImageName,
        voiceoverDataUrl: lineIdx === 0 ? ep.voiceoverDataUrl : undefined,
        voiceoverName: lineIdx === 0 ? ep.voiceoverName : undefined,
        highlightWords: extractHighlightWords(line),
        subtitleStartOffsetSec: 0,
        subtitleEndOffsetSec: propDur,
      });
      sceneGlobalIdx += 1;
    });
  });

  const combinedScript = episodes
    .map((e) => e.script.trim())
    .filter(Boolean)
    .join('\n');
  const combinedDuration = nextScenes.reduce((s, x) => s + x.durationSec, 0);

  return {
    ...project,
    script: combinedScript || project.script,
    targetDurationSec: Math.max(10, Math.round(combinedDuration)),
    scenes: nextScenes,
    updatedAt: Date.now(),
  };
}

export function planMultiTemplateEpisodesAndScenes(params: {
  title?: string;
  topic?: string;
  script: string;
  selectedTemplateIds: string[];
  targetDurationSec: number;
  customTemplates?: VisualTemplate[];
}): {
  title: string;
  script: string;
  episodes: EpisodeItem[];
  scenes: SceneItem[];
  primaryTemplate: VisualTemplate;
} {
  const allTemplates = [...(params.customTemplates || []), ...VISUAL_TEMPLATES];
  const tplList = (
    params.selectedTemplateIds.length > 0
      ? params.selectedTemplateIds
      : [VISUAL_TEMPLATES[0].id]
  )
    .map((id) => allTemplates.find((t) => t.id === id) || VISUAL_TEMPLATES[0]);

  const primaryTemplate = tplList[0];
  let cleanScript = params.script.trim();
  const initialSentences = splitBengaliScriptToSentences(cleanScript);
  const isShortTopic =
    initialSentences.length <= 1 && cleanScript.split(/\s+/).length <= 10;

  let projectTitle =
    params.title?.trim() ||
    (isShortTopic ? cleanScript.slice(0, 48) : buildSceneTitle(cleanScript, 0));

  if (isShortTopic) {
    const topicText = params.topic?.trim() || cleanScript || primaryTemplate.nameBn;
    const generatedLines: string[] = [];
    if (tplList.length > 1) {
      // Generate story lines spanning the styles of all selected templates
      tplList.forEach((tpl, idx) => {
        const gen = generateLocalTemplateScript({
          topic: topicText,
          style: tpl.category,
          sceneCount: 4,
        });
        const lines = splitBengaliScriptToSentences(gen.script);
        generatedLines.push(lines[idx % lines.length] || lines[0]);
      });
    } else {
      const gen = generateLocalTemplateScript({
        topic: topicText,
        style: primaryTemplate.category,
        sceneCount: 4,
      });
      generatedLines.push(...splitBengaliScriptToSentences(gen.script));
    }
    cleanScript = generatedLines.join('\n');
    projectTitle = topicText.slice(0, 56);
  }

  const sentences = splitBengaliScriptToSentences(cleanScript);
  const safeSentences =
    sentences.length > 0
      ? sentences
      : [primaryTemplate.sampleScript.split('\n')[0] || 'নতুন বাংলা মোশন গল্প।'];

  // Decide number of episodes: at least tplList.length (if sentences allow or 1 line per episode from template sample)
  const episodeCount =
    tplList.length > 1
      ? tplList.length
      : Math.min(4, Math.max(1, safeSentences.length));

  const episodes: EpisodeItem[] = [];
  const totalDur = Math.max(12, params.targetDurationSec || episodeCount * 6);
  const perEpDur = Math.max(4, Math.round(totalDur / episodeCount));

  for (let i = 0; i < episodeCount; i++) {
    const tpl = tplList[i % tplList.length];
    let epSentences: string[] = [];

    if (safeSentences.length >= episodeCount) {
      const start = Math.floor((i * safeSentences.length) / episodeCount);
      const end = Math.floor(((i + 1) * safeSentences.length) / episodeCount);
      epSentences = safeSentences.slice(start, Math.max(start + 1, end));
    } else {
      // More selected templates than input sentences: assign existing sentences then supplement from template sample script
      epSentences = [
        safeSentences[i] ||
          splitBengaliScriptToSentences(tpl.sampleScript)[0] ||
          `${projectTitle} — ${tpl.nameBn}`,
      ];
    }

    const epScript = epSentences.join('\n');
    const epDefaultTitle =
      EPISODE_DEFAULT_TITLES_BN[i] || `Episode ${String(i + 1).padStart(2, '0')} — ${tpl.nameBn}`;

    episodes.push({
      id: `ep_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`,
      index: i,
      title: epDefaultTitle,
      templateId: tpl.id,
      script: epScript,
      backgroundId: tpl.defaultBackgroundId || 'auto',
      characterId: tpl.defaultCharacterId || 'none',
      animationPresetId: tpl.defaultAnimationPresetId,
      transition: i === 0 ? 'fade' : tpl.defaultTransition,
      cameraMotion: tpl.defaultCameraMotion,
      subtitle: buildSubtitle(epSentences[0] || epScript),
      durationSec: Math.max(4, epSentences.length * Math.max(4, Math.round(perEpDur / epSentences.length))),
      sfxId: tpl.defaultSfxId || (i === 0 ? 'chime' : 'whoosh'),
    });
  }

  const tempProject: StudioProject = {
    id: 'temp',
    title: projectTitle,
    topic: params.topic?.trim() || projectTitle,
    script: episodes.map((e) => e.script).join('\n'),
    style: primaryTemplate.category,
    templateId: primaryTemplate.id,
    selectedTemplateIds: tplList.map((t) => t.id),
    episodes,
    aspectRatio: primaryTemplate.recommendedAspectRatio || '16:9',
    resolution: '720p',
    targetDurationSec: totalDur,
    scenes: [],
    voice: {
      mode: 'browser-tts',
      voiceURI: '',
      rate: 0.95,
      pitch: 1,
      volume: 1,
    },
    music: {
      enabled: true,
      trackId: primaryTemplate.defaultMusicId,
      volume: 0.22,
    },
    subtitlesEnabled: true,
    sourceOrigin: 'template',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    exports: [],
  };

  const synced = syncEpisodesToScenes(tempProject, params.customTemplates);

  return {
    title: projectTitle,
    script: synced.script,
    episodes,
    scenes: synced.scenes,
    primaryTemplate,
  };
}

export function episodeToPreviewProject(
  project: StudioProject,
  episode: EpisodeItem,
  customTemplates: VisualTemplate[] = []
): StudioProject {
  const allTemplates = [...customTemplates, ...VISUAL_TEMPLATES];
  const tpl =
    allTemplates.find((t) => t.id === episode.templateId) ||
    getTemplateById(episode.templateId) ||
    VISUAL_TEMPLATES[0];

  const matchingScenes = project.scenes.filter((s) => s.episodeId === episode.id);
  const singleEpProject = syncEpisodesToScenes(
    {
      ...project,
      episodes: [episode],
      scenes: matchingScenes,
    },
    customTemplates
  );

  const hasEpVoice = Boolean(episode.voiceoverDataUrl);

  return {
    ...project,
    id: `preview_ep_${episode.id}`,
    title: episode.title,
    style: tpl.category,
    templateId: tpl.id,
    customColors: {
      bgPrimary: tpl.bgPrimary,
      bgSecondary: tpl.bgSecondary,
      accentColor: tpl.accentColor,
      textColor: tpl.textColor,
    },
    customFont: tpl.fontFamily,
    episodes: [episode],
    scenes: singleEpProject.scenes.map((sc) => ({
      ...sc,
      templateId: tpl.id,
      characterId: episode.characterId,
      backgroundId: episode.backgroundId,
    })),
    voice: hasEpVoice
      ? {
          ...project.voice,
          mode: 'uploaded-audio',
          uploadedAudioDataUrl: episode.voiceoverDataUrl,
          uploadedAudioName: episode.voiceoverName || episode.title,
          trimStartSec: 0,
          trimEndSec: 0,
        }
      : project.voice,
    music: {
      ...project.music,
      trackId: tpl.defaultMusicId || project.music.trackId,
    },
  };
}

export function normalizeProject(project: StudioProject): StudioProject {
  const defaultTplId = project.templateId || 'islamic_01';
  const selectedTemplateIds =
    project.selectedTemplateIds && project.selectedTemplateIds.length > 0
      ? project.selectedTemplateIds
      : [defaultTplId];

  let episodes = project.episodes;
  let scenes = project.scenes || [];

  if (!episodes || episodes.length === 0) {
    if (scenes.length > 0) {
      const grouped = new Map<string, SceneItem[]>();
      const orderedKeys: string[] = [];
      scenes.forEach((sc, idx) => {
        const key = sc.episodeId || `ep_auto_${Math.floor(idx / 2)}`;
        if (!grouped.has(key)) {
          grouped.set(key, []);
          orderedKeys.push(key);
        }
        grouped.get(key)!.push(sc);
      });

      episodes = orderedKeys.map((key, idx) => {
        const groupScenes = grouped.get(key)!;
        const first = groupScenes[0];
        const tplId =
          first.templateId ||
          selectedTemplateIds[idx % selectedTemplateIds.length] ||
          defaultTplId;
        return {
          id: first.episodeId || key,
          index: idx,
          title:
            EPISODE_DEFAULT_TITLES_BN[idx] ||
            `Episode ${String(idx + 1).padStart(2, '0')} — ${first.title}`,
          templateId: tplId,
          script: groupScenes.map((g) => g.narration).join('\n'),
          backgroundId: first.backgroundId || 'auto',
          characterId: first.characterId || 'none',
          customImageDataUrl: first.customImageDataUrl,
          customImageName: first.customImageName,
          animationPresetId: first.animationPresetId || 'fade_smooth',
          transition: first.transition || 'fade',
          cameraMotion: first.cameraMotion || 'zoom-in',
          subtitle: first.subtitle,
          durationSec: Math.max(
            3,
            Math.round(groupScenes.reduce((s, g) => s + g.durationSec, 0))
          ),
          sfxId: first.sfxId || 'none',
          voiceoverDataUrl: first.voiceoverDataUrl,
          voiceoverName: first.voiceoverName,
        };
      });

      scenes = scenes.map((sc, idx) => ({
        ...sc,
        episodeId: sc.episodeId || `ep_auto_${Math.floor(idx / 2)}`,
        templateId: sc.templateId || defaultTplId,
      }));
    } else {
      episodes = [];
    }
  }

  return {
    ...project,
    templateId: defaultTplId,
    selectedTemplateIds,
    episodes,
    scenes,
    customFonts: project.customFonts || [],
    sfxVolume: project.sfxVolume ?? 0.65,
    exports: project.exports || [],
  };
}

export function createDefaultProjects(): StudioProject[] {
  const now = Date.now();

  const sample1Script = [
    'রাতের আকাশে চাঁদ ওঠার সাথে সাথেই শুরু হয় পবিত্রতার এক প্রশান্ত অনুভূতি।',
    'কুরআনের আলো আমাদের হৃদয়ে ধৈর্য, দয়া ও সত্যের পথ প্রদর্শন করে।',
    'দরিদ্র ও অসহায় মানুষের পাশে দাঁড়ানোই প্রকৃত মানবিকতা ও ইবাদতের সৌন্দর্য।',
    'সময়ের প্রতিটি মুহূর্ত ভালো কাজ ও কৃতজ্ঞতার মাধ্যমে অর্থবহ করে তুলুন।',
  ].join('\n');

  const sample2Script = [
    'আমাদের সৌরজগতের কেন্দ্রে থাকা সূর্য প্রতি সেকেন্ডে বিপুল পরিমাণ শক্তি বিকিরণ করে।',
    'পৃথিবী নিজ কক্ষপথে ঘোরার ফলে দিন, রাত এবং ঋতুর বৈচিত্র্যময় পরিবর্তন ঘটে।',
    'আধুনিক মহাকাশ রকেট ও টেলিস্কোপ আমাদের নতুন গ্রহ ও নক্ষত্র সম্পর্কে জানাচ্ছে।',
    'বিজ্ঞানের প্রতিটি আবিষ্কার মানুষের কৌতূহল ও গবেষণার এক অনন্য ফসল।',
  ].join('\n');

  const sample3Script = [
    'সাফল্য কখনো হঠাৎ আসে না, এটি তৈরি হয় প্রতিদিনের ছোট ছোট অভ্যাসের মাধ্যমে।',
    'লক্ষ্য পরিষ্কার থাকলে কঠিন পথও ধীরে ধীরে সহজ হতে শুরু করে।',
    'ব্যর্থতা মানে শেষ নয়, বরং নতুন কৌশলে আবার শুরু করার অভিজ্ঞতা।',
    'আজকের এক ঘণ্টা বিনিয়োগই আগামী দিনের বড় পরিবর্তনের ভিত্তি গড়ে দেয়।',
  ].join('\n');

  const makeProject = (
    id: string,
    title: string,
    topic: string,
    script: string,
    templateIds: string[],
    aspectRatio: StudioProject['aspectRatio'],
    targetDurationSec: number,
    offsetMs: number
  ): StudioProject => {
    const planned = planMultiTemplateEpisodesAndScenes({
      title,
      topic,
      script,
      selectedTemplateIds: templateIds,
      targetDurationSec,
    });
    const tpl = planned.primaryTemplate;

    return {
      id,
      title,
      topic,
      script: planned.script,
      style: tpl.category,
      templateId: tpl.id,
      selectedTemplateIds: templateIds,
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
      targetDurationSec,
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
      createdAt: now - offsetMs,
      updatedAt: now - offsetMs,
      exports: [],
    };
  };

  return [
    makeProject(
      'sample_islamic_01',
      'পবিত্রতা ও মানবসেবার আলো',
      'ইসলামিক নৈতিকতা ও মানবসেবা',
      sample1Script,
      ['islamic_01', 'islamic_02', 'story_01', 'islamic_03'],
      '16:9',
      24,
      3600_000 * 5
    ),
    makeProject(
      'sample_science_02',
      'সৌরজগৎ ও ইনফোগ্রাফিক বিশ্লেষণ',
      'সৌরজগৎ এবং মহাকাশ বিজ্ঞান',
      sample2Script,
      ['science_01', 'info_01', 'edu_01'],
      '16:9',
      24,
      3600_000 * 3
    ),
    makeProject(
      'sample_motivation_03',
      'সাফল্যের প্রতিদিনের অভ্যাস',
      'আত্মোন্নয়ন ও সাফল্যের কৌশল',
      sample3Script,
      ['shorts_01', 'cartoon_01', 'motiv_01'],
      '9:16',
      20,
      3600_000
    ),
  ];
}
