export type VideoStyleId =
  | 'islamic'
  | 'storytelling'
  | 'cartoon'
  | 'educational'
  | 'infographic'
  | 'social'
  | 'motivational'
  | 'historical'
  | 'science';

export type AspectRatio = '16:9' | '9:16' | '1:1';
export type Resolution = '720p' | '1080p';

export type LayoutType =
  | 'center-focus'
  | 'split-left'
  | 'split-right'
  | 'kinetic-quote'
  | 'timeline-card'
  | 'stat-spotlight'
  | 'infographic-split'
  | 'comparison-cards'
  | 'step-list'
  | 'quote-frame'
  | 'character-dialogue';

export type CameraMotion =
  | 'zoom-in'
  | 'zoom-out'
  | 'pan-left'
  | 'pan-right'
  | 'ken-burns'
  | 'static';

export type TransitionType =
  | 'fade'
  | 'slide-left'
  | 'slide-right'
  | 'zoom-cross'
  | 'wipe'
  | 'dissolve'
  | 'scale-pop';

export type BgPatternType =
  | 'arabesque'
  | 'hills'
  | 'clouds'
  | 'grid'
  | 'rays'
  | 'parchment'
  | 'cosmos'
  | 'geometric'
  | 'arch-pillars'
  | 'waves'
  | 'circuit-mesh'
  | 'diagonal-stripes';

export type VisualAssetId =
  | 'mosque'
  | 'quran'
  | 'lantern'
  | 'atom'
  | 'planet'
  | 'rocket'
  | 'dna'
  | 'microscope'
  | 'clock'
  | 'sunrise'
  | 'trophy'
  | 'lightbulb'
  | 'chart'
  | 'globe'
  | 'scroll'
  | 'pillar'
  | 'narrator'
  | 'megaphone'
  | 'heart'
  | 'tree'
  | 'circuit'
  | 'compass'
  | 'graduation'
  | 'stars';

export type CharacterId =
  | 'none'
  | 'scholar'
  | 'storyteller'
  | 'cartoon-kid'
  | 'teacher'
  | 'scientist'
  | 'presenter'
  | 'explorer'
  | 'hero';

export type BackgroundPresetId =
  | 'auto'
  | 'mosque-night'
  | 'village-sunset'
  | 'cartoon-sky'
  | 'classroom-board'
  | 'infographic-dark'
  | 'neon-studio'
  | 'parchment-scroll'
  | 'cosmos-space';

export type SoundEffectId =
  | 'none'
  | 'whoosh'
  | 'chime'
  | 'pop'
  | 'ding'
  | 'swoosh'
  | 'applause'
  | 'drum-hit'
  | 'click';

export type BengaliFontFamily =
  | 'Hind Siliguri'
  | 'Noto Sans Bengali'
  | 'Tiro Bangla'
  | 'Baloo Da 2'
  | string;

export interface CustomFontAsset {
  id: string;
  name: string;
  dataUrl: string;
  format: string;
  addedAt: number;
}

export const BENGALI_FONTS: Array<{ id: string; labelBn: string }> = [
  { id: 'Hind Siliguri', labelBn: 'হিন্দ শিলিগুড়ি (আধুনিক পরিচ্ছন্ন)' },
  { id: 'Noto Sans Bengali', labelBn: 'নোটো স্যান্স বাংলা (পেশাদার পাঠযোগ্য)' },
  { id: 'Tiro Bangla', labelBn: 'তিরো বাংলা (সাহিত্য ও ইতিহাস সেরিফ)' },
  { id: 'Baloo Da 2', labelBn: 'বালু দা ২ (কার্টুন ও আকর্ষণীয়)' },
];

export type AnimationCategory =
  | 'fade'
  | 'slide'
  | 'zoom'
  | 'bounce'
  | 'typewriter'
  | 'float'
  | 'rotate'
  | 'parallax';

export interface AnimationPreset {
  id: string;
  nameBn: string;
  category: AnimationCategory;
  descriptionBn: string;
  entryEffect: 'fade' | 'slide-up' | 'slide-left' | 'slide-right' | 'zoom' | 'pop' | 'none';
  idleMotion: 'float' | 'sway' | 'rotate' | 'pulse' | 'orbit' | 'none';
  textReveal: 'fade-slide' | 'typewriter' | 'word-pop' | 'highlight-sweep';
  bgSpeed: number;
  parallaxDepth: number;
  scaleBoost: number;
}

