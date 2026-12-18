import {
  BackgroundPresetId,
  BgPatternType,
  CharacterId,
  SoundEffectId,
} from '../types/studio';

export interface CharacterLibraryOption {
  id: CharacterId;
  nameBn: string;
  categoryBn: string;
  descriptionBn: string;
  primaryColor: string;
  secondaryColor: string;
}

export const CHARACTER_LIBRARY: CharacterLibraryOption[] = [
  {
    id: 'none',
    nameBn: 'কোনো চরিত্র নয় (শুধু ভেক্টর)',
    categoryBn: 'ডিফল্ট',
    descriptionBn: 'দৃশ্যে শুধু মূল ভেক্টর আইকন বা আপলোড করা ছবি দেখানো হবে।',
    primaryColor: '#F59E0B',
    secondaryColor: '#1E293B',
  },
  {
    id: 'scholar',
    nameBn: 'আলেম ও নৈতিক বক্তা',
    categoryBn: 'ইসলামিক',
    descriptionBn: 'পাঞ্জাবি ও টুপি পরিহিত শান্ত সৌম্য ইসলামিক আলোচক চরিত্র।',
    primaryColor: '#E6B34B',
    secondaryColor: '#0C3B2E',
  },
  {
    id: 'storyteller',
    nameBn: 'বাংলার গল্পকার',
    categoryBn: 'গল্প',
    descriptionBn: 'উষ্ণ আবেগপূর্ণ কণ্ঠে গল্প বলা চশমা ও শাল পরিহিত কথক।',
    primaryColor: '#F59E0B',
    secondaryColor: '#3B2848',
  },
  {
    id: 'cartoon-kid',
    nameBn: '২ডি কার্টুন বন্ধু (রাফি)',
    categoryBn: 'কার্টুন',
    descriptionBn: 'প্রাণবন্ত, হাসিখুশি ও কৌতূহলী ২ডি কার্টুন শিশু চরিত্র।',
    primaryColor: '#38BDF8',
    secondaryColor: '#F97316',
  },
  {
    id: 'teacher',
    nameBn: 'শিক্ষক ও মেন্টর',
    categoryBn: 'শিক্ষা',
    descriptionBn: 'ক্লাসরুম ও টিউটোরিয়াল বোঝানোর জন্য পরিপাটি শিক্ষক চরিত্র।',
    primaryColor: '#3B82F6',
    secondaryColor: '#1E293B',
  },
  {
    id: 'scientist',
    nameBn: 'বিজ্ঞানী ও গবেষক',
    categoryBn: 'বিজ্ঞান ও ইনফো',
    descriptionBn: 'ল্যাব কোট ও চশমা পরিহিত প্রযুক্তি ও বিজ্ঞান বিশ্লেষক।',
    primaryColor: '#2DD4BF',
    secondaryColor: '#0F223D',
  },
  {
    id: 'presenter',
    nameBn: 'স্টুডিও উপস্থাপক',
    categoryBn: 'শর্টস ও ইনফোগ্রাফিক',
    descriptionBn: 'রিলস, শর্টস ও ডেটা উপস্থাপনার জন্য আধুনিক প্রেজেন্টার।',
    primaryColor: '#F97316',
    secondaryColor: '#1F2937',
  },
  {
    id: 'explorer',
    nameBn: 'অভিযাত্রী ও ভ্রমণকারী',
    categoryBn: 'ভ্রমণ ও ইতিহাস',
    descriptionBn: 'ব্যাগ ও টুপি পরা ইতিহাস এবং ভ্রমণ কাহিনির অভিযাত্রী।',
    primaryColor: '#D97706',
    secondaryColor: '#2D241C',
  },
  {
    id: 'hero',
    nameBn: 'অনুপ্রেরণাদায়ী নায়ক',
    categoryBn: 'মোটিভেশন',
    descriptionBn: 'আত্মবিশ্বাসী ভঙ্গিতে দাঁড়ানো সাফল্যের প্রতীকী চরিত্র।',
    primaryColor: '#FB7185',
    secondaryColor: '#311A22',
  },
];

export interface BackgroundLibraryOption {
  id: BackgroundPresetId;
  nameBn: string;
  descriptionBn: string;
  bgPrimary: string;
  bgSecondary: string;
  accentColor: string;
  pattern: BgPatternType;
}

