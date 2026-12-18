import React, { useEffect, useRef } from 'react';
import {
  renderAnimationPresetPreview,
  renderTemplateThumbnail,
} from '../engine/canvasRenderer';
import { VISUAL_TEMPLATES } from '../data/templates';
import {
  AnimationPreset,
  VIDEO_STYLES,
  VideoStyleId,
  VisualAssetId,
  VisualTemplate,
} from '../types/studio';

interface StyleThumbnailCanvasProps {
  styleId?: VideoStyleId;
  template?: VisualTemplate;
  animationPreset?: AnimationPreset;
  assetId?: VisualAssetId;
  animate?: boolean;
  className?: string;
}

const DEFAULT_THUMB_ASSET: Record<VideoStyleId, VisualAssetId> = {
  islamic: 'mosque',
  storytelling: 'lantern',
  cartoon: 'narrator',
  educational: 'graduation',
  infographic: 'chart',
  motivational: 'sunrise',
  historical: 'scroll',
  science: 'atom',
  social: 'megaphone',
};

export const StyleThumbnailCanvas: React.FC<StyleThumbnailCanvasProps> = ({
  styleId = 'islamic',
  template,
  animationPreset,
  assetId,
  animate = false,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 320;
    canvas.height = 180;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resolvedTemplate: VisualTemplate =
      template ||
      VISUAL_TEMPLATES.find((t) => t.category === styleId) || {
        id: `fallback_${styleId}`,
        nameBn: VIDEO_STYLES[styleId].nameBn,
        category: styleId,
        categoryLabelBn: VIDEO_STYLES[styleId].nameBn,
        descriptionBn: VIDEO_STYLES[styleId].descriptionBn,
        bgPrimary: VIDEO_STYLES[styleId].bgPrimary,
        bgSecondary: VIDEO_STYLES[styleId].bgSecondary,
        accentColor: VIDEO_STYLES[styleId].accentColor,
        textColor: VIDEO_STYLES[styleId].textColor,
        fontFamily: 'Hind Siliguri',
        bgPattern: VIDEO_STYLES[styleId].bgPattern,
        defaultLayout: 'center-focus',
        defaultTransition: VIDEO_STYLES[styleId].defaultTransition,
        defaultCameraMotion: 'zoom-in',
        defaultAnimationPresetId: 'fade_smooth',
        defaultMusicId: VIDEO_STYLES[styleId].defaultMusicId,
        previewAsset: assetId || DEFAULT_THUMB_ASSET[styleId],
        sampleScript: '',
      };

    const drawAt = (t: number) => {
      if (animationPreset) {
        renderAnimationPresetPreview(ctx, 320, 180, animationPreset, t);
      } else {
        renderTemplateThumbnail(ctx, 320, 180, resolvedTemplate, t);
      }
    };

    if (!animate) {
      drawAt(1.4);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const loop = (now: number) => {
      const t = (now - start) / 1000;
      drawAt(t);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [styleId, template, animationPreset, assetId, animate]);

  return (
    <canvas
      ref={canvasRef}
      className={`w-full h-full block object-cover ${className}`}
    />
  );
};