export interface VideoStylePreset {
  id: VideoStyleId;
  nameBn: string;
  subtitleBn: string;
  descriptionBn: string;
  bgPrimary: string;
  bgSecondary: string;
  accentColor: string;
  accentSoft: string;
  textColor: string;
  mutedTextColor: string;
  bgPattern: BgPatternType;
  defaultTransition: TransitionType;
  defaultMusicId: string;
}

export const VIDEO_STYLES: Record<VideoStyleId, VideoStylePreset> = {
  islamic: {
    id: 'islamic',
    nameBn: 'ইসলামিক গল্প ও শিক্ষা',
    subtitleBn: 'জ্যামিতিক নকশা ও শান্ত সোনালি-সবুজ আবহ',
    descriptionBn: 'কুরআন, হাদিস, সীরাত ও নৈতিক গল্পের জন্য পরিচ্ছন্ন জ্যামিতিক ও ফানুস মোশন থিম।',
    bgPrimary: '#06211B',
    bgSecondary: '#0C3B2E',
    accentColor: '#E6B34B',
    accentSoft: 'rgba(230, 179, 75, 0.16)',
    textColor: '#F8FAFC',
    mutedTextColor: '#B8D4C9',
    bgPattern: 'arabesque',
    defaultTransition: 'fade',
    defaultMusicId: 'islamic_serene',
  },
  storytelling: {
    id: 'storytelling',
    nameBn: 'বাংলা গল্প ও কাহিনি',
    subtitleBn: 'সন্ধ্যা-সোনালি রঙ ও সিনেমাটিক আবহ',
    descriptionBn: 'রূপকথা, জীবনের গল্প, অডিওবুক ও আবেগপূর্ণ কাহিনির জন্য প্যারালাক্স ও ক্যামেরা প্যান থিম।',
    bgPrimary: '#1A1423',
    bgSecondary: '#2D2038',
    accentColor: '#F59E0B',
    accentSoft: 'rgba(245, 158, 11, 0.18)',
    textColor: '#FFFBEB',
    mutedTextColor: '#D6C7DF',
    bgPattern: 'hills',
    defaultTransition: 'fade',
    defaultMusicId: 'story_warm',
  },
  cartoon: {
    id: 'cartoon',
    nameBn: '২ডি কার্টুন অ্যানিমেশন',
    subtitleBn: 'উজ্জ্বল ভেক্টর চরিত্র ও গতিশীল বাউন্স',
    descriptionBn: 'সহজবোধ্য চরিত্র-ভিত্তিক এক্সপ্লেইনার, শিশুতোষ গল্প ও প্রাণবন্ত অ্যানিমেটেড উপস্থাপনার জন্য।',
    bgPrimary: '#10213A',
    bgSecondary: '#1B375F',
    accentColor: '#38BDF8',
    accentSoft: 'rgba(56, 189, 248, 0.18)',
    textColor: '#F8FAFC',
    mutedTextColor: '#BAE6FD',
    bgPattern: 'clouds',
    defaultTransition: 'slide-left',
    defaultMusicId: 'playful_marimba',
  },
  educational: {
    id: 'educational',
    nameBn: 'শিক্ষামূলক মোশন গ্রাফিক্স',
    subtitleBn: 'সুশৃঙ্খল গ্রিড ও স্পষ্ট শিক্ষণীয় লেআউট',
    descriptionBn: 'ক্লাস লেসন, টিউটোরিয়াল, পরীক্ষা প্রস্তুতি ও তথ্যবহুল ডায়াগ্রাম উপস্থাপনার জন্য উপযুক্ত।',
    bgPrimary: '#0F172A',
    bgSecondary: '#1E293B',
    accentColor: '#3B82F6',
    accentSoft: 'rgba(59, 130, 246, 0.18)',
    textColor: '#F8FAFC',
    mutedTextColor: '#CBD5E1',
    bgPattern: 'grid',
    defaultTransition: 'slide-left',
    defaultMusicId: 'edu_focus',
  },
  infographic: {
    id: 'infographic',
    nameBn: 'ইনফোগ্রাফিক ও ডাটা মোশন',
    subtitleBn: 'চার্ট, তুলনা কার্ড ও ধাপভিত্তিক বিশ্লেষণ',
    descriptionBn: 'পরিসংখ্যান, তুলনামূলক বিশ্লেষণ, ধাপে ধাপে প্রক্রিয়া ও আধুনিক বিজনেস ইনফোগ্রাফিক্সের জন্য।',
    bgPrimary: '#0B1320',
    bgSecondary: '#162238',
    accentColor: '#10B981',
    accentSoft: 'rgba(16, 185, 129, 0.18)',
    textColor: '#F8FAFC',
    mutedTextColor: '#A7F3D0',
    bgPattern: 'circuit-mesh',
    defaultTransition: 'wipe',
    defaultMusicId: 'edu_focus',
  },
  social: {
    id: 'social',
    nameBn: 'ইউটিউব শর্টস ও রিলস',
    subtitleBn: 'দ্রুতগতির ভিজ্যুয়াল ও বোল্ড সাবটাইটেল',
    descriptionBn: 'ইউটিউব শর্টস, ফেসবুক রিলস ও দ্রুত তথ্য শেয়ারের জন্য উচ্চ-কনট্রাস্ট ও ডায়নামিক জ্যামিতিক থিম।',
    bgPrimary: '#11131B',
    bgSecondary: '#1F2433',
    accentColor: '#F97316',
    accentSoft: 'rgba(249, 115, 22, 0.18)',
    textColor: '#FFFFFF',
    mutedTextColor: '#CBD5E1',
    bgPattern: 'geometric',
    defaultTransition: 'slide-left',
    defaultMusicId: 'motivational_pulse',
  },
  motivational: {
    id: 'motivational',
    nameBn: 'অনুপ্রেরণামূলক ভিডিও',
    subtitleBn: 'কাইনেটিক টাইপোগ্রাফি ও আলোর রশ্মি',
    descriptionBn: 'আত্মোন্নয়ন, লক্ষ্য নির্ধারণ ও প্রেরণাদায়ী উক্তির জন্য শক্তিশালী জুম ও উজ্জ্বল সূর্যোদয় থিম।',
    bgPrimary: '#181014',
    bgSecondary: '#311A22',
    accentColor: '#FB7185',
    accentSoft: 'rgba(251, 113, 133, 0.18)',
    textColor: '#FFF1F2',
    mutedTextColor: '#FECDD3',
    bgPattern: 'rays',
    defaultTransition: 'zoom-cross',
    defaultMusicId: 'motivational_pulse',
  },
  historical: {
    id: 'historical',
    nameBn: 'ঐতিহাসিক এক্সপ্লেইনার',
    subtitleBn: 'পার্চমেন্ট টেক্সচার ও সময়রেখা ফ্রেম',
    descriptionBn: 'প্রাচীন সভ্যতা, বাংলা ও বিশ্ব ইতিহাসের ঘটনাপ্রবাহ তুলে ধরার জন্য ক্লাসিক সেপিয়া-সোনালি থিম।',
    bgPrimary: '#1D1712',
    bgSecondary: '#33281E',
    accentColor: '#D97706',
    accentSoft: 'rgba(217, 119, 6, 0.18)',
    textColor: '#FEF3C7',
    mutedTextColor: '#D6C3A5',
    bgPattern: 'parchment',
    defaultTransition: 'wipe',
    defaultMusicId: 'history_drone',
  },
  science: {
    id: 'science',
    nameBn: 'বিজ্ঞান ও প্রযুক্তি এক্সপ্লেইনার',
    subtitleBn: 'মহাকাশ কক্ষপথ ও আধুনিক ডায়াগ্রাম',
    descriptionBn: 'পদার্থবিজ্ঞান, জীববিজ্ঞান, মহাকাশ ও আধুনিক প্রযুক্তির জটিল বিষয় সহজ ভিজ্যুয়ালে ব্যাখ্যার জন্য।',
    bgPrimary: '#081221',
    bgSecondary: '#0F223D',
    accentColor: '#2DD4BF',
    accentSoft: 'rgba(45, 212, 191, 0.16)',
    textColor: '#F0FDFA',
    mutedTextColor: '#99F6E4',
    bgPattern: 'cosmos',
    defaultTransition: 'zoom-cross',
    defaultMusicId: 'science_ambient',
  },
};

