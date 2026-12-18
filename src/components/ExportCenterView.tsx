import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Film,
  Loader2,
  XCircle,
} from 'lucide-react';
import {
  exportProjectMP4,
  exportProjectWebM,
  ExportProgress,
  ExportResult,
  getBrowserExportCapabilities,
} from '../engine/videoExporter';
import {
  AspectRatio,
  getDimensions,
  Resolution,
  StudioProject,
  VisualTemplate,
} from '../types/studio';
import { VideoCanvasPlayer } from './VideoCanvasPlayer';

interface ExportCenterViewProps {
  project: StudioProject;
  customTemplates?: VisualTemplate[];
  onChangeProject: (updated: StudioProject) => void;
  onExportCompleted: (result: ExportResult) => void;
  mode: 'preview' | 'export';
  onGoToExport?: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const ExportCenterView: React.FC<ExportCenterViewProps> = ({
  project,
  customTemplates = [],
  onChangeProject,
  onExportCompleted,
  mode,
  onGoToExport,
}) => {
  const [format, setFormat] = useState<'webm' | 'mp4'>('webm');
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [exportError, setExportError] = useState('');
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  const renderCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const capabilities = useMemo(() => getBrowserExportCapabilities(), []);
  const targetDims = useMemo(
    () => getDimensions(project.aspectRatio, project.resolution),
    [project.aspectRatio, project.resolution]
  );

  useEffect(() => {
    return () => {
      if (resultUrl) {
        URL.revokeObjectURL(resultUrl);
      }
      abortControllerRef.current?.abort();
    };
  }, [resultUrl]);

  const handleStartExport = async () => {
    if (project.scenes.length === 0) {
      setExportError('এক্সপোর্ট করার আগে অন্তত ১টি দৃশ্য তৈরি করুন।');
      return;
    }

    if (resultUrl) {
      URL.revokeObjectURL(resultUrl);
      setResultUrl(null);
    }
    setExportResult(null);
    setExportError('');
    setIsExporting(true);

    const ac = new AbortController();
    abortControllerRef.current = ac;

    try {
      const result =
        format === 'mp4'
          ? await exportProjectMP4({
              project,
              customTemplates,
              previewCanvas: renderCanvasRef.current,
              signal: ac.signal,
              onProgress: setProgress,
            })
          : await exportProjectWebM({
              project,
              customTemplates,
              previewCanvas: renderCanvasRef.current,
              signal: ac.signal,
              onProgress: setProgress,
            });

      const url = URL.createObjectURL(result.blob);
      setResultUrl(url);
      setExportResult(result);
      onExportCompleted(result);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'ভিডিও রেন্ডার করার সময় অপ্রত্যাশিত ত্রুটি হয়েছে।'
      );
    } finally {
      setIsExporting(false);
      abortControllerRef.current = null;
    }
  };

