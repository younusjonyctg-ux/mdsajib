import { getAnimationPresetById } from '../data/animationPresets';
import { BACKGROUND_LIBRARY, CHARACTER_LIBRARY } from '../data/libraries';
import { getTemplateById } from '../data/templates';
import {
  AnimationPreset,
  AspectRatio,
  BgPatternType,
  CameraMotion,
  CharacterId,
  DEFAULT_SUBTITLE_SETTINGS,
  SceneItem,
  StudioProject,
  SubtitleSettings,
  TransitionType,
  VIDEO_STYLES,
  VisualAssetId,
  VisualTemplate,
} from '../types/studio';

const IMAGE_CACHE = new Map<string, HTMLImageElement>();

export function getCachedImage(dataUrl: string): HTMLImageElement | null {
  const existing = IMAGE_CACHE.get(dataUrl);
  if (existing) {
    return existing.complete && existing.naturalWidth > 0 ? existing : null;
  }
  const img = new Image();
  img.src = dataUrl;
  IMAGE_CACHE.set(dataUrl, img);
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export async function preloadProjectImages(
  project: StudioProject
): Promise<void> {
  const urls = project.scenes
    .map((s) => s.customImageDataUrl)
    .filter((u): u is string => Boolean(u));
  await Promise.all(
    urls.map(
      (url) =>
        new Promise<void>((resolve) => {
          const cached = IMAGE_CACHE.get(url);
          if (cached && cached.complete) {
            resolve();
            return;
          }
          const img = new Image();
          img.onload = () => {
            IMAGE_CACHE.set(url, img);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = url;
        })
    )
  );
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function easeOutBack(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

function easeInOutQuad(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export interface ResolvedVisualTheme {
  bgPrimary: string;
  bgSecondary: string;
  accentColor: string;
  accentSoft: string;
  textColor: string;
  fontFamily: string;
  bgPattern: BgPatternType;
}

export function resolveProjectTheme(
  project: StudioProject,
  customTemplates: VisualTemplate[] = []
): ResolvedVisualTheme {
  const stylePreset = VIDEO_STYLES[project.style] || VIDEO_STYLES.educational;
  const tpl = getTemplateById(project.templateId, customTemplates);

  const bgPrimary =
    project.customColors?.bgPrimary || tpl?.bgPrimary || stylePreset.bgPrimary;
  const bgSecondary =
    project.customColors?.bgSecondary ||
    tpl?.bgSecondary ||
    stylePreset.bgSecondary;
  const accentColor =
    project.customColors?.accentColor ||
    tpl?.accentColor ||
    stylePreset.accentColor;
  const textColor =
    project.customColors?.textColor || tpl?.textColor || stylePreset.textColor;
  const fontFamily = project.customFont || tpl?.fontFamily || 'Hind Siliguri';
  const bgPattern = tpl?.bgPattern || stylePreset.bgPattern;

  return {
    bgPrimary,
    bgSecondary,
    accentColor,
    accentSoft: `${accentColor}2A`,
    textColor,
    fontFamily,
    bgPattern,
  };
}

export function resolveSceneTheme(
  project: StudioProject,
  scene: SceneItem,
  customTemplates: VisualTemplate[] = []
): ResolvedVisualTheme {
  const base = resolveProjectTheme(project, customTemplates);
  const episode = scene.episodeId
    ? project.episodes?.find((ep) => ep.id === scene.episodeId)
    : undefined;

  const tplId = scene.templateId || episode?.templateId || project.templateId;
  const sceneTpl = getTemplateById(tplId, customTemplates);
  const bgId =
    scene.backgroundId && scene.backgroundId !== 'auto'
      ? scene.backgroundId
      : episode?.backgroundId && episode.backgroundId !== 'auto'
        ? episode.backgroundId
        : sceneTpl?.defaultBackgroundId && sceneTpl.defaultBackgroundId !== 'auto'
          ? sceneTpl.defaultBackgroundId
          : 'auto';

  const bgPreset =
    bgId !== 'auto' ? BACKGROUND_LIBRARY.find((b) => b.id === bgId) : undefined;

  const isSceneOverriddenTpl = Boolean(sceneTpl && tplId !== project.templateId);

  const bgPrimary =
    scene.bgPrimaryOverride ||
    bgPreset?.bgPrimary ||
    (isSceneOverriddenTpl ? sceneTpl!.bgPrimary : base.bgPrimary);
  const bgSecondary =
    scene.bgSecondaryOverride ||
    bgPreset?.bgSecondary ||
    (isSceneOverriddenTpl ? sceneTpl!.bgSecondary : base.bgSecondary);
  const accentColor =
    scene.accentColor ||
    (isSceneOverriddenTpl ? sceneTpl!.accentColor : bgPreset?.accentColor || base.accentColor);
  const textColor =
    scene.textColorOverride ||
    (isSceneOverriddenTpl ? sceneTpl!.textColor : base.textColor);
  const fontFamily =
    scene.fontFamilyOverride ||
    (isSceneOverriddenTpl ? sceneTpl!.fontFamily : base.fontFamily);
  const bgPattern =
    bgPreset?.pattern ||
    (isSceneOverriddenTpl ? sceneTpl!.bgPattern : base.bgPattern);

  return {
    bgPrimary,
    bgSecondary,
    accentColor,
    accentSoft: `${accentColor}2A`,
    textColor,
    fontFamily,
    bgPattern,
  };
}

function drawBackgroundPattern(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: ResolvedVisualTheme,
  timeSec: number,
  bgSpeed = 1
): void {
  const t = timeSec * Math.max(0.2, bgSpeed);

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, theme.bgPrimary);
  grad.addColorStop(1, theme.bgSecondary);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const glowX = w * (0.5 + 0.12 * Math.sin(t * 0.4));
  const glowY = h * (0.42 + 0.08 * Math.cos(t * 0.3));
  const rad = ctx.createRadialGradient(
    glowX,
    glowY,
    10,
    glowX,
    glowY,
    Math.max(w, h) * 0.62
  );
  rad.addColorStop(0, theme.accentSoft);
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  switch (theme.bgPattern) {
    case 'arabesque': {
      ctx.strokeStyle = theme.accentColor;
      ctx.globalAlpha = 0.09;
      ctx.lineWidth = 1.5;
      const step = Math.max(80, Math.min(w, h) * 0.14);
      const drift = (t * 12) % step;
      for (let x = -step + drift; x < w + step; x += step) {
        for (let y = -step; y < h + step; y += step) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(t * 0.06);
          ctx.strokeRect(-step * 0.25, -step * 0.25, step * 0.5, step * 0.5);
          ctx.rotate(Math.PI / 4);
          ctx.strokeRect(-step * 0.25, -step * 0.25, step * 0.5, step * 0.5);
          ctx.restore();
        }
      }
      break;
    }
    case 'arch-pillars': {
      ctx.strokeStyle = theme.accentColor;
      ctx.globalAlpha = 0.12;
      ctx.lineWidth = 2;
      const cols = 4;
      const colW = w / cols;
      for (let i = 0; i < cols; i++) {
        const cx = colW * (i + 0.5);
        const shiftY = Math.sin(t * 0.6 + i) * 6;
        ctx.beginPath();
        ctx.arc(cx, h * 0.28 + shiftY, colW * 0.32, Math.PI, 0);
        ctx.lineTo(cx + colW * 0.32, h * 0.92);
        ctx.moveTo(cx - colW * 0.32, h * 0.28 + shiftY);
        ctx.lineTo(cx - colW * 0.32, h * 0.92);
        ctx.stroke();
      }
      break;
    }
    case 'grid': {
      ctx.strokeStyle = theme.textColor;
      ctx.globalAlpha = 0.06;
      ctx.lineWidth = 1;
      const spacing = Math.max(40, Math.min(w, h) * 0.07);
      const offset = (t * 14) % spacing;
      for (let x = offset; x < w; x += spacing) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = offset; y < h; y += spacing) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      break;
    }
    case 'circuit-mesh': {
      ctx.strokeStyle = theme.accentColor;
      ctx.fillStyle = theme.accentColor;
      ctx.globalAlpha = 0.11;
      ctx.lineWidth = 1.5;
      const step = Math.max(70, Math.min(w, h) * 0.12);
      const drift = (t * 18) % step;
      for (let x = -step + drift; x < w + step; x += step) {
        for (let y = 0; y < h + step; y += step) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + step * 0.5, y);
          ctx.lineTo(x + step * 0.75, y + step * 0.35);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(x + step * 0.75, y + step * 0.35, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case 'cosmos': {
      ctx.fillStyle = theme.textColor;
      for (let i = 0; i < 48; i++) {
        const sx = ((i * 197.3 + t * 4) % w + w) % w;
        const sy = ((i * 341.7) % 1) * h;
        const twinkle = 0.2 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2 + i));
        ctx.globalAlpha = twinkle * 0.6;
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 3) + 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 0.1;
      ctx.strokeStyle = theme.accentColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(
        w * 0.5,
        h * 0.5,
        w * 0.42,
        h * 0.22,
        -0.25 + t * 0.03,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      break;
    }
    case 'rays': {
      ctx.translate(w * 0.5, h * 0.45);
      ctx.rotate(t * 0.06);
      ctx.fillStyle = theme.accentColor;
      ctx.globalAlpha = 0.06;
      const rays = 14;
      const maxR = Math.max(w, h);
      for (let i = 0; i < rays; i++) {
        const a0 = (i * Math.PI * 2) / rays;
        const a1 = a0 + Math.PI / rays / 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a0) * maxR, Math.sin(a0) * maxR);
        ctx.lineTo(Math.cos(a1) * maxR, Math.sin(a1) * maxR);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'hills': {
      ctx.fillStyle = theme.accentColor;
      for (let layer = 0; layer < 3; layer++) {
        ctx.globalAlpha = 0.055 + layer * 0.03;
        ctx.beginPath();
        const baseY = h * (0.68 + layer * 0.09);
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 40) {
          const y =
            baseY +
            Math.sin(x * 0.004 + t * (0.25 + layer * 0.1) + layer) * (h * 0.05);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'waves': {
      ctx.strokeStyle = theme.accentColor;
      ctx.lineWidth = 2;
      for (let layer = 0; layer < 4; layer++) {
        ctx.globalAlpha = 0.08 + layer * 0.025;
        ctx.beginPath();
        const baseY = h * (0.25 + layer * 0.18);
        for (let x = 0; x <= w; x += 24) {
          const y =
            baseY + Math.sin(x * 0.008 + t * (0.8 + layer * 0.2) + layer) * 18;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      break;
    }
    case 'clouds': {
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = 0.07;
      for (let i = 0; i < 6; i++) {
        const cx = (((i * 0.24 + t * 0.025) % 1.3) - 0.15) * w;
        const cy = h * (0.18 + (i % 3) * 0.22);
        const r = Math.min(w, h) * (0.06 + (i % 2) * 0.025);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.arc(cx + r * 0.85, cy - r * 0.2, r * 0.8, 0, Math.PI * 2);
        ctx.arc(cx + r * 1.6, cy + r * 0.05, r * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'parchment': {
      ctx.strokeStyle = theme.accentColor;
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 2;
      const m = Math.min(w, h) * 0.04;
      ctx.strokeRect(m, m, w - m * 2, h - m * 2);
      ctx.globalAlpha = 0.1;
      ctx.strokeRect(m + 8, m + 8, w - (m + 8) * 2, h - (m + 8) * 2);
      break;
    }
    case 'diagonal-stripes': {
      ctx.strokeStyle = theme.accentColor;
      ctx.globalAlpha = 0.07;
      ctx.lineWidth = 14;
      const gap = 72;
      const shift = (t * 28) % gap;
      for (let x = -h + shift; x < w + h; x += gap) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x - h * 0.6, h);
        ctx.stroke();
      }
      break;
    }
    case 'geometric':
    default: {
      ctx.strokeStyle = theme.accentColor;
      ctx.globalAlpha = 0.1;
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const px = w * ((i * 0.17 + 0.08) % 1);
        const py = h * ((i * 0.29 + 0.12) % 1);
        const sz = Math.min(w, h) * 0.06;
        ctx.save();
        ctx.translate(px, py + Math.sin(t + i) * 10);
        ctx.rotate(t * 0.25 + i);
        ctx.strokeRect(-sz / 2, -sz / 2, sz, sz);
        ctx.restore();
      }
      break;
    }
  }
  ctx.restore();
}

function drawVisualAsset(
  ctx: CanvasRenderingContext2D,
  asset: VisualAssetId,
  cx: number,
  cy: number,
  size: number,
  timeSec: number,
  accent: string,
  ink: string,
  entryProgress: number,
  preset: AnimationPreset,
  customImageDataUrl?: string
): void {
  // Compute entry offset & scale from AnimationPreset
  const ep = Math.max(0, Math.min(1, entryProgress));
  let entryScale = 1;
  let entryOx = 0;
  let entryOy = 0;
  let entryAlpha = 1;

  if (preset.entryEffect === 'fade') {
    entryAlpha = easeOutCubic(ep);
  } else if (preset.entryEffect === 'zoom') {
    entryScale = 0.65 + 0.35 * easeOutCubic(ep);
    entryAlpha = easeOutCubic(ep);
  } else if (preset.entryEffect === 'pop') {
    entryScale = 0.3 + 0.7 * easeOutBack(ep);
    entryAlpha = Math.min(1, ep * 2);
  } else if (preset.entryEffect === 'slide-up') {
    entryOy = (1 - easeOutCubic(ep)) * size * 0.45;
    entryAlpha = easeOutCubic(ep);
  } else if (preset.entryEffect === 'slide-left') {
    entryOx = -(1 - easeOutCubic(ep)) * size * 0.65;
    entryAlpha = easeOutCubic(ep);
  } else if (preset.entryEffect === 'slide-right') {
    entryOx = (1 - easeOutCubic(ep)) * size * 0.65;
    entryAlpha = easeOutCubic(ep);
  }

  // Idle motion
  let idleOx = 0;
  let idleOy = 0;
  let idleRot = 0;
  let idleScale = 1;

  if (preset.idleMotion === 'float') {
    idleOy = Math.sin(timeSec * 2.1) * (size * 0.032);
  } else if (preset.idleMotion === 'sway') {
    idleOx = Math.sin(timeSec * 1.6) * (size * 0.025);
    idleRot = Math.sin(timeSec * 1.6) * 0.08;
  } else if (preset.idleMotion === 'rotate') {
    idleRot = timeSec * 0.35;
  } else if (preset.idleMotion === 'pulse') {
    idleScale = 1 + 0.055 * Math.sin(timeSec * 3.2);
  } else if (preset.idleMotion === 'orbit') {
    idleOx = Math.cos(timeSec * 1.5) * (size * 0.03);
    idleOy = Math.sin(timeSec * 1.5) * (size * 0.03);
  }

  ctx.save();
  ctx.globalAlpha = entryAlpha;
  ctx.translate(cx + entryOx + idleOx, cy + entryOy + idleOy);
  ctx.rotate(idleRot);
  ctx.scale(
    entryScale * idleScale * preset.scaleBoost,
    entryScale * idleScale * preset.scaleBoost
  );

  // Soft circular halo behind vector/image illustration
  ctx.save();
  ctx.globalAlpha = entryAlpha * 0.16;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.56, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = entryAlpha * 0.35;
  ctx.strokeStyle = accent;
  ctx.lineWidth = Math.max(1.5, size * 0.012);
  ctx.setLineDash([8, 8]);
  ctx.rotate(timeSec * 0.2);
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // If custom uploaded PNG/SVG/JPG exists for this scene, draw it preserving transparency & aspect!
  if (customImageDataUrl) {
    const img = getCachedImage(customImageDataUrl);
    if (img) {
      const ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
      const box = size * 0.92;
      const drawW = ratio >= 1 ? box : box * ratio;
      const drawH = ratio >= 1 ? box / ratio : box;
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
      return;
    }
  }

  const s = size * 0.44;
  ctx.strokeStyle = ink;
  ctx.fillStyle = accent;
  ctx.lineWidth = Math.max(2.5, size * 0.022);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (asset) {
    case 'mosque': {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(-s * 0.78, s * 0.55);
      ctx.lineTo(-s * 0.78, -s * 0.05);
      ctx.lineTo(-s * 0.58, -s * 0.05);
      ctx.lineTo(-s * 0.58, s * 0.55);
      ctx.moveTo(s * 0.58, s * 0.55);
      ctx.lineTo(s * 0.58, -s * 0.05);
      ctx.lineTo(s * 0.78, -s * 0.05);
      ctx.lineTo(s * 0.78, s * 0.55);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, s * 0.05, s * 0.48, Math.PI, 0);
      ctx.lineTo(s * 0.52, s * 0.55);
      ctx.lineTo(-s * 0.52, s * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0B0F17';
      ctx.beginPath();
      ctx.arc(0, s * 0.3, s * 0.16, Math.PI, 0);
      ctx.lineTo(s * 0.16, s * 0.55);
      ctx.lineTo(-s * 0.16, s * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.43);
      ctx.lineTo(0, -s * 0.62);
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(0, -s * 0.72, s * 0.12, 0.4, Math.PI * 1.75);
      ctx.fill();
      break;
    }

    case 'quran': {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.45);
      ctx.quadraticCurveTo(-s * 0.45, s * 0.25, -s * 0.85, s * 0.4);
      ctx.lineTo(-s * 0.85, -s * 0.35);
      ctx.quadraticCurveTo(-s * 0.4, -s * 0.5, 0, -s * 0.28);
      ctx.quadraticCurveTo(s * 0.4, -s * 0.5, s * 0.85, -s * 0.35);
      ctx.lineTo(s * 0.85, s * 0.4);
      ctx.quadraticCurveTo(s * 0.45, s * 0.25, 0, s * 0.45);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.28);
      ctx.lineTo(0, s * 0.45);
      for (let r = -1; r <= 1; r++) {
        ctx.moveTo(-s * 0.65, r * s * 0.14);
        ctx.lineTo(-s * 0.18, r * s * 0.14);
        ctx.moveTo(s * 0.18, r * s * 0.14);
        ctx.lineTo(s * 0.65, r * s * 0.14);
      }
      ctx.stroke();
      ctx.globalAlpha = entryAlpha * (0.4 + 0.3 * Math.sin(timeSec * 3));
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, -s * 0.58, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'lantern': {
      const sway = Math.sin(timeSec * 1.8) * 0.08;
      ctx.rotate(sway);
      ctx.strokeStyle = ink;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.9);
      ctx.lineTo(0, -s * 0.52);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(-s * 0.28, -s * 0.42);
      ctx.lineTo(s * 0.28, -s * 0.42);
      ctx.lineTo(s * 0.38, s * 0.25);
      ctx.lineTo(0, s * 0.52);
      ctx.lineTo(-s * 0.38, s * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFBEB';
      const pulse = 1 + 0.15 * Math.sin(timeSec * 5);
      ctx.beginPath();
      ctx.ellipse(
        0,
        -s * 0.04,
        s * 0.11 * pulse,
        s * 0.2 * pulse,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      break;
    }

    case 'atom': {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ink;
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3 + timeSec * 0.35);
        ctx.beginPath();
        ctx.ellipse(0, 0, s * 0.85, s * 0.3, 0, 0, Math.PI * 2);
        ctx.stroke();
        const angle = timeSec * (2.2 + i * 0.4);
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(
          Math.cos(angle) * s * 0.85,
          Math.sin(angle) * s * 0.3,
          s * 0.075,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'planet': {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.44, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(3, size * 0.028);
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.9, s * 0.24, -0.32, 0, Math.PI * 2);
      ctx.stroke();
      const moonA = timeSec * 1.4;
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(
        Math.cos(moonA) * s * 0.85,
        Math.sin(moonA) * s * 0.55,
        s * 0.09,
        0,
        Math.PI * 2
      );
      ctx.fill();
      break;
    }

    case 'rocket': {
      ctx.rotate(-Math.PI / 8);
      const flameLen = s * (0.35 + 0.14 * Math.sin(timeSec * 14));
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(-s * 0.14, s * 0.45);
      ctx.lineTo(0, s * 0.45 + flameLen);
      ctx.lineTo(s * 0.14, s * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.85);
      ctx.quadraticCurveTo(s * 0.35, -s * 0.25, s * 0.24, s * 0.45);
      ctx.lineTo(-s * 0.24, s * 0.45);
      ctx.quadraticCurveTo(-s * 0.35, -s * 0.25, 0, -s * 0.85);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(-s * 0.24, s * 0.15);
      ctx.lineTo(-s * 0.48, s * 0.55);
      ctx.lineTo(-s * 0.2, s * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(s * 0.24, s * 0.15);
      ctx.lineTo(s * 0.48, s * 0.55);
      ctx.lineTo(s * 0.2, s * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -s * 0.12, s * 0.13, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'dna': {
      const steps = 8;
      for (let i = 0; i < steps; i++) {
        const y = -s * 0.72 + (i / (steps - 1)) * s * 1.44;
        const phase = timeSec * 2.5 + i * 0.75;
        const x1 = Math.sin(phase) * s * 0.42;
        const x2 = -x1;
        ctx.strokeStyle = ink;
        ctx.beginPath();
        ctx.moveTo(x1, y);
        ctx.lineTo(x2, y);
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(x1, y, s * 0.08, 0, Math.PI * 2);
        ctx.arc(x2, y, s * 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'microscope': {
      ctx.strokeStyle = ink;
      ctx.beginPath();
      ctx.moveTo(-s * 0.55, s * 0.65);
      ctx.lineTo(s * 0.55, s * 0.65);
      ctx.moveTo(0, s * 0.65);
      ctx.lineTo(0, s * 0.35);
      ctx.arc(0, 0, s * 0.45, Math.PI * 0.5, -Math.PI * 0.35, true);
      ctx.stroke();
      ctx.save();
      ctx.rotate(-0.45);
      ctx.fillStyle = accent;
      ctx.fillRect(-s * 0.12, -s * 0.65, s * 0.24, s * 0.72);
      ctx.restore();
      break;
    }

    case 'clock': {
      ctx.strokeStyle = ink;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(
        Math.cos(timeSec * 0.5 - 1.5) * s * 0.35,
        Math.sin(timeSec * 0.5 - 1.5) * s * 0.35
      );
      ctx.moveTo(0, 0);
      ctx.lineTo(
        Math.cos(timeSec * 2.2 - 1.5) * s * 0.52,
        Math.sin(timeSec * 2.2 - 1.5) * s * 0.52
      );
      ctx.stroke();
      break;
    }

    case 'sunrise': {
      const sunY = -s * 0.1 + Math.sin(timeSec * 1.2) * s * 0.08;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, sunY, s * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.moveTo(-s * 0.85, s * 0.58);
      ctx.lineTo(-s * 0.22, -s * 0.15);
      ctx.lineTo(s * 0.18, s * 0.3);
      ctx.lineTo(s * 0.48, -s * 0.05);
      ctx.lineTo(s * 0.88, s * 0.58);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'trophy': {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(-s * 0.45, -s * 0.55);
      ctx.lineTo(s * 0.45, -s * 0.55);
      ctx.quadraticCurveTo(s * 0.42, s * 0.15, 0, s * 0.25);
      ctx.quadraticCurveTo(-s * 0.42, s * 0.15, -s * 0.45, -s * 0.55);
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.beginPath();
      ctx.arc(-s * 0.45, -s * 0.28, s * 0.18, Math.PI * 0.5, Math.PI * 1.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(s * 0.45, -s * 0.28, s * 0.18, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.fillRect(-s * 0.1, s * 0.25, s * 0.2, s * 0.28);
      ctx.fillRect(-s * 0.35, s * 0.53, s * 0.7, s * 0.14);
      break;
    }

    case 'lightbulb': {
      const glow = 0.6 + 0.4 * Math.sin(timeSec * 3.5);
      ctx.fillStyle = accent;
      ctx.globalAlpha = entryAlpha * 0.25 * glow;
      ctx.beginPath();
      ctx.arc(0, -s * 0.15, s * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = entryAlpha;
      ctx.beginPath();
      ctx.arc(0, -s * 0.18, s * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ink;
      ctx.fillRect(-s * 0.18, s * 0.25, s * 0.36, s * 0.26);
      ctx.strokeStyle = accent;
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI + (i / 5) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(
          Math.cos(a) * s * 0.55,
          -s * 0.18 + Math.sin(a) * s * 0.55
        );
        ctx.lineTo(
          Math.cos(a) * s * 0.72,
          -s * 0.18 + Math.sin(a) * s * 0.72
        );
        ctx.stroke();
      }
      break;
    }

    case 'chart': {
      const heights = [0.35, 0.58, 0.48, 0.85];
      for (let i = 0; i < 4; i++) {
        const animH = heights[i] * (0.75 + 0.25 * Math.sin(timeSec * 2 + i));
        const bx = -s * 0.62 + i * s * 0.36;
        const bh = s * animH;
        ctx.fillStyle = i === 3 ? accent : ink;
        drawRoundedRect(ctx, bx, s * 0.52 - bh, s * 0.24, bh, 6);
        ctx.fill();
      }
      ctx.strokeStyle = ink;
      ctx.beginPath();
      ctx.moveTo(-s * 0.78, s * 0.55);
      ctx.lineTo(s * 0.78, s * 0.55);
      ctx.stroke();
      break;
    }

    case 'graduation': {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.52);
      ctx.lineTo(s * 0.85, -s * 0.15);
      ctx.lineTo(0, s * 0.22);
      ctx.lineTo(-s * 0.85, -s * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.moveTo(-s * 0.45, s * 0.05);
      ctx.lineTo(-s * 0.45, s * 0.42);
      ctx.quadraticCurveTo(0, s * 0.62, s * 0.45, s * 0.42);
      ctx.lineTo(s * 0.45, s * 0.05);
      ctx.fill();
      break;
    }

    case 'globe': {
      ctx.strokeStyle = ink;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.65, 0, Math.PI * 2);
      ctx.stroke();
      const tilt = Math.sin(timeSec * 0.9) * 0.25;
      ctx.strokeStyle = accent;
      ctx.beginPath();
      ctx.ellipse(
        0,
        0,
        Math.abs(Math.cos(timeSec * 0.8)) * s * 0.65 + s * 0.1,
        s * 0.65,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.65, s * (0.22 + tilt * 0.1), 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'scroll': {
      ctx.fillStyle = ink;
      drawRoundedRect(ctx, -s * 0.52, -s * 0.62, s * 1.04, s * 1.24, 10);
      ctx.fill();
      ctx.fillStyle = accent;
      drawRoundedRect(ctx, -s * 0.64, -s * 0.68, s * 1.28, s * 0.2, 8);
      ctx.fill();
      drawRoundedRect(ctx, -s * 0.64, s * 0.48, s * 1.28, s * 0.2, 8);
      ctx.fill();
      ctx.strokeStyle = '#0B0F17';
      for (let r = -1; r <= 1; r++) {
        ctx.beginPath();
        ctx.moveTo(-s * 0.34, r * s * 0.2);
        ctx.lineTo(s * 0.34, r * s * 0.2);
        ctx.stroke();
      }
      break;
    }

    case 'pillar': {
      ctx.fillStyle = ink;
      ctx.fillRect(-s * 0.68, -s * 0.65, s * 1.36, s * 0.18);
      ctx.fillRect(-s * 0.72, s * 0.48, s * 1.44, s * 0.18);
      ctx.fillStyle = accent;
      for (let i = -1; i <= 1; i++) {
        ctx.fillRect(i * s * 0.42 - s * 0.1, -s * 0.45, s * 0.2, s * 0.92);
      }
      break;
    }

    case 'circuit': {
      ctx.strokeStyle = accent;
      ctx.strokeRect(-s * 0.36, -s * 0.36, s * 0.72, s * 0.72);
      ctx.fillStyle = accent;
      ctx.fillRect(-s * 0.16, -s * 0.16, s * 0.32, s * 0.32);
      ctx.strokeStyle = ink;
      for (let i = -1; i <= 1; i++) {
        const offset = i * s * 0.22;
        ctx.beginPath();
        ctx.moveTo(-s * 0.36, offset);
        ctx.lineTo(-s * 0.72, offset);
        ctx.moveTo(s * 0.36, offset);
        ctx.lineTo(s * 0.72, offset);
        ctx.moveTo(offset, -s * 0.36);
        ctx.lineTo(offset, -s * 0.72);
        ctx.moveTo(offset, s * 0.36);
        ctx.lineTo(offset, s * 0.72);
        ctx.stroke();
      }
      break;
    }

    case 'compass': {
      ctx.strokeStyle = ink;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.66, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(Math.sin(timeSec * 1.4) * 0.35 + 0.4);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.5);
      ctx.lineTo(s * 0.14, 0);
      ctx.lineTo(-s * 0.14, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.5);
      ctx.lineTo(s * 0.14, 0);
      ctx.lineTo(-s * 0.14, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'narrator': {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, -s * 0.32, s * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(0, s * 0.55, s * 0.55, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = accent;
      for (let i = 1; i <= 2; i++) {
        ctx.globalAlpha = entryAlpha * (0.4 + 0.4 * Math.sin(timeSec * 4 - i));
        ctx.beginPath();
        ctx.arc(s * 0.42, -s * 0.32, s * 0.16 * i, -0.7, 0.7);
        ctx.stroke();
      }
      break;
    }

    case 'megaphone': {
      ctx.rotate(-0.15 + Math.sin(timeSec * 4) * 0.05);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(-s * 0.45, -s * 0.14);
      ctx.lineTo(s * 0.45, -s * 0.48);
      ctx.lineTo(s * 0.45, s * 0.48);
      ctx.lineTo(-s * 0.45, s * 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = ink;
      ctx.fillRect(-s * 0.35, s * 0.12, s * 0.16, s * 0.38);
      break;
    }

    case 'heart': {
      const beat = 1 + 0.08 * Math.sin(timeSec * 4.5);
      ctx.scale(beat, beat);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.52);
      ctx.bezierCurveTo(-s * 0.85, s * 0.05, -s * 0.72, -s * 0.68, 0, -s * 0.22);
      ctx.bezierCurveTo(s * 0.72, -s * 0.68, s * 0.85, s * 0.05, 0, s * 0.52);
      ctx.fill();
      break;
    }

    case 'tree': {
      ctx.fillStyle = '#B45309';
      ctx.fillRect(-s * 0.11, s * 0.05, s * 0.22, s * 0.58);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, -s * 0.22, s * 0.42, 0, Math.PI * 2);
      ctx.arc(-s * 0.32, -s * 0.02, s * 0.28, 0, Math.PI * 2);
      ctx.arc(s * 0.32, -s * 0.02, s * 0.28, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'stars':
    default: {
      const drawStar = (ox: number, oy: number, r: number, rot: number) => {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(rot);
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const rad = i % 2 === 0 ? r : r * 0.38;
          const a = (i * Math.PI) / 4;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };
      ctx.fillStyle = accent;
      drawStar(0, 0, s * 0.52, timeSec * 0.4);
      ctx.fillStyle = ink;
      drawStar(-s * 0.55, -s * 0.45, s * 0.2, -timeSec * 0.6);
      drawStar(s * 0.58, s * 0.38, s * 0.24, timeSec * 0.5);
      break;
    }
  }

  ctx.restore();
}

function applyCameraTransform(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  motion: CameraMotion,
  progress: number,
  parallaxDepth = 0.3
): void {
  const p = easeInOutQuad(progress);
  const mult = 0.7 + parallaxDepth * 0.6;
  let scale = 1;
  let tx = 0;
  let ty = 0;

  if (motion === 'zoom-in') {
    scale = 1 + 0.08 * mult * p;
  } else if (motion === 'zoom-out') {
    scale = 1 + 0.08 * mult * (1 - p);
  } else if (motion === 'pan-left') {
    scale = 1.06;
    tx = (0.5 - p) * w * 0.035 * mult;
  } else if (motion === 'pan-right') {
    scale = 1.06;
    tx = (p - 0.5) * w * 0.035 * mult;
  } else if (motion === 'ken-burns') {
    scale = 1.02 + 0.07 * mult * p;
    tx = (p - 0.5) * w * 0.025 * mult;
    ty = (0.5 - p) * h * 0.02 * mult;
  }

  ctx.translate(w / 2 + tx, h / 2 + ty);
  ctx.scale(scale, scale);
  ctx.translate(-w / 2, -h / 2);
}

function drawHighlightedSubtitleLine(
  ctx: CanvasRenderingContext2D,
  line: string,
  centerX: number,
  y: number,
  textColor: string,
  highlightColor: string,
  highlightWords: string[]
): void {
  if (highlightWords.length === 0) {
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.fillText(line, centerX, y);
    return;
  }

  const normalizedSet = new Set(
    highlightWords.map((w) => w.trim().toLowerCase()).filter(Boolean)
  );
  const tokens = line.split(/(\s+)/);
  const totalWidth = ctx.measureText(line).width;
  let cursorX = centerX - totalWidth / 2;

  ctx.textAlign = 'left';
  for (const tok of tokens) {
    const cleanTok = tok.replace(/[।.,!?'"‘’“”]/g, '').toLowerCase();
    const isHighlighted = cleanTok.length > 0 && normalizedSet.has(cleanTok);
    ctx.fillStyle = isHighlighted ? highlightColor : textColor;
    ctx.fillText(tok, cursorX, y);
    cursorX += ctx.measureText(tok).width;
  }
}

function drawCharacterIllustration(
  ctx: CanvasRenderingContext2D,
  characterId: CharacterId,
  cx: number,
  cy: number,
  size: number,
  timeSec: number,
  accent: string,
  ink: string
): void {
  if (!characterId || characterId === 'none') return;
  const charMeta = CHARACTER_LIBRARY.find((c) => c.id === characterId);
  const outfit = charMeta?.primaryColor || accent;
  const trim = charMeta?.secondaryColor || '#1E293B';
  const s = size * 0.42;
  const bob = Math.sin(timeSec * 2.8) * (s * 0.04);
  const talkOpen = Math.abs(Math.sin(timeSec * 8.5)) * (s * 0.055);

  ctx.save();
  ctx.translate(cx, cy + bob);

  // Soft stage glow behind character
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = outfit;
  ctx.beginPath();
  ctx.arc(0, s * 0.05, s * 0.92, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Shoulders / torso
  ctx.fillStyle = outfit;
  ctx.beginPath();
  ctx.moveTo(-s * 0.56, s * 0.85);
  ctx.quadraticCurveTo(-s * 0.54, s * 0.16, 0, s * 0.16);
  ctx.quadraticCurveTo(s * 0.54, s * 0.16, s * 0.56, s * 0.85);
  ctx.closePath();
  ctx.fill();

  // Outfit collar / coat detail
  ctx.fillStyle = trim;
  if (characterId === 'scientist') {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-s * 0.34, s * 0.24, s * 0.68, s * 0.6);
    ctx.fillStyle = outfit;
    ctx.beginPath();
    ctx.moveTo(-s * 0.1, s * 0.22);
    ctx.lineTo(s * 0.1, s * 0.22);
    ctx.lineTo(0, s * 0.55);
    ctx.closePath();
    ctx.fill();
  } else if (characterId === 'storyteller') {
    // Shawl drape
    ctx.fillStyle = '#D97706';
    ctx.fillRect(-s * 0.52, s * 0.22, s * 0.22, s * 0.63);
  } else if (characterId === 'teacher' || characterId === 'presenter') {
    // Tie / collar
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(-s * 0.15, s * 0.18);
    ctx.lineTo(s * 0.15, s * 0.18);
    ctx.lineTo(0, s * 0.36);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = ink;
    ctx.fillRect(-s * 0.045, s * 0.32, s * 0.09, s * 0.42);
  }

  // Head
  ctx.fillStyle = '#F3C9A8';
  ctx.beginPath();
  ctx.arc(0, -s * 0.24, s * 0.34, 0, Math.PI * 2);
  ctx.fill();

  // Headwear / hair by character
  if (characterId === 'scholar') {
    ctx.fillStyle = '#F8FAFC';
    drawRoundedRect(ctx, -s * 0.29, -s * 0.62, s * 0.58, s * 0.2, 8);
    ctx.fill();
    // Beard
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(0, -s * 0.16, s * 0.29, 0.2, Math.PI - 0.2);
    ctx.fill();
  } else if (characterId === 'explorer') {
    ctx.fillStyle = '#B45309';
    ctx.fillRect(-s * 0.44, -s * 0.46, s * 0.88, s * 0.08);
    drawRoundedRect(ctx, -s * 0.28, -s * 0.66, s * 0.56, s * 0.22, 8);
    ctx.fill();
  } else if (characterId === 'cartoon-kid') {
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(0, -s * 0.34, s * 0.35, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(-s * 0.32, -s * 0.46, s * 0.64, s * 0.09);
  } else {
    ctx.fillStyle = characterId === 'storyteller' ? '#94A3B8' : '#1E293B';
    ctx.beginPath();
    ctx.arc(0, -s * 0.34, s * 0.34, Math.PI * 0.95, Math.PI * 0.05);
    ctx.fill();
  }

  // Eyes
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(-s * 0.11, -s * 0.26, s * 0.04, 0, Math.PI * 2);
  ctx.arc(s * 0.11, -s * 0.26, s * 0.04, 0, Math.PI * 2);
  ctx.fill();

  // Glasses for teacher / scientist / storyteller
  if (
    characterId === 'teacher' ||
    characterId === 'scientist' ||
    characterId === 'storyteller'
  ) {
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = Math.max(1.5, size * 0.014);
    ctx.strokeRect(-s * 0.21, -s * 0.33, s * 0.18, s * 0.13);
    ctx.strokeRect(s * 0.03, -s * 0.33, s * 0.18, s * 0.13);
    ctx.beginPath();
    ctx.moveTo(-s * 0.03, -s * 0.27);
    ctx.lineTo(s * 0.03, -s * 0.27);
    ctx.stroke();
  }

  // Animated speaking mouth
  ctx.fillStyle = '#9F1239';
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.09, s * 0.09, Math.max(2, talkOpen), 0, 0, Math.PI * 2);
  ctx.fill();

  // Animated waving / gesturing hand
  const waveAngle = Math.sin(timeSec * 3.4) * 0.22;
  ctx.save();
  ctx.translate(s * 0.48, s * 0.44);
  ctx.rotate(waveAngle);
  ctx.fillStyle = '#F3C9A8';
  ctx.beginPath();
  ctx.arc(0, -s * 0.14, s * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function renderSingleScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scene: SceneItem,
  theme: ResolvedVisualTheme,
  aspectRatio: AspectRatio,
  localTimeSec: number,
  totalTimeSec: number,
  subtitleConfig: SubtitleSettings,
  project?: StudioProject,
  customTemplates: VisualTemplate[] = []
): void {
  const progress = Math.max(
    0,
    Math.min(1, localTimeSec / Math.max(0.1, scene.durationSec))
  );
  const preset = getAnimationPresetById(scene.animationPresetId);
  const entry = Math.min(1, localTimeSec / 0.85);
  const textFade = easeOutCubic(Math.min(1, localTimeSec / 0.7));
  const accent = scene.accentColor || theme.accentColor;

  // Resolve active character for this scene/episode/template
  const ep = scene.episodeId
    ? project?.episodes?.find((e) => e.id === scene.episodeId)
    : undefined;
  const tpl = getTemplateById(
    scene.templateId || ep?.templateId || project?.templateId,
    customTemplates
  );
  const characterId: CharacterId =
    scene.characterId && scene.characterId !== 'none'
      ? scene.characterId
      : ep?.characterId && ep.characterId !== 'none'
        ? ep.characterId
        : tpl?.defaultCharacterId || 'none';

  ctx.save();
  drawBackgroundPattern(ctx, w, h, theme, totalTimeSec, preset.bgSpeed);
  applyCameraTransform(
    ctx,
    w,
    h,
    scene.cameraMotion,
    progress,
    preset.parallaxDepth
  );

  const isPortrait = aspectRatio === '9:16';
  const minDim = Math.min(w, h);

  let iconX = w * 0.5;
  let iconY = isPortrait ? h * 0.34 : h * 0.4;
  let iconSize = isPortrait ? minDim * 0.42 : minDim * 0.36;

  let textX = w * 0.5;
  let textY = isPortrait ? h * 0.58 : h * 0.69;
  let textMaxW = w * 0.78;
  let textAlign: CanvasTextAlign = 'center';

  if (!isPortrait && (scene.layout === 'split-left' || scene.layout === 'infographic-split')) {
    iconX = w * 0.27;
    iconY = h * 0.46;
    iconSize = minDim * 0.42;
    textX = w * 0.48;
    textY = h * 0.32;
    textMaxW = w * 0.44;
    textAlign = 'left';
  } else if (!isPortrait && scene.layout === 'split-right') {
    iconX = w * 0.73;
    iconY = h * 0.46;
    iconSize = minDim * 0.42;
    textX = w * 0.08;
    textY = h * 0.32;
    textMaxW = w * 0.44;
    textAlign = 'left';
  } else if (scene.layout === 'kinetic-quote' || scene.layout === 'quote-frame') {
    iconX = w * 0.5;
    iconY = isPortrait ? h * 0.23 : h * 0.24;
    iconSize = minDim * 0.22;
    textX = w * 0.5;
    textY = isPortrait ? h * 0.44 : h * 0.45;
    textMaxW = w * 0.74;
    textAlign = 'center';
  } else if (scene.layout === 'timeline-card' || scene.layout === 'step-list') {
    iconX = isPortrait ? w * 0.5 : w * 0.24;
    iconY = isPortrait ? h * 0.28 : h * 0.45;
    iconSize = minDim * 0.34;
    textX = isPortrait ? w * 0.5 : w * 0.43;
    textY = isPortrait ? h * 0.5 : h * 0.28;
    textMaxW = isPortrait ? w * 0.8 : w * 0.48;
    textAlign = isPortrait ? 'center' : 'left';
  } else if (scene.layout === 'comparison-cards') {
    iconX = w * 0.5;
    iconY = isPortrait ? h * 0.24 : h * 0.24;
    iconSize = minDim * 0.22;
    textX = w * 0.5;
    textY = isPortrait ? h * 0.42 : h * 0.44;
    textMaxW = w * 0.82;
    textAlign = 'center';
  } else if (scene.layout === 'character-dialogue') {
    iconX = isPortrait ? w * 0.5 : w * 0.24;
    iconY = isPortrait ? h * 0.3 : h * 0.48;
    iconSize = minDim * 0.42;
    textX = isPortrait ? w * 0.5 : w * 0.44;
    textY = isPortrait ? h * 0.52 : h * 0.34;
    textMaxW = isPortrait ? w * 0.78 : w * 0.46;
    textAlign = isPortrait ? 'center' : 'left';
  }

  // Layout structural frames
  if (
    scene.layout === 'timeline-card' ||
    scene.layout === 'stat-spotlight' ||
    scene.layout === 'infographic-split'
  ) {
    ctx.save();
    ctx.globalAlpha = 0.26 * textFade;
    ctx.fillStyle = '#000000';
    drawRoundedRect(ctx, w * 0.06, h * 0.14, w * 0.88, h * 0.65, 24);
    ctx.fill();
    ctx.globalAlpha = 0.42 * textFade;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, w * 0.06, h * 0.14, w * 0.88, h * 0.65, 24);
    ctx.stroke();

    if (scene.layout === 'infographic-split') {
      // Animated mini infographic meter bars on right panel
      const barBaseX = isPortrait ? w * 0.14 : w * 0.48;
      const barBaseY = isPortrait ? h * 0.7 : h * 0.66;
      const barMaxW = isPortrait ? w * 0.72 : w * 0.38;
      const ratios = [0.82, 0.64, 0.94];
      ratios.forEach((r, idx) => {
        const y = barBaseY + idx * 14;
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        drawRoundedRect(ctx, barBaseX, y, barMaxW, 7, 4);
        ctx.fill();
        ctx.fillStyle = accent;
        drawRoundedRect(
          ctx,
          barBaseX,
          y,
          barMaxW * r * Math.min(1, localTimeSec / 0.9),
          7,
          4
        );
        ctx.fill();
      });
    }
    ctx.restore();
  } else if (scene.layout === 'quote-frame') {
    ctx.save();
    ctx.globalAlpha = 0.5 * textFade;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    const m = w * 0.09;
    const arm = 32;
    // Top-left & bottom-right editorial corner brackets
    ctx.beginPath();
    ctx.moveTo(m, h * 0.38 + arm);
    ctx.lineTo(m, h * 0.38);
    ctx.lineTo(m + arm, h * 0.38);
    ctx.moveTo(w - m - arm, h * 0.76);
    ctx.lineTo(w - m, h * 0.76);
    ctx.lineTo(w - m, h * 0.76 - arm);
    ctx.stroke();
    ctx.restore();
  } else if (scene.layout === 'comparison-cards') {
    ctx.save();
    const cardW = isPortrait ? w * 0.41 : w * 0.38;
    const cardH = isPortrait ? h * 0.25 : h * 0.32;
    const cardY = isPortrait ? h * 0.56 : h * 0.52;
    [w * 0.08, w - w * 0.08 - cardW].forEach((cxCard, idx) => {
      ctx.globalAlpha = 0.32 * textFade;
      ctx.fillStyle = idx === 0 ? '#000000' : accent;
      drawRoundedRect(ctx, cxCard, cardY, cardW, cardH, 16);
      ctx.fill();
      ctx.globalAlpha = 0.5 * textFade;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, cxCard, cardY, cardW, cardH, 16);
      ctx.stroke();
    });
    ctx.restore();
  } else if (scene.layout === 'character-dialogue') {
    ctx.save();
    ctx.globalAlpha = 0.28 * textFade;
    ctx.fillStyle = '#000000';
    const bx = isPortrait ? w * 0.08 : w * 0.41;
    const by = isPortrait ? h * 0.48 : h * 0.26;
    const bw = isPortrait ? w * 0.84 : w * 0.52;
    const bh = isPortrait ? h * 0.3 : h * 0.44;
    drawRoundedRect(ctx, bx, by, bw, bh, 20);
    ctx.fill();
    ctx.globalAlpha = 0.48 * textFade;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, bx, by, bw, bh, 20);
    ctx.stroke();
    ctx.restore();
  }

  // Render Character (if chosen & no custom PNG override) OR VisualAsset / Custom PNG
  if (scene.customImageDataUrl) {
    drawVisualAsset(
      ctx,
      scene.visualAsset,
      iconX,
      iconY,
      iconSize,
      totalTimeSec,
      accent,
      theme.textColor,
      entry,
      preset,
      scene.customImageDataUrl
    );
  } else if (characterId && characterId !== 'none') {
    if (scene.layout === 'character-dialogue') {
      drawCharacterIllustration(
        ctx,
        characterId,
        iconX,
        iconY,
        iconSize,
        totalTimeSec,
        accent,
        theme.textColor
      );
    } else {
      drawVisualAsset(
        ctx,
        scene.visualAsset,
        iconX,
        iconY,
        iconSize * 0.85,
        totalTimeSec,
        accent,
        theme.textColor,
        entry,
        preset
      );
      drawCharacterIllustration(
        ctx,
        characterId,
        isPortrait ? w * 0.82 : w * 0.14,
        isPortrait ? h * 0.28 : h * 0.66,
        minDim * 0.22,
        totalTimeSec,
        accent,
        theme.textColor
      );
    }
  } else {
    drawVisualAsset(
      ctx,
      scene.visualAsset,
      iconX,
      iconY,
      iconSize,
      totalTimeSec,
      accent,
      theme.textColor,
      entry,
      preset
    );
  }

  // Kinetic Title & Body Copy with preset textReveal
  ctx.save();
  ctx.globalAlpha = textFade;
  const slideOffset =
    preset.textReveal === 'fade-slide' ? (1 - textFade) * 26 : 0;
  ctx.textAlign = textAlign;
  ctx.textBaseline = 'top';

  const titleFontSize = Math.round(minDim * (isPortrait ? 0.05 : 0.046));
  ctx.font = `700 ${titleFontSize}px "${theme.fontFamily}", "Hind Siliguri", "Noto Sans Bengali", sans-serif`;
  ctx.fillStyle = accent;

  let displayTitle = scene.title;
  if (preset.textReveal === 'typewriter') {
    const chars = Math.max(
      1,
      Math.floor(scene.title.length * Math.min(1, localTimeSec / 1.1))
    );
    displayTitle = scene.title.slice(0, chars);
  }

  const titleLines = wrapTextLines(ctx, displayTitle, textMaxW).slice(0, 2);
  let cursorY = textY + slideOffset;
  for (const line of titleLines) {
    ctx.fillText(line, textX, cursorY);
    if (preset.textReveal === 'highlight-sweep') {
      const tw = ctx.measureText(line).width;
      const ux = textAlign === 'center' ? textX - tw / 2 : textX;
      ctx.fillRect(
        ux,
        cursorY + titleFontSize * 1.12,
        tw * Math.min(1, localTimeSec / 0.9),
        3
      );
    }
    cursorY += titleFontSize * 1.25;
  }

  if (
    scene.layout === 'split-left' ||
    scene.layout === 'split-right' ||
    scene.layout === 'kinetic-quote' ||
    scene.layout === 'timeline-card' ||
    scene.layout === 'infographic-split' ||
    scene.layout === 'step-list' ||
    scene.layout === 'quote-frame' ||
    scene.layout === 'character-dialogue' ||
    !subtitleConfig.enabled
  ) {
    const bodyFontSize = Math.round(minDim * (isPortrait ? 0.036 : 0.03));
    ctx.font = `500 ${bodyFontSize}px "${theme.fontFamily}", "Noto Sans Bengali", sans-serif`;
    ctx.fillStyle = theme.textColor;
    cursorY += 8;
    let bodyText = scene.narration;
    if (preset.textReveal === 'typewriter') {
      const charCount = Math.max(
        1,
        Math.floor(
          scene.narration.length *
            Math.min(1, Math.max(0, localTimeSec - 0.3) / 1.8)
        )
      );
      bodyText = scene.narration.slice(0, charCount);
    } else if (preset.textReveal === 'word-pop') {
      const words = scene.narration.split(/\s+/);
      const visibleWords = Math.max(
        1,
        Math.ceil(words.length * Math.min(1, localTimeSec / 1.4))
      );
      bodyText = words.slice(0, visibleWords).join(' ');
    }

    const bodyLines = wrapTextLines(ctx, bodyText, textMaxW).slice(0, 4);
    bodyLines.forEach((line, li) => {
      if (scene.layout === 'step-list') {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(
          (textAlign === 'center' ? textX - textMaxW * 0.42 : textX) + 10,
          cursorY + bodyFontSize * 0.55,
          10,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.fillStyle = '#0B0F17';
        ctx.font = `700 ${Math.round(bodyFontSize * 0.65)}px "${theme.fontFamily}", sans-serif`;
        ctx.fillText(
          String(li + 1),
          (textAlign === 'center' ? textX - textMaxW * 0.42 : textX) + 6,
          cursorY + bodyFontSize * 0.22
        );
        ctx.font = `500 ${bodyFontSize}px "${theme.fontFamily}", "Noto Sans Bengali", sans-serif`;
        ctx.fillStyle = theme.textColor;
        ctx.fillText(
          line,
          (textAlign === 'center' ? textX : textX + 28),
          cursorY
        );
      } else {
        ctx.fillText(line, textX, cursorY);
      }
      cursorY += bodyFontSize * 1.4;
    });
  }
  ctx.restore();

  ctx.restore();

  // Top progress indicator bar
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(w * 0.06, h * 0.05, w * 0.88, 3);
  ctx.fillStyle = accent;
  ctx.fillRect(w * 0.06, h * 0.05, w * 0.88 * progress, 3);
  ctx.restore();

  // Synchronized Subtitle Studio Overlay
  const subStart = scene.subtitleStartOffsetSec ?? 0;
  const subEnd = scene.subtitleEndOffsetSec ?? scene.durationSec;
  const withinSubtitleWindow =
    localTimeSec >= subStart && localTimeSec <= subEnd;

  if (
    subtitleConfig.enabled &&
    withinSubtitleWindow &&
    scene.subtitle.trim()
  ) {
    ctx.save();
    const sizeScale =
      subtitleConfig.fontSize === 'small'
        ? 0.84
        : subtitleConfig.fontSize === 'large'
          ? 1.18
          : 1.0;
    const subFontSize = Math.round(
      minDim * (isPortrait ? 0.036 : 0.031) * sizeScale
    );
    ctx.font = `600 ${subFontSize}px "${subtitleConfig.fontFamily}", "Noto Sans Bengali", sans-serif`;

    const subLines = wrapTextLines(ctx, scene.subtitle, w * 0.8).slice(0, 2);
    const lineHeight = subFontSize * 1.42;
    const boxH = subLines.length * lineHeight + 22;

    let boxY = h - boxH - h * 0.055;
    if (subtitleConfig.position === 'top') {
      boxY = h * 0.08;
    } else if (subtitleConfig.position === 'center') {
      boxY = h * 0.5 - boxH / 2;
    }

    const subLocalElapsed = Math.max(0, localTimeSec - subStart);
    ctx.globalAlpha = Math.min(1, subLocalElapsed / 0.25);

    if (subtitleConfig.bgOpacity > 0.02) {
      ctx.fillStyle = `rgba(7, 10, 16, ${subtitleConfig.bgOpacity})`;
      drawRoundedRect(ctx, w * 0.08, boxY, w * 0.84, boxH, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    if (subtitleConfig.shadowEnabled) {
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 2;
    }

    ctx.textBaseline = 'middle';
    const hlWords = scene.highlightWords || [];
    subLines.forEach((line, i) => {
      const ly = boxY + 11 + (i + 0.5) * lineHeight;
      drawHighlightedSubtitleLine(
        ctx,
        line,
        w * 0.5,
        ly,
        subtitleConfig.textColor,
        subtitleConfig.highlightColor,
        hlWords
      );
    });
    ctx.restore();
  }
}

export function getTotalDuration(scenes: SceneItem[]): number {
  return scenes.reduce((acc, s) => acc + Math.max(1, s.durationSec), 0);
}

export function renderProjectFrameAtTime(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  project: StudioProject,
  timeSec: number,
  customTemplates: VisualTemplate[] = []
): { activeSceneIndex: number } {
  const scenes = project.scenes;
  const fallbackTheme = resolveProjectTheme(project, customTemplates);
  const subtitleConfig: SubtitleSettings = {
    ...DEFAULT_SUBTITLE_SETTINGS,
    ...(project.subtitleSettings || {}),
    enabled: project.subtitlesEnabled,
  };

  if (scenes.length === 0) {
    drawBackgroundPattern(ctx, w, h, fallbackTheme, timeSec, 1);
    ctx.fillStyle = fallbackTheme.textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${Math.round(Math.min(w, h) * 0.04)}px "${fallbackTheme.fontFamily}", sans-serif`;
    ctx.fillText('দৃশ্য তৈরি করতে স্ক্রিপ্ট লিখুন', w / 2, h / 2);
    return { activeSceneIndex: -1 };
  }

  let acc = 0;
  let activeIdx = scenes.length - 1;
  let localTime = 0;

  for (let i = 0; i < scenes.length; i++) {
    const dur = Math.max(1, scenes[i].durationSec);
    if (timeSec < acc + dur || i === scenes.length - 1) {
      activeIdx = i;
      localTime = Math.max(0, timeSec - acc);
      break;
    }
    acc += dur;
  }

  const currentScene = scenes[activeIdx];
  const currentTheme = resolveSceneTheme(project, currentScene, customTemplates);
  const transitionWindow = 0.55;

  if (activeIdx > 0 && localTime < transitionWindow) {
    const prevScene = scenes[activeIdx - 1];
    const prevTheme = resolveSceneTheme(project, prevScene, customTemplates);
    const tNorm = easeInOutQuad(localTime / transitionWindow);
    const transType: TransitionType = currentScene.transition;

    ctx.save();
    if (transType === 'slide-left') {
      ctx.translate(-w * tNorm, 0);
    } else if (transType === 'slide-right') {
      ctx.translate(w * tNorm, 0);
    } else if (transType === 'dissolve') {
      ctx.globalAlpha = 1 - tNorm * 0.85;
    }
    renderSingleScene(
      ctx,
      w,
      h,
      prevScene,
      prevTheme,
      project.aspectRatio,
      prevScene.durationSec - (transitionWindow - localTime),
      timeSec,
      subtitleConfig,
      project,
      customTemplates
    );
    ctx.restore();

    ctx.save();
    if (transType === 'slide-left') {
      ctx.translate(w * (1 - tNorm), 0);
    } else if (transType === 'slide-right') {
      ctx.translate(-w * (1 - tNorm), 0);
    } else if (transType === 'zoom-cross' || transType === 'scale-pop') {
      ctx.globalAlpha = tNorm;
      const sc =
        transType === 'scale-pop'
          ? 0.72 + 0.28 * easeOutBack(tNorm)
          : 0.92 + 0.08 * tNorm;
      ctx.translate(w / 2, h / 2);
      ctx.scale(sc, sc);
      ctx.translate(-w / 2, -h / 2);
    } else if (transType === 'wipe') {
      ctx.beginPath();
      ctx.rect(0, 0, w * tNorm, h);
      ctx.clip();
    } else {
      ctx.globalAlpha = tNorm;
    }
    renderSingleScene(
      ctx,
      w,
      h,
      currentScene,
      currentTheme,
      project.aspectRatio,
      localTime,
      timeSec,
      subtitleConfig,
      project,
      customTemplates
    );
    ctx.restore();
  } else {
    renderSingleScene(
      ctx,
      w,
      h,
      currentScene,
      currentTheme,
      project.aspectRatio,
      localTime,
      timeSec,
      subtitleConfig,
      project,
      customTemplates
    );
  }

  return { activeSceneIndex: activeIdx };
}

export function renderTemplateThumbnail(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  template: VisualTemplate,
  timeSec: number
): void {
  const theme: ResolvedVisualTheme = {
    bgPrimary: template.bgPrimary,
    bgSecondary: template.bgSecondary,
    accentColor: template.accentColor,
    accentSoft: `${template.accentColor}2A`,
    textColor: template.textColor,
    fontFamily: template.fontFamily,
    bgPattern: template.bgPattern,
  };
  const preset = getAnimationPresetById(template.defaultAnimationPresetId);
  drawBackgroundPattern(ctx, w, h, theme, timeSec, preset.bgSpeed);

  const layout = template.defaultLayout;
  const minDim = Math.min(w, h);
  let assetX = w * 0.5;
  let assetY = h * 0.42;
  let assetSize = minDim * 0.42;

  if (layout === 'split-left' || layout === 'infographic-split' || layout === 'character-dialogue') {
    assetX = w * 0.28;
    assetY = h * 0.5;
    assetSize = minDim * 0.44;
    // Draw layout mock text lines on right
    ctx.save();
    ctx.fillStyle = template.accentColor;
    drawRoundedRect(ctx, w * 0.52, h * 0.3, w * 0.38, 10, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    drawRoundedRect(ctx, w * 0.52, h * 0.46, w * 0.34, 6, 3);
    ctx.fill();
    drawRoundedRect(ctx, w * 0.52, h * 0.58, w * 0.28, 6, 3);
    ctx.fill();
    ctx.restore();
  } else if (layout === 'split-right') {
    assetX = w * 0.72;
    assetY = h * 0.5;
    assetSize = minDim * 0.44;
    ctx.save();
    ctx.fillStyle = template.accentColor;
    drawRoundedRect(ctx, w * 0.1, h * 0.3, w * 0.38, 10, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    drawRoundedRect(ctx, w * 0.1, h * 0.46, w * 0.34, 6, 3);
    ctx.fill();
    ctx.restore();
  } else if (layout === 'comparison-cards') {
    ctx.save();
    ctx.strokeStyle = template.accentColor;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.5;
    drawRoundedRect(ctx, w * 0.08, h * 0.24, w * 0.38, h * 0.54, 10);
    ctx.stroke();
    drawRoundedRect(ctx, w * 0.54, h * 0.24, w * 0.38, h * 0.54, 10);
    ctx.stroke();
    ctx.restore();
    assetY = h * 0.48;
    assetSize = minDim * 0.3;
  } else if (layout === 'step-list') {
    assetX = w * 0.25;
    assetY = h * 0.5;
    assetSize = minDim * 0.36;
    ctx.save();
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = template.accentColor;
      ctx.beginPath();
      ctx.arc(w * 0.54, h * (0.32 + i * 0.18), 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.32)';
      drawRoundedRect(ctx, w * 0.6, h * (0.32 + i * 0.18) - 3, w * 0.28, 6, 3);
      ctx.fill();
    }
    ctx.restore();
  }

  if (template.defaultCharacterId && template.defaultCharacterId !== 'none') {
    drawCharacterIllustration(
      ctx,
      template.defaultCharacterId,
      assetX,
      assetY,
      assetSize,
      timeSec,
      template.accentColor,
      template.textColor
    );
  } else {
    drawVisualAsset(
      ctx,
      template.previewAsset,
      assetX,
      assetY,
      assetSize,
      timeSec,
      template.accentColor,
      template.textColor,
      Math.min(1, timeSec / 0.8),
      preset
    );
  }

  // Distinct typography badge at bottom-left of card thumbnail
  ctx.save();
  ctx.font = `700 ${Math.round(h * 0.085)}px "${template.fontFamily}", "Hind Siliguri", sans-serif`;
  ctx.fillStyle = template.textColor;
  ctx.globalAlpha = 0.88;
  ctx.textAlign = 'left';
  ctx.fillText(template.nameBn.slice(0, 22), w * 0.06, h * 0.88);
  ctx.restore();
}

export function renderAnimationPresetPreview(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  preset: AnimationPreset,
  timeSec: number
): void {
  const loopT = timeSec % 3.2;
  const theme: ResolvedVisualTheme = {
    bgPrimary: '#0E1420',
    bgSecondary: '#1A2438',
    accentColor: '#F59E0B',
    accentSoft: 'rgba(245, 158, 11, 0.2)',
    textColor: '#F8FAFC',
    fontFamily: 'Hind Siliguri',
    bgPattern: preset.category === 'parallax' ? 'grid' : 'cosmos',
  };

  drawBackgroundPattern(ctx, w, h, theme, timeSec, preset.bgSpeed);
  drawVisualAsset(
    ctx,
    preset.category === 'rotate'
      ? 'atom'
      : preset.category === 'bounce'
        ? 'rocket'
        : preset.category === 'float'
          ? 'lantern'
          : 'lightbulb',
    w * 0.5,
    h * 0.42,
    Math.min(w, h) * 0.4,
    timeSec,
    theme.accentColor,
    theme.textColor,
    Math.min(1, loopT / 0.8),
    preset
  );

  ctx.save();
  ctx.font = `700 ${Math.round(h * 0.095)}px "Hind Siliguri", sans-serif`;
  ctx.fillStyle = theme.textColor;
  ctx.textAlign = 'center';
  const label =
    preset.textReveal === 'typewriter'
      ? preset.nameBn.slice(
          0,
          Math.max(1, Math.floor(preset.nameBn.length * Math.min(1, loopT / 1.4)))
        )
      : preset.nameBn;
  ctx.fillText(label, w * 0.5, h * 0.82);
  ctx.restore();
}