export interface VisualTemplate {
  id: string;
  nameBn: string;
  category: VideoStyleId;
  categoryLabelBn: string;
  descriptionBn: string;
  bgPrimary: string;
  bgSecondary: string;
  accentColor: string;
  textColor: string;
  fontFamily: BengaliFontFamily;
  bgPattern: BgPatternType;
  defaultLayout: LayoutType;
  defaultTransition: TransitionType;
  defaultCameraMotion: CameraMotion;
  defaultAnimationPresetId: string;
  defaultMusicId: string;
  previewAsset: VisualAssetId;
  defaultCharacterId?: CharacterId;
  defaultBackgroundId?: BackgroundPresetId;
  defaultSfxId?: SoundEffectId;
  recommendedAspectRatio?: AspectRatio;
  sampleScript: string;
  isCustom?: boolean;
}

export interface VisualAssetOption {
  id: VisualAssetId;
  labelBn: string;
  categoryBn: string;
}

export const VISUAL_ASSETS: VisualAssetOption[] = [
  { id: 'mosque', labelBn: 'মসজিদ ও চাঁদ', categoryBn: 'ইসলামিক' },
  { id: 'quran', labelBn: 'খোলা কিতাব ও আলো', categoryBn: 'ইসলামিক' },
  { id: 'lantern', labelBn: 'ফানুস প্রদীপ', categoryBn: 'ইসলামিক' },
  { id: 'atom', labelBn: 'পরমাণু ও কক্ষপথ', categoryBn: 'বিজ্ঞান' },
  { id: 'planet', labelBn: 'সৌরজগৎ ও গ্রহ', categoryBn: 'বিজ্ঞান' },
  { id: 'rocket', labelBn: 'মহাকাশ রকেট', categoryBn: 'বিজ্ঞান' },
  { id: 'dna', labelBn: 'ডিএনএ হেলিক্স', categoryBn: 'বিজ্ঞান' },
  { id: 'microscope', labelBn: 'অণুবীক্ষণ যন্ত্র', categoryBn: 'বিজ্ঞান' },
  { id: 'circuit', labelBn: 'প্রযুক্তি ও সার্কিট', categoryBn: 'প্রযুক্তি' },
  { id: 'clock', labelBn: 'সময় ও বালিঘড়ি', categoryBn: 'সাধারণ' },
  { id: 'sunrise', labelBn: 'পাহাড় ও সূর্যোদয়', categoryBn: 'অনুপ্রেরণা' },
  { id: 'trophy', labelBn: 'সাফল্যের শিখর', categoryBn: 'অনুপ্রেরণা' },
  { id: 'lightbulb', labelBn: 'নতুন ধারণা ও আলো', categoryBn: 'শিক্ষা' },
  { id: 'chart', labelBn: 'অগ্রগতি গ্রাফ', categoryBn: 'ইনফোগ্রাফিক' },
  { id: 'graduation', labelBn: 'শিক্ষা ও সনদ', categoryBn: 'শিক্ষা' },
  { id: 'globe', labelBn: 'বিশ্ব মানচিত্র', categoryBn: 'ভূগোল' },
  { id: 'scroll', labelBn: 'ইতিহাসের দলিল', categoryBn: 'ইতিহাস' },
  { id: 'pillar', labelBn: 'প্রাচীন স্থাপত্য', categoryBn: 'ইতিহাস' },
  { id: 'compass', labelBn: 'দিকনির্দেশনা কম্পাস', categoryBn: 'ভ্রমণ ও গল্প' },
  { id: 'narrator', labelBn: 'অ্যানিমেটেড বক্তা', categoryBn: 'কার্টুন' },
  { id: 'megaphone', labelBn: 'ঘোষণা ও বার্তা', categoryBn: 'সোশ্যাল' },
  { id: 'heart', labelBn: 'মানবতা ও ভালোবাসা', categoryBn: 'সামাজিক' },
  { id: 'tree', labelBn: 'প্রকৃতি ও বৃদ্ধি', categoryBn: 'প্রকৃতি' },
  { id: 'stars', labelBn: 'রাতের তারা ও নক্ষত্র', categoryBn: 'গল্প' },
];