  const handleCancelExport = () => {
    abortControllerRef.current?.abort();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-100">
            {mode === 'preview'
              ? 'স্বয়ংক্রিয় ভিডিও রেন্ডার ও প্রিভিউ'
              : 'এক্সপোর্ট সেন্টার (WebM / MP4)'}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {mode === 'preview'
              ? 'সব দৃশ্য, অ্যানিমেশন ও অডিও একসাথে চালিয়ে চূড়ান্ত ভিডিও যাচাই করুন।'
              : 'ব্রাউজারের HTML5 Canvas ও MediaRecorder/WebCodecs দিয়ে আসল ভিডিও ফাইল রেন্ডার ও ডাউনলোড করুন।'}
          </p>
        </div>

        {mode === 'preview' && onGoToExport && (
          <button
            type="button"
            onClick={onGoToExport}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>ভিডিও এক্সপোর্ট করুন</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Player or Exported Video Preview */}
        <div className="lg:col-span-7 space-y-4">
          <VideoCanvasPlayer
            project={project}
            customTemplates={customTemplates}
            onToggleSubtitles={() =>
              onChangeProject({
                ...project,
                subtitlesEnabled: !project.subtitlesEnabled,
                updatedAt: Date.now(),
              })
            }
          />

          {/* Live render canvas: visible while exporting, mounted offscreen (never display:none) so captureStream never stalls */}
          <div
            className={
              isExporting
                ? 'bg-[#111827] border border-amber-500/40 rounded-xl p-3 space-y-2'
                : 'fixed -left-[9999px] top-0 w-4 h-4 opacity-[0.01] pointer-events-none overflow-hidden'
            }
          >
            {isExporting && (
              <div className="text-xs text-amber-300 font-medium">
                লাইভ রেন্ডার আউটপুট
              </div>
            )}
            <canvas
              ref={renderCanvasRef}
              className="w-full max-h-[240px] object-contain rounded-lg bg-black block"
            />
          </div>

          {exportResult && resultUrl && (
            <div className="bg-[#111827] border border-emerald-800/70 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-emerald-300">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <div>
                    <div className="text-sm font-semibold">
                      ভিডিও সফলভাবে রেন্ডার হয়েছে!
                    </div>
                    <div className="text-xs text-slate-400 font-mono-tabular">
                      {exportResult.fileName} · {formatBytes(exportResult.blob.size)} ·{' '}
                      {exportResult.width}×{exportResult.height}
                    </div>
                  </div>
                </div>

                <a
                  href={resultUrl}
                  download={exportResult.fileName}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>ফাইল ডাউনলোড করুন</span>
                </a>
              </div>

              {exportResult.noteBn && (
                <p className="text-xs text-amber-300 bg-amber-950/40 border border-amber-800/60 rounded-lg p-2.5">
                  {exportResult.noteBn}
                </p>
              )}

              <video
                controls
                src={resultUrl}
                className="w-full max-h-[340px] rounded-lg bg-black border border-slate-800"
              />
            </div>
          )}
        </div>

        {/* Settings & Render Controls */}
        <div className="lg:col-span-5 bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-5">
          <h2 className="text-base font-semibold text-slate-100">
            আউটপুট ও রেন্ডার সেটিংস
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">
                ভিডিও অনুপাত
              </label>
              <select
                value={project.aspectRatio}
                disabled={isExporting}
                onChange={(e) =>
                  onChangeProject({
                    ...project,
                    aspectRatio: e.target.value as AspectRatio,
                    updatedAt: Date.now(),
                  })
                }
                className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-3 py-2 text-sm font-mono-tabular text-slate-100"
              >
                <option value="16:9">16:9 (YouTube)</option>
                <option value="9:16">9:16 (Shorts / Reels)</option>
                <option value="1:1">1:1 (Square)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1.5">
                রেজোলিউশন
              </label>
              <select
                value={project.resolution}
                disabled={isExporting}
                onChange={(e) =>
                  onChangeProject({
                    ...project,
                    resolution: e.target.value as Resolution,
                    updatedAt: Date.now(),
                  })
                }
                className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-3 py-2 text-sm font-mono-tabular text-slate-100"
              >
                <option value="720p">720p HD</option>
                <option value="1080p">1080p Full HD</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-2">
              ভিডিও ফরম্যাট নির্বাচন করুন
            </label>
            <div className="space-y-2">
              <button
                type="button"
                disabled={isExporting}
                onClick={() => setFormat('webm')}
                className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                  format === 'webm'
                    ? 'bg-amber-500/10 border-amber-500'
                    : 'bg-[#0B0F17] border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-100">
                    WebM (VP9 / Opus)
                  </span>
                  <span className="text-xs font-mono-tabular text-emerald-400">
                    {capabilities.webmSupported ? 'সমর্থিত' : 'অসমর্থিত'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  ব্রাউজারে মিউজিক ও আপলোডকৃত ভয়েসসহ নির্ভরযোগ্য রেন্ডারিং।
                </p>
              </button>

              <button
                type="button"
                disabled={isExporting}
                onClick={() => setFormat('mp4')}
                className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                  format === 'mp4'
                    ? 'bg-amber-500/10 border-amber-500'
                    : 'bg-[#0B0F17] border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-100">
                    MP4 (H.264 / WebCodecs)
                  </span>
                  <span
                    className={`text-xs font-mono-tabular ${
                      capabilities.mp4WebCodecsSupported ||
                      capabilities.mp4MediaRecorderSupported
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                    }`}
                  >
                    {capabilities.mp4WebCodecsSupported
                      ? 'WebCodecs সক্রিয়'
                      : capabilities.mp4MediaRecorderSupported
                        ? 'MP4 রেকর্ডার সক্রিয়'
                        : 'সীমিত সমর্থন'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  ফ্রেম-বাই-ফ্রেম MP4 এনকোডিং (সমর্থিত আধুনিক ক্রোম/এজ ব্রাউজারে দ্রুত কাজ করে)।
                </p>
              </button>
            </div>
          </div>

          <div className="bg-[#0B0F17] border border-slate-800 rounded-lg p-3.5 text-xs text-slate-400 space-y-1 font-mono-tabular">
            <div className="flex justify-between">
              <span>আউটপুট আকার:</span>
              <span className="text-slate-200">
                {targetDims.width} × {targetDims.height} px
              </span>
            </div>
            <div className="flex justify-between">
              <span>ফ্রেম রেট:</span>
              <span className="text-slate-200">30 FPS</span>
            </div>
            <div className="flex justify-between">
              <span>মোট দৃশ্য:</span>
              <span className="text-slate-200">{project.scenes.length}টি</span>
            </div>
          </div>

          {exportError && (
            <div className="flex items-start gap-2 rounded-lg bg-rose-950/50 border border-rose-800 p-3 text-xs text-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{exportError}</span>
            </div>
          )}

          {isExporting && progress && (
            <div className="bg-[#0B0F17] border border-slate-800 rounded-lg p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-200 font-medium flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                  {progress.phaseBn}
                </span>
                <span className="font-mono-tabular text-amber-400 font-semibold">
                  {progress.percent}%
                </span>
              </div>
              <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 transition-all duration-150"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-slate-400 font-mono-tabular">
                <span>
                  ফ্রেম {progress.currentFrame} / {progress.totalFrames}
                </span>
                <button
                  type="button"
                  onClick={handleCancelExport}
                  className="text-rose-400 hover:text-rose-300 inline-flex items-center gap-1 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>বাতিল করুন</span>
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={isExporting || project.scenes.length === 0}
            onClick={handleStartExport}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
          >
            <Film className="w-4 h-4" />
            <span>
              {isExporting
                ? 'ভিডিও তৈরি হচ্ছে...'
                : `${format.toUpperCase()} ভিডিও রেন্ডার করুন`}
            </span>
          </button>

          {project.exports.length > 0 && (
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <h3 className="text-xs font-semibold text-slate-300">
                সাম্প্রতিক এক্সপোর্ট ইতিহাস
              </h3>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {project.exports.map((ex) => (
                  <div
                    key={ex.id}
                    className="flex items-center justify-between text-xs text-slate-400 font-mono-tabular py-1 border-b border-slate-800/60"
                  >
                    <span>
                      {ex.format.toUpperCase()} · {ex.resolution} · {ex.aspectRatio}
                    </span>
                    <span>{formatBytes(ex.fileSizeBytes)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