export const BACKGROUND_LIBRARY: BackgroundLibraryOption[] = [
  {
    id: 'auto',
    nameBn: 'টেমপ্লেট অনুযায়ী স্বয়ংক্রিয়',
    descriptionBn: 'নির্বাচিত টেমপ্লেটের নিজস্ব ব্যাকগ্রাউন্ড ও রঙ ব্যবহার করবে।',
    bgPrimary: '#0F172A',
    bgSecondary: '#1E293B',
    accentColor: '#F59E0B',
    pattern: 'grid',
  },
  {
    id: 'mosque-night',
    nameBn: 'ইসলামিক রাত্রি ও আরবেস্ক',
    descriptionBn: 'গভীর পান্না-সবুজ ও সোনালি জ্যামিতিক রাতের নকশা।',
    bgPrimary: '#051F19',
    bgSecondary: '#0C3B2E',
    accentColor: '#E6B34B',
    pattern: 'arabesque',
  },
  {
    id: 'village-sunset',
    nameBn: 'গোধূলি পাহাড় ও নদী',
    descriptionBn: 'বাংলা গল্পের জন্য সন্ধ্যা পাহাড় ও সোনালি দিগন্ত।',
    bgPrimary: '#1A1423',
    bgSecondary: '#31213D',
    accentColor: '#F59E0B',
    pattern: 'hills',
  },
  {
    id: 'cartoon-sky',
    nameBn: 'কার্টুন মেঘলা আকাশ',
    descriptionBn: 'ভাসমান সাদা মেঘ ও উজ্জ্বল আকাশী নীল কার্টুন পটভূমি।',
    bgPrimary: '#0F2544',
    bgSecondary: '#1B3F70',
    accentColor: '#38BDF8',
    pattern: 'clouds',
  },
  {
    id: 'classroom-board',
    nameBn: 'একাডেমিক গ্রিড বোর্ড',
    descriptionBn: 'শিক্ষা ও টিউটোরিয়ালের জন্য চলমান পরিপাটি ব্লুপ্রিন্ট গ্রিড।',
    bgPrimary: '#0D192B',
    bgSecondary: '#172A46',
    accentColor: '#3B82F6',
    pattern: 'grid',
  },
  {
    id: 'infographic-dark',
    nameBn: 'ইনফোগ্রাফিক সার্কিট প্যানেল',
    descriptionBn: 'ডাটা চার্ট ও তুলনামূলক কার্ডের জন্য আধুনিক ডার্ক সার্কিট।',
    bgPrimary: '#09151C',
    bgSecondary: '#112836',
    accentColor: '#10B981',
    pattern: 'circuit-mesh',
  },
  {
    id: 'neon-studio',
    nameBn: 'শর্টস ডায়াগোনাল স্টুডিও',
    descriptionBn: 'ইউটিউব শর্টস ও রিলসের জন্য উচ্চ-গতির ডায়াগোনাল স্ট্রাইপ।',
    bgPrimary: '#14111E',
    bgSecondary: '#261D38',
    accentColor: '#F97316',
    pattern: 'diagonal-stripes',
  },
  {
    id: 'parchment-scroll',
    nameBn: 'ঐতিহ্যবাহী পার্চমেন্ট ফ্রেম',
    descriptionBn: 'ইতিহাস ও সাহিত্যের জন্য সেপিয়া বর্ডার ও উষ্ণ টেক্সচার।',
    bgPrimary: '#1D1712',
    bgSecondary: '#33281E',
    accentColor: '#D97706',
    pattern: 'parchment',
  },
  {
    id: 'cosmos-space',
    nameBn: 'নক্ষত্রময় মহাকাশ কক্ষপথ',
    descriptionBn: 'ঝিকিমিকি তারা ও গভীর মহাজাগতিক নীল-ভায়োলেট পটভূমি।',
    bgPrimary: '#070B19',
    bgSecondary: '#101C3D',
    accentColor: '#2DD4BF',
    pattern: 'cosmos',
  },
];

export interface SoundEffectOption {
  id: SoundEffectId;
  nameBn: string;
  descriptionBn: string;
  durationSec: number;
}

export const SFX_LIBRARY: SoundEffectOption[] = [
  {
    id: 'none',
    nameBn: 'কোনো SFX নয়',
    descriptionBn: 'দৃশ্যের শুরুতে আলাদা সাউন্ড ইফেক্ট বাজবে না।',
    durationSec: 0,
  },
  {
    id: 'whoosh',
    nameBn: 'স্লাইড হুশ (Whoosh)',
    descriptionBn: 'দৃশ্য পরিবর্তনের সময় মসৃণ বাতাসের শব্দ।',
    durationSec: 0.45,
  },
  {
    id: 'chime',
    nameBn: 'মৃদু ঘণ্টাধ্বনি (Chime)',
    descriptionBn: 'শিক্ষা, ইসলামিক ও গুরুত্বপূর্ণ বার্তার শুরুতে প্রশান্ত সুর।',
    durationSec: 0.9,
  },
  {
    id: 'pop',
    nameBn: 'কার্টুন বাবল পপ (Pop)',
    descriptionBn: 'আইকন বা টেক্সট পপ করার জন্য চটপটে শব্দ।',
    durationSec: 0.22,
  },
  {
    id: 'ding',
    nameBn: 'আইডিয়া ডিং (Ding)',
    descriptionBn: 'নতুন টিপস বা মূল পয়েন্ট হাইলাইট করার উজ্জ্বল টোন।',
    durationSec: 0.75,
  },
  {
    id: 'swoosh',
    nameBn: 'ফাস্ট সুশ (Swoosh)',
    descriptionBn: 'শর্টস ও রিলসের দ্রুত ট্রানজিশনের জন্য।',
    durationSec: 0.35,
  },
  {
    id: 'applause',
    nameBn: 'উৎসাহ ও করতালি (Sparkle)',
    descriptionBn: 'গল্পের সমাপ্তি বা সাফল্যের দৃশ্যে উৎসবমুখর আবহ।',
    durationSec: 1.1,
  },
  {
    id: 'drum-hit',
    nameBn: 'ড্রাম পাঞ্চ (Impact)',
    descriptionBn: 'মোটিভেশন ও চমকপ্রদ পরিসংখ্যানে জোরালো শুরু।',
    durationSec: 0.5,
  },
  {
    id: 'click',
    nameBn: 'ডিজিটাল ক্লিক (UI Click)',
    descriptionBn: 'ইনফোগ্রাফিক ও প্রযুক্তি স্লাইডের পরিচ্ছন্ন টিক শব্দ।',
    durationSec: 0.15,
  },
];