export const LAYOUT_LABELS: Record<LayoutType, string> = {
  'center-focus': 'কেন্দ্রীয় ফোকাস',
  'split-left': 'বামে ভিজ্যুয়াল, ডানে লেখা',
  'split-right': 'ডানে ভিজ্যুয়াল, বামে লেখা',
  'kinetic-quote': 'কাইনেটিক শিরোনাম',
  'timeline-card': 'সময়রেখা কার্ড',
  'stat-spotlight': 'হাইলাইট ফ্রেম',
  'infographic-split': 'ইনফোগ্রাফিক ডাটা কার্ড',
  'comparison-cards': 'তুলনামূলক দুই কার্ড',
  'step-list': 'ধাপ-ভিত্তিক তালিকা',
  'quote-frame': 'বিশেষ উক্তি ফ্রেম',
  'character-dialogue': 'চরিত্র ও সংলাপ',
};

export const CAMERA_LABELS: Record<CameraMotion, string> = {
  'zoom-in': 'ধীরে জুম ইন',
  'zoom-out': 'ধীরে জুম আউট',
  'pan-left': 'বামে প্যান',
  'pan-right': 'ডানে প্যান',
  'ken-burns': 'সিনেমাটিক কেন-বার্নস',
  static: 'স্থির ক্যামেরা',
};

