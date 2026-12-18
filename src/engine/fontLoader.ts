import { CustomFontAsset, StudioProject } from '../types/studio';

const REGISTERED_FONT_IDS = new Set<string>();

export async function registerCustomFont(font: CustomFontAsset): Promise<boolean> {
  if (typeof window === 'undefined' || typeof FontFace === 'undefined') {
    return false;
  }
  if (REGISTERED_FONT_IDS.has(font.id)) {
    return true;
  }
  try {
    const face = new FontFace(font.name, `url(${font.dataUrl})`);
    const loaded = await face.load();
    document.fonts.add(loaded);
    REGISTERED_FONT_IDS.add(font.id);
    return true;
  } catch {
    return false;
  }
}

export async function registerProjectFonts(project: StudioProject): Promise<void> {
  const fonts = project.customFonts || [];
  if (fonts.length === 0) return;
  await Promise.all(fonts.map((f) => registerCustomFont(f)));
}

export async function readFontFileToAsset(file: File): Promise<CustomFontAsset> {
  const validExt = /\.(ttf|otf|woff|woff2)$/i.test(file.name);
  if (!validExt) {
    throw new Error('অনুগ্রহ করে বৈধ ফন্ট ফাইল (.ttf, .otf, .woff, .woff2) নির্বাচন করুন।');
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('ফন্ট ফাইলের আকার ৮ মেগাবাইটের কম হতে হবে।');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('ফন্ট ফাইল পড়া যায়নি।'));
    reader.readAsDataURL(file);
  });

  const baseName = file.name
    .replace(/\.(ttf|otf|woff2?)$/i, '')
    .replace(/[^a-zA-Z0-9\u0980-\u09FF\s_-]/g, '')
    .trim();
  const cleanFamily = baseName || `CustomFont_${Date.now()}`;
  const extMatch = file.name.match(/\.([a-z0-9]+)$/i);

  const asset: CustomFontAsset = {
    id: `font_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: cleanFamily,
    dataUrl,
    format: extMatch ? extMatch[1].toLowerCase() : 'ttf',
    addedAt: Date.now(),
  };

  const ok = await registerCustomFont(asset);
  if (!ok) {
    throw new Error('ব্রাউজার এই ফন্ট ফাইলটি লোড করতে পারেনি।');
  }
  return asset;
}