export const TRANSITION_LABELS: Record<TransitionType, string> = {
  fade: 'মসৃণ ফেইড',
  'slide-left': 'বামে স্লাইড',
  'slide-right': 'ডানে স্লাইড',
  'zoom-cross': 'জুম ক্রস',
  wipe: 'কার্টেন ওয়াইপ',
  dissolve: 'সিনেমাটিক ডিজলভ',
  'scale-pop': 'স্কেল পপ ট্রানজিশন',
};

export interface MusicTrack {
  id: string;
  titleBn: string;
  moodBn: string;
  bpm: number;
  durationLabel: string;
  scaleHz: number[];
  waveform: 'sine' | 'triangle';
}

export const ROYALTY_FREE_TRACKS: MusicTrack[] = [
  {
    id: 'islamic_serene',
    titleBn: 'শান্ত আধ্যাত্মিক সুর',
    moodBn: 'নিরিবিলি ও প্রশান্ত',
    bpm: 64,
    durationLabel: 'লুপ',
    scaleHz: [220, 261.63, 293.66, 329.63, 392.0, 440],
    waveform: 'sine',
  },
  {
    id: 'story_warm',
    titleBn: 'গল্পের উষ্ণ সাউন্ডস্কেপ',
    moodBn: 'আবেগপূর্ণ ও কোমল',
    bpm: 72,
    durationLabel: 'লুপ',
    scaleHz: [196, 246.94, 293.66, 329.63, 392.0, 493.88],
    waveform: 'triangle',
  },
  {
    id: 'edu_focus',
    titleBn: 'শিক্ষামূলক মৃদু তাল',
    moodBn: 'পরিচ্ছন্ন ও মনোযোগী',
    bpm: 88,
    durationLabel: 'লুপ',
    scaleHz: [261.63, 293.66, 329.63, 392.0, 440, 523.25],
    waveform: 'sine',
  },
  {
    id: 'playful_marimba',
    titleBn: 'প্রাণবন্ত কার্টুন মারিম্বা',
    moodBn: 'চঞ্চল ও আনন্দময়',
    bpm: 108,
    durationLabel: 'লুপ',
    scaleHz: [261.63, 329.63, 392.0, 440, 523.25, 659.25],
    waveform: 'triangle',
  },
  {
    id: 'motivational_pulse',
    titleBn: 'উদ্দীপনামূলক পালস',
    moodBn: 'শক্তিশালী ও গতিশীল',
    bpm: 112,
    durationLabel: 'লুপ',
    scaleHz: [220, 261.63, 329.63, 392.0, 440, 523.25],
    waveform: 'triangle',
  },
  {
    id: 'science_ambient',
    titleBn: 'কসমিক সায়েন্স অ্যাম্বিয়েন্ট',
    moodBn: 'ভবিষ্যৎমুখী ও গভীর',
    bpm: 76,
    durationLabel: 'লুপ',
    scaleHz: [174.61, 220, 261.63, 329.63, 392.0, 440],
    waveform: 'sine',
  },
  {
    id: 'history_drone',
    titleBn: 'ঐতিহ্যবাহী প্রাচীন সুর',
    moodBn: 'গম্ভীর ও ঐতিহাসিক',
    bpm: 68,
    durationLabel: 'লুপ',
    scaleHz: [196, 220, 261.63, 293.66, 349.23, 392.0],
    waveform: 'triangle',
  },
];

export type TtsVoiceName = 'Kore' | 'Zephyr' | 'Charon' | 'Fenrir' | 'Puck';

export const TTS_VOICES: Array<{
  id: TtsVoiceName;
  labelBn: string;
  genderBn: 'নারী' | 'পুরুষ';
  toneBn: string;
}> = [
  { id: 'Kore', labelBn: 'কোরে (Kore)', genderBn: 'নারী', toneBn: 'স্পষ্ট ও সাবলীল' },
  { id: 'Zephyr', labelBn: 'জেফির (Zephyr)', genderBn: 'নারী', toneBn: 'কোমল ও গল্পকার' },
  { id: 'Charon', labelBn: 'চ্যারন (Charon)', genderBn: 'পুরুষ', toneBn: 'গম্ভীর ও তথ্যচিত্র' },
  { id: 'Fenrir', labelBn: 'ফেনরির (Fenrir)', genderBn: 'পুরুষ', toneBn: 'উদ্দীপনামূলক ও দৃঢ়' },
  { id: 'Puck', labelBn: 'পাক (Puck)', genderBn: 'পুরুষ', toneBn: 'প্রাণবন্ত ও এক্সপ্লেইনার' },
];

export const TTS_VOICE_STYLES: Array<{ id: string; labelBn: string; prompt: string }> = [
  { id: 'narrator', labelBn: 'সাবলীল গল্পকার', prompt: 'Warm, expressive Bengali storyteller' },
  { id: 'educational', labelBn: 'শিক্ষামূলক স্পষ্ট', prompt: 'Clear, articulate Bengali teacher and explainer' },
  { id: 'islamic', labelBn: 'শান্ত আধ্যাত্মিক', prompt: 'Calm, respectful, serene Islamic narrator in Bengali' },
  { id: 'motivational', labelBn: 'উদ্দীপনামূলক দৃঢ়', prompt: 'Inspiring, energetic motivational speaker in Bengali' },
  { id: 'cartoon', labelBn: 'প্রাণবন্ত কার্টুন', prompt: 'Friendly, cheerful animated character narrator in Bengali' },
];

export interface SubtitleSettings {
  enabled: boolean;
  fontFamily: BengaliFontFamily;
  fontSize: 'small' | 'medium' | 'large';
  textColor: string;
  highlightColor: string;
  position: 'bottom' | 'center' | 'top';
  bgOpacity: number;
  shadowEnabled: boolean;
}

export const DEFAULT_SUBTITLE_SETTINGS: SubtitleSettings = {
  enabled: true,
  fontFamily: 'Noto Sans Bengali',
  fontSize: 'medium',
  textColor: '#FFFFFF',
  highlightColor: '#F59E0B',
  position: 'bottom',
  bgOpacity: 0.82,
  shadowEnabled: true,
};

export interface SceneAudioTiming {
  sceneId: string;
  startSec: number;
  endSec: number;
  speechDurationSec: number;
}

export interface SceneItem {
  id: string;
  index: number;
  episodeId?: string;
  templateId?: string;
  title: string;
  narration: string;
  subtitle: string;
  visualDescription: string;
  durationSec: number;
  layout: LayoutType;
  visualAsset: VisualAssetId;
  characterId?: CharacterId;
  backgroundId?: BackgroundPresetId;
  sfxId?: SoundEffectId;
  sfxVolume?: number;
  cameraMotion: CameraMotion;
  transition: TransitionType;
  accentColor?: string;
  bgPrimaryOverride?: string;
  bgSecondaryOverride?: string;
  textColorOverride?: string;
  fontFamilyOverride?: string;
  animationPresetId?: string;
  customImageDataUrl?: string;
  customImageName?: string;
  voiceoverDataUrl?: string;
  voiceoverName?: string;
  highlightWords?: string[];
  subtitleStartOffsetSec?: number;
  subtitleEndOffsetSec?: number;
  speechDurationSec?: number;
}

export interface EpisodeItem {
  id: string;
  index: number;
  title: string;
  templateId: string;
  script: string;
  backgroundId: BackgroundPresetId;
  characterId: CharacterId;
  customImageDataUrl?: string;
  customImageName?: string;
  animationPresetId: string;
  transition: TransitionType;
  cameraMotion: CameraMotion;
  subtitle: string;
  durationSec: number;
  sfxId?: SoundEffectId;
  voiceoverDataUrl?: string;
  voiceoverName?: string;
}

export interface VoiceSettings {
  mode: 'provider-tts' | 'browser-tts' | 'uploaded-audio' | 'recorded-audio' | 'silent';
  voiceURI: string;
  ttsVoiceName?: TtsVoiceName;
  ttsVoiceStyle?: string;
  rate: number;
  pitch: number;
  volume: number;
  pauseBetweenSec?: number;
  trimStartSec?: number;
  trimEndSec?: number;
  fadeInSec?: number;
  fadeOutSec?: number;
  uploadedAudioName?: string;
  uploadedAudioDataUrl?: string;
  measuredAudioDurationSec?: number;
  syncStatus?: 'synced-tts' | 'synced-waveform' | 'unsynced';
  syncNoteBn?: string;
  sceneAudioTimings?: SceneAudioTiming[];
}

export interface MusicSettings {
  enabled: boolean;
  trackId: string;
  volume: number;
  fadeInSec?: number;
  fadeOutSec?: number;
}

export interface ExportHistoryItem {
  id: string;
  format: 'webm' | 'mp4';
  resolution: Resolution;
  aspectRatio: AspectRatio;
  fileSizeBytes: number;
  durationSec: number;
  exportedAt: number;
}

export interface StudioProject {
  id: string;
  title: string;
  topic: string;
  script: string;
  style: VideoStyleId;
  templateId?: string;
  selectedTemplateIds?: string[];
  episodes?: EpisodeItem[];
  customColors?: {
    bgPrimary: string;
    bgSecondary: string;
    accentColor: string;
    textColor: string;
  };
  customFont?: BengaliFontFamily;
  customFonts?: CustomFontAsset[];
  sfxVolume?: number;
  aspectRatio: AspectRatio;
  resolution: Resolution;
  targetDurationSec: number;
  scenes: SceneItem[];
  voice: VoiceSettings;
  music: MusicSettings;
  subtitlesEnabled: boolean;
  subtitleSettings?: SubtitleSettings;
  sourceOrigin: 'template' | 'manual' | 'ai-assisted';
  createdAt: number;
  updatedAt: number;
  exports: ExportHistoryItem[];
}

export type StudioSection =
  | 'dashboard'
  | 'ai-generator'
  | 'templates'
  | 'episodes'
  | 'timeline'
  | 'voice'
  | 'scenes'
  | 'subtitles'
  | 'effects'
  | 'export'
  | 'projects';

export function getDimensions(
  aspectRatio: AspectRatio,
  resolution: Resolution
): { width: number; height: number } {
  const is1080 = resolution === '1080p';
  if (aspectRatio === '16:9') {
    return is1080 ? { width: 1920, height: 1080 } : { width: 1280, height: 720 };
  }
  if (aspectRatio === '9:16') {
    return is1080 ? { width: 1080, height: 1920 } : { width: 720, height: 1280 };
  }
  return is1080 ? { width: 1080, height: 1080 } : { width: 720, height: 720 };
}
