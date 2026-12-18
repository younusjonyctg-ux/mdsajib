import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Check,
  Loader2,
  Mic,
  Music,
  Play,
  Sparkles,
  Square,
  Upload,
  Volume2,
} from 'lucide-react';
import { SFX_LIBRARY } from '../data/libraries';
import { AiProviderStatus, checkAiStatus } from '../engine/aiProvider';
import {
  auditionSfx,
  BengaliVoiceInfo,
  generateProviderTtsClips,
  getAvailableVoices,
  speakBengaliText,
  stopSpeaking,
  StudioAudioPlayer,
} from '../engine/audioEngine';
import {
  analyzeAudioWaveform,
  applyTtsResponseToScenes,
  decodeAudioFileToAnalysis,
  syncScenesToUploadedAudio,
} from '../engine/audioSync';
import {
  ROYALTY_FREE_TRACKS,
  SoundEffectId,
  StudioProject,
  TTS_VOICE_STYLES,
  TTS_VOICES,
  TtsVoiceName,
} from '../types/studio';

interface VoiceStudioViewProps {
  project: StudioProject;
  onChangeProject: (updated: StudioProject) => void;
}

export const VoiceStudioView: React.FC<VoiceStudioViewProps> = ({
  project,
  onChangeProject,
}) => {
  const [aiStatus, setAiStatus] = useState<AiProviderStatus | null>(null);
  const [voices, setVoices] = useState<BengaliVoiceInfo[]>([]);
  const [isTestingVoice, setIsTestingVoice] = useState(false);
  const [isGeneratingTts, setIsGeneratingTts] = useState(false);
  const [isDecodingUpload, setIsDecodingUpload] = useState(false);
  const [isSyncingWaveform, setIsSyncingWaveform] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const [isPreviewingSync, setIsPreviewingSync] = useState(false);
  const [waveformPeaks, setWaveformPeaks] = useState<number[]>([]);
  const [waveformDuration, setWaveformDuration] = useState(0);
  const [decodedSampleRate, setDecodedSampleRate] = useState<number | null>(null);
  const [sfxTargetSceneIdx, setSfxTargetSceneIdx] = useState(0);
  const [voiceFeedback, setVoiceFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const musicPlayerRef = useRef<StudioAudioPlayer | null>(null);
  const syncPreviewPlayerRef = useRef<StudioAudioPlayer | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const waveformCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordTimerRef = useRef<number | null>(null);

  useEffect(() => {
    void checkAiStatus().then(setAiStatus);
  }, []);

  useEffect(() => {
    let lastSig = '';
    const syncVoices = () => {
      const next = getAvailableVoices();
      const sig = next.map((v) => v.voiceURI).join('|');
      if (sig !== lastSig) {
        lastSig = sig;
        setVoices(next);
      }
    };
    syncVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener('voiceschanged', syncVoices);
      return () => {
        window.speechSynthesis.removeEventListener('voiceschanged', syncVoices);
        stopSpeaking();
      };
    }
    return undefined;
  }, []);

  useEffect(() => {
    return () => {
      musicPlayerRef.current?.stopMusic();
      syncPreviewPlayerRef.current?.stopMusic();
      stopSpeaking();
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      if (mediaRecorderRef.current?.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  // Analyze audio waveform whenever narration audio changes
  useEffect(() => {
    const dataUrl = project.voice.uploadedAudioDataUrl;
    if (!dataUrl) {
      setWaveformPeaks([]);
      setWaveformDuration(0);
      return;
    }
    let cancelled = false;
    void analyzeAudioWaveform(dataUrl, 140)
      .then((res) => {
        if (cancelled) return;
        setWaveformPeaks(res.peaks);
        setWaveformDuration(res.durationSec);
        setDecodedSampleRate(res.sampleRate);
      })
      .catch(() => {
        if (!cancelled) {
          setWaveformPeaks([]);
          setWaveformDuration(0);
          setDecodedSampleRate(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [project.voice.uploadedAudioDataUrl]);

  const totalSceneDuration = useMemo(
    () => project.scenes.reduce((s, x) => s + x.durationSec, 0),
    [project.scenes]
  );

  // Draw real waveform + trim window + scene boundaries
  useEffect(() => {
    const canvas = waveformCanvasRef.current;
    if (!canvas) return;
    canvas.width = 720;
    canvas.height = 110;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#070A10';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (waveformPeaks.length === 0 || waveformDuration <= 0) {
      ctx.fillStyle = '#475569';
      ctx.font = '12px "Noto Sans Bengali", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        'ভয়েস তৈরি, আপলোড বা রেকর্ড করলে এখানে ওয়েভফর্ম দেখা যাবে',
        canvas.width / 2,
        canvas.height / 2
      );
      return;
    }

    const trimStart = project.voice.trimStartSec ?? 0;
    const trimEnd =
      (project.voice.trimEndSec ?? 0) > trimStart + 0.1
        ? project.voice.trimEndSec!
        : waveformDuration;

    const startX = (trimStart / waveformDuration) * canvas.width;
    const endX = (trimEnd / waveformDuration) * canvas.width;

    // Highlight trimmed active region
    ctx.fillStyle = 'rgba(245, 158, 11, 0.08)';
    ctx.fillRect(startX, 0, Math.max(4, endX - startX), canvas.height);

    const barW = canvas.width / waveformPeaks.length;
    const midY = canvas.height / 2;

    waveformPeaks.forEach((pk, idx) => {
      const bx = idx * barW;
      const inTrim = bx >= startX && bx <= endX;
      const h = Math.max(4, pk * (canvas.height * 0.78));
      ctx.fillStyle = inTrim ? '#F59E0B' : '#334155';
      ctx.fillRect(bx + 1, midY - h / 2, Math.max(1.5, barW - 2), h);
    });

    // Draw scene boundaries overlaid onto waveform
    let acc = 0;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
    ctx.lineWidth = 1.5;
    project.scenes.forEach((sc, i) => {
      if (i > 0) {
        const sx =
          startX +
          (acc / Math.max(1, totalSceneDuration)) * Math.max(4, endX - startX);
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, canvas.height);
        ctx.stroke();
      }
      acc += sc.durationSec;
    });
  }, [
    waveformPeaks,
    waveformDuration,
    project.voice.trimStartSec,
    project.voice.trimEndSec,
    project.scenes,
    totalSceneDuration,
  ]);

  const bengaliVoices = voices.filter((v) => v.isBengali);
  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const updateVoice = (patch: Partial<StudioProject['voice']>) => {
    onChangeProject({
      ...project,
      voice: { ...project.voice, ...patch },
      updatedAt: Date.now(),
    });
  };

  const updateMusic = (patch: Partial<StudioProject['music']>) => {
    onChangeProject({
      ...project,
      music: { ...project.music, ...patch },
      updatedAt: Date.now(),
    });
  };

  const handleGenerateProviderTtsAndSync = async () => {
    if (project.scenes.length === 0) {
      setVoiceFeedback({
        type: 'error',
        text: 'ভয়েস তৈরি করার আগে অন্তত ১টি দৃশ্য সাজান।',
      });
      return;
    }

    setIsGeneratingTts(true);
    setVoiceFeedback(null);
    try {
      const styleObj =
        TTS_VOICE_STYLES.find((s) => s.id === project.voice.ttsVoiceStyle) ||
        TTS_VOICE_STYLES[0];
      const sentences = project.scenes.map(
        (s) => s.narration.trim() || s.title
      );
      const res = await generateProviderTtsClips({
        sentences,
        voiceName: project.voice.ttsVoiceName || 'Kore',
        voiceStyle: styleObj.prompt,
      });

      const pauseSec = project.voice.pauseBetweenSec ?? 0.45;
      const applied = await applyTtsResponseToScenes({
        clips: res.clips,
        scenes: project.scenes,
        pauseBetweenSec: pauseSec,
        voiceName: res.voiceName,
      });

      onChangeProject({
        ...project,
        scenes: applied.syncedScenes,
        voice: {
          ...project.voice,
          mode: 'provider-tts',
          uploadedAudioName: `Bengali TTS (${res.voiceName})`,
          uploadedAudioDataUrl: applied.combinedAudioDataUrl,
          trimStartSec: 0,
          trimEndSec: 0,
          measuredAudioDurationSec: applied.totalDurationSec,
          syncStatus: 'synced-tts',
          syncNoteBn: applied.syncNoteBn,
          sceneAudioTimings: applied.timings,
        },
        updatedAt: Date.now(),
      });

      setVoiceFeedback({
        type: 'success',
        text: applied.syncNoteBn,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'TTS ভয়েস জেনারেশন ব্যর্থ হয়েছে।';
      setVoiceFeedback({
        type: 'error',
        text:
          msg.includes('429') || msg.includes('কোটা') || msg.includes('QUOTA')
            ? `${msg} (বিকল্প হিসেবে উপরের "আপলোড", "রেকর্ড" অথবা "ব্রাউজার ভয়েস" ট্যাব ব্যবহার করুন।)`
            : msg,
      });
    } finally {
      setIsGeneratingTts(false);
    }
  };

  const handleSyncExistingAudio = async () => {
    if (!project.voice.uploadedAudioDataUrl) {
      setVoiceFeedback({
        type: 'error',
        text: 'সিঙ্ক করার জন্য প্রথমে অডিও আপলোড, রেকর্ড বা TTS তৈরি করুন।',
      });
      return;
    }
    if (project.scenes.length === 0) {
      setVoiceFeedback({
        type: 'error',
        text: 'সিঙ্ক করার জন্য দৃশ্য থাকা প্রয়োজন।',
      });
      return;
    }

    setIsSyncingWaveform(true);
    setVoiceFeedback(null);
    try {
      const result = await syncScenesToUploadedAudio({
        dataUrl: project.voice.uploadedAudioDataUrl,
        scenes: project.scenes,
        trimStartSec: project.voice.trimStartSec ?? 0,
        trimEndSec: project.voice.trimEndSec ?? 0,
      });

      onChangeProject({
        ...project,
        scenes: result.syncedScenes,
        voice: {
          ...project.voice,
          measuredAudioDurationSec: result.measuredDurationSec,
          syncStatus: 'synced-waveform',
          syncNoteBn: result.noteBn,
          sceneAudioTimings: result.timings,
        },
        updatedAt: Date.now(),
      });

      setVoiceFeedback({
        type: 'success',
        text: result.noteBn,
      });
    } catch (err) {
      setVoiceFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'অডিও বিশ্লেষণ করা যায়নি।',
      });
    } finally {
      setIsSyncingWaveform(false);
    }
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (!file) return;

    const validExt = /\.(mp3|wav|m4a|ogg|aac|flac|webm)$/i.test(file.name);
    const validMime =
      file.type.startsWith('audio/') || file.type === 'video/mp4';
    if (!validMime && !validExt) {
      setVoiceFeedback({
        type: 'error',
        text: 'অনুগ্রহ করে বৈধ অডিও ফাইল (MP3, WAV, M4A, OGG) নির্বাচন করুন।',
      });
      return;
    }
    if (file.size > 16 * 1024 * 1024) {
      setVoiceFeedback({
        type: 'error',
        text: 'অডিও ফাইলের আকার ১৬ মেগাবাইটের কম হতে হবে।',
      });
      return;
    }

    setIsDecodingUpload(true);
    setVoiceFeedback(null);
    try {
      const decoded = await decodeAudioFileToAnalysis(file, 140);
      setWaveformPeaks(decoded.peaks);
      setWaveformDuration(decoded.durationSec);
      setDecodedSampleRate(decoded.sampleRate);

      updateVoice({
        mode: 'uploaded-audio',
        uploadedAudioName: file.name,
        uploadedAudioDataUrl: decoded.dataUrl,
        measuredAudioDurationSec: decoded.durationSec,
        trimStartSec: 0,
        trimEndSec: 0,
        syncStatus: 'unsynced',
        syncNoteBn: `ফাইল ডিকোড সম্পন্ন (${decoded.durationSec.toFixed(1)}s · ${decoded.sampleRate} Hz) — এখন "অডিও অনুযায়ী দৃশ্য সিঙ্ক করুন" চাপুন।`,
      });
      setVoiceFeedback({
        type: 'success',
        text: `"${file.name}" সফলভাবে ডিকোড হয়েছে (${decoded.durationSec.toFixed(1)} সেকেন্ড, ${decoded.sampleRate} Hz)।`,
      });
    } catch (err) {
      setVoiceFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'অডিও ফাইল ডিকোড করা যায়নি।',
      });
    } finally {
      setIsDecodingUpload(false);
    }
  };

  const handleToggleRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      if (recordTimerRef.current) {
        window.clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }
      setIsRecording(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setVoiceFeedback({
        type: 'error',
        text: 'এই ব্রাউজারে মাইক্রোফোন রেকর্ডিং সমর্থিত নয়।',
      });
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          updateVoice({
            mode: 'recorded-audio',
            uploadedAudioName: `রেকর্ডকৃত ভয়েস (${new Date().toLocaleTimeString('bn-BD')})`,
            uploadedAudioDataUrl: String(reader.result || ''),
            trimStartSec: 0,
            trimEndSec: 0,
            syncStatus: 'unsynced',
            syncNoteBn: 'রেকর্ডিং সম্পন্ন — এখন "অডিও অনুযায়ী দৃশ্য সিঙ্ক করুন" চাপুন।',
          });
        };
        reader.readAsDataURL(blob);
      };

      setRecordingSeconds(0);
      setIsRecording(true);
      setVoiceFeedback(null);
      recorder.start();
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setVoiceFeedback({
        type: 'error',
        text: 'মাইক্রোফোন ব্যবহারের অনুমতি পাওয়া যায়নি। ব্রাউজার সেটিংস যাচাই করুন।',
      });
    }
  };

  const handleToggleSyncPreview = () => {
    if (!syncPreviewPlayerRef.current) {
      syncPreviewPlayerRef.current = new StudioAudioPlayer();
    }
    if (isPreviewingSync) {
      syncPreviewPlayerRef.current.stopMusic();
      setIsPreviewingSync(false);
      return;
    }
    if (!project.voice.uploadedAudioDataUrl) return;
    setIsPreviewingSync(true);
    if (project.music.enabled) {
      syncPreviewPlayerRef.current.startMusic(
        project.music.trackId,
        project.music.volume
      );
    }
    void syncPreviewPlayerRef.current.startNarrationBuffer({
      dataUrl: project.voice.uploadedAudioDataUrl,
      offsetSec: 0,
      trimStartSec: project.voice.trimStartSec ?? 0,
      trimEndSec: project.voice.trimEndSec ?? 0,
      volume: project.voice.volume,
      fadeInSec: project.voice.fadeInSec ?? 0.15,
      fadeOutSec: project.voice.fadeOutSec ?? 0.25,
      rate: project.voice.mode === 'provider-tts' ? 1.0 : project.voice.rate || 1.0,
      onEnded: () => {
        syncPreviewPlayerRef.current?.stopMusic();
        setIsPreviewingSync(false);
      },
    });
  };

  const handleTestBrowserVoice = () => {
    if (!speechSupported) return;
    if (isTestingVoice) {
      stopSpeaking();
      setIsTestingVoice(false);
      return;
    }
    const sample =
      project.scenes[0]?.narration ||
      'স্বাগতম সাজিব মোশন স্টুডিওতে। আপনার বাংলা ভিডিও এখন প্রস্তুত।';
    setIsTestingVoice(true);
    speakBengaliText({
      text: sample,
      voiceURI: project.voice.voiceURI,
      rate: project.voice.rate,
      pitch: project.voice.pitch,
      volume: project.voice.volume,
      onEnd: () => setIsTestingVoice(false),
    });
  };

  const toggleTrackAudition = (trackId: string) => {
    if (!musicPlayerRef.current) {
      musicPlayerRef.current = new StudioAudioPlayer();
    }
    if (playingTrackId === trackId) {
      musicPlayerRef.current.stopMusic();
      setPlayingTrackId(null);
    } else {
      musicPlayerRef.current.startMusic(trackId, project.music.volume);
      setPlayingTrackId(trackId);
    }
  };

  const maxTrim = Math.max(1, waveformDuration);
  const effectiveTrimStart = project.voice.trimStartSec ?? 0;
  const effectiveTrimEnd =
    (project.voice.trimEndSec ?? 0) > effectiveTrimStart + 0.1
      ? project.voice.trimEndSec!
      : waveformDuration;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-100">
            অ্যাডভান্সড বাংলা ভয়েস ও অডিও সিঙ্ক স্টুডিও
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            বাংলা TTS ভয়েস, অডিও রেকর্ডিং, আপলোড, ওয়েভফর্ম ট্রিমিং এবং স্বয়ংক্রিয় দৃশ্য-ভয়েস সিঙ্ক্রোনাইজেশন।
          </p>
        </div>
        <div className="text-xs text-slate-400 font-mono-tabular">
          {aiStatus?.ttsAvailable
            ? `TTS প্রোভাইডার সক্রিয় (${aiStatus.ttsModel})`
            : 'সার্ভার TTS সংযুক্ত নয় · ব্রাউজার/আপলোড মোড'}
        </div>
      </div>

      {voiceFeedback && (
        <div
          className={`flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm border ${
            voiceFeedback.type === 'error'
              ? 'bg-rose-950/50 border-rose-800 text-rose-200'
              : voiceFeedback.type === 'success'
                ? 'bg-emerald-950/50 border-emerald-800 text-emerald-200'
                : 'bg-slate-800 border-slate-700 text-slate-200'
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{voiceFeedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Voiceover Source & Controls */}
        <section className="lg:col-span-7 bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-100">
              ন্যারেশন ও ভয়েসওভার সোর্স
            </h2>
            <Mic className="w-4 h-4 text-amber-400" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 p-1 bg-[#0B0F17] border border-slate-800 rounded-lg">
            {[
              { id: 'provider-tts', label: 'বাংলা TTS' },
              { id: 'uploaded-audio', label: 'আপলোড' },
              { id: 'recorded-audio', label: 'রেকর্ড' },
              { id: 'browser-tts', label: 'ব্রাউজার ভয়েস' },
              { id: 'silent', label: 'নীরব' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() =>
                  updateVoice({
                    mode: m.id as StudioProject['voice']['mode'],
                  })
                }
                className={`py-2 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  project.voice.mode === m.id
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {project.voice.mode === 'provider-tts' && (
            <div className="space-y-4">
              {!aiStatus?.ttsAvailable && (
                <p className="text-xs text-amber-200 bg-amber-950/40 border border-amber-800/70 rounded-lg p-3 leading-relaxed">
                  সার্ভার TTS এপিআই কী সংযুক্ত না থাকায় ক্লাউড বাংলা ভয়েস তৈরি করা যাবে না। আপনি চাইলে "আপলোড", "রেকর্ড" অথবা "ব্রাউজার ভয়েস" মোড ব্যবহার করতে পারেন।
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">
                    কণ্ঠস্বর (পুরুষ / নারী)
                  </label>
                  <select
                    value={project.voice.ttsVoiceName || 'Kore'}
                    onChange={(e) =>
                      updateVoice({
                        ttsVoiceName: e.target.value as TtsVoiceName,
                      })
                    }
                    className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-3 py-2 text-xs text-slate-100"
                  >
                    {TTS_VOICES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.labelBn} — {v.genderBn} ({v.toneBn})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">
                    ভয়েস স্টাইল
                  </label>
                  <select
                    value={project.voice.ttsVoiceStyle || 'narrator'}
                    onChange={(e) =>
                      updateVoice({ ttsVoiceStyle: e.target.value })
                    }
                    className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-3 py-2 text-xs text-slate-100"
                  >
                    {TTS_VOICE_STYLES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.labelBn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1 font-mono-tabular">
                  বাক্যের মধ্যবর্তী বিরতি ({(project.voice.pauseBetweenSec ?? 0.45).toFixed(2)} সেকেন্ড)
                </label>
                <input
                  type="range"
                  min={0.15}
                  max={1.5}
                  step={0.05}
                  value={project.voice.pauseBetweenSec ?? 0.45}
                  onChange={(e) =>
                    updateVoice({ pauseBetweenSec: Number(e.target.value) })
                  }
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              <button
                type="button"
                disabled={isGeneratingTts}
                onClick={handleGenerateProviderTtsAndSync}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
              >
                {isGeneratingTts ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>প্রতিটি বাক্যের বাংলা ভয়েস তৈরি ও সিঙ্ক হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>বাংলা ভয়েস তৈরি ও স্বয়ংক্রিয় সিঙ্ক করুন</span>
                  </>
                )}
              </button>
            </div>
          )}

          {project.voice.mode === 'uploaded-audio' && (
            <div className="space-y-3">
              <label
                htmlFor="voice-audio-file-input"
                className="w-full py-5 px-4 border border-dashed border-slate-700 hover:border-amber-500 rounded-xl flex flex-col items-center justify-center gap-1.5 text-slate-300 transition-colors cursor-pointer bg-[#0B0F17]/60"
              >
                <input
                  id="voice-audio-file-input"
                  ref={fileInputRef}
                  type="file"
                  accept=".mp3,.wav,.m4a,.ogg,.aac,.webm,audio/*"
                  onChange={handleAudioUpload}
                  className="sr-only"
                />
                {isDecodingUpload ? (
                  <Loader2 className="w-5 h-5 text-amber-400 animate-spin" />
                ) : (
                  <Upload className="w-5 h-5 text-amber-400" />
                )}
                <span className="text-sm font-medium">
                  {isDecodingUpload
                    ? 'অডিও ফাইল ডিকোড ও ওয়েভফর্ম বিশ্লেষণ হচ্ছে...'
                    : 'ভয়েস ফাইল নির্বাচন করুন (MP3, WAV, M4A, OGG)'}
                </span>
                <span className="text-xs text-slate-500">
                  নির্বাচনের সাথে সাথে ব্রাউজারে অডিও ডিকোড, ওয়েভফর্ম তৈরি ও সময় পরিমাপ হবে
                </span>
              </label>
            </div>
          )}

          {project.voice.mode === 'recorded-audio' && (
            <div className="bg-[#0B0F17] border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-slate-100">
                  {isRecording
                    ? `রেকর্ডিং চলছে (${recordingSeconds} সেকেন্ড)`
                    : 'মাইক্রোফোন দিয়ে সরাসরি ভয়েস রেকর্ড করুন'}
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  স্ক্রিপ্ট পড়ে থামালে সরাসরি ওয়েভফর্ম ও ট্রিম এডিটরে যুক্ত হবে
                </div>
              </div>
              <button
                type="button"
                onClick={handleToggleRecording}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  isRecording
                    ? 'bg-rose-500 hover:bg-rose-400 text-white'
                    : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                }`}
              >
                {isRecording ? (
                  <>
                    <Square className="w-3.5 h-3.5" />
                    <span>রেকর্ডিং থামান</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4" />
                    <span>রেকর্ডিং শুরু করুন</span>
                  </>
                )}
              </button>
            </div>
          )}

          {project.voice.mode === 'browser-tts' && (
            <div className="space-y-3">
              {!speechSupported ? (
                <p className="text-xs text-rose-300">
                  এই ব্রাউজারে SpeechSynthesis সমর্থিত নয়।
                </p>
              ) : (
                <>
                  {bengaliVoices.length === 0 && (
                    <p className="text-xs text-amber-200 bg-amber-950/40 border border-amber-800/70 rounded-lg p-3">
                      ডিভাইসে আলাদা বাংলা ভয়েস পাওয়া যায়নি। ভিডিও ফাইলের ভেতরে ভয়েস পেতে বাংলা TTS বা অডিও আপলোড/রেকর্ড ব্যবহার করুন।
                    </p>
                  )}
                  <select
                    value={project.voice.voiceURI}
                    onChange={(e) => updateVoice({ voiceURI: e.target.value })}
                    className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-3 py-2 text-xs text-slate-100"
                  >
                    <option value="">স্বয়ংক্রিয় বাংলা ভয়েস</option>
                    {voices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleTestBrowserVoice}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4 text-amber-400" />
                    <span>
                      {isTestingVoice ? 'থামান' : 'প্রথম দৃশ্য শুনে দেখুন'}
                    </span>
                  </button>
                </>
              )}
            </div>
          )}

          {/* Waveform Visualization, Trimming, Fades & Sync Controls */}
          <div className="pt-4 border-t border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">
                  অডিও ওয়েভফর্ম, ট্রিমিং ও দৃশ্য সিঙ্ক
                </h3>
                <p className="text-xs text-slate-400 font-mono-tabular">
                  {project.voice.uploadedAudioName
                    ? `${project.voice.uploadedAudioName} · দৈর্ঘ্য ${waveformDuration.toFixed(1)}s${decodedSampleRate ? ` · ${decodedSampleRate} Hz` : ''} · দৃশ্য মোট ${totalSceneDuration.toFixed(1)}s`
                    : 'সক্রিয় অডিও ফাইল নেই'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {project.voice.uploadedAudioDataUrl && (
                  <button
                    type="button"
                    onClick={handleToggleSyncPreview}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium cursor-pointer"
                  >
                    {isPreviewingSync ? (
                      <>
                        <Square className="w-3.5 h-3.5 text-rose-400" />
                        <span>প্রিভিউ থামান</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 text-amber-400" />
                        <span>সিঙ্ক প্রিভিউ শুনুন</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-lg overflow-hidden border border-slate-800 bg-[#070A10]">
              <canvas ref={waveformCanvasRef} className="w-full h-[110px] block" />
            </div>

            {project.voice.uploadedAudioDataUrl && (
              <audio
                controls
                src={project.voice.uploadedAudioDataUrl}
                className="w-full h-9"
              />
            )}

            {project.voice.syncNoteBn && (
              <p className="text-xs text-slate-300 bg-[#0B0F17] border border-slate-800 rounded-lg px-3 py-2">
                {project.voice.syncNoteBn}
              </p>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1 font-mono-tabular">
                  ভয়েস ভলিউম ({Math.round(project.voice.volume * 100)}%)
                </label>
                <input
                  type="range"
                  min={0.2}
                  max={1.4}
                  step={0.05}
                  value={project.voice.volume}
                  onChange={(e) => updateVoice({ volume: Number(e.target.value) })}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1 font-mono-tabular">
                  ফেইড ইন ({(project.voice.fadeInSec ?? 0.15).toFixed(2)}s)
                </label>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.05}
                  value={project.voice.fadeInSec ?? 0.15}
                  onChange={(e) =>
                    updateVoice({ fadeInSec: Number(e.target.value) })
                  }
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1 font-mono-tabular">
                  ফেইড আউট ({(project.voice.fadeOutSec ?? 0.25).toFixed(2)}s)
                </label>
                <input
                  type="range"
                  min={0}
                  max={2.5}
                  step={0.05}
                  value={project.voice.fadeOutSec ?? 0.25}
                  onChange={(e) =>
                    updateVoice({ fadeOutSec: Number(e.target.value) })
                  }
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              {waveformDuration > 0 && (
                <>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1 font-mono-tabular">
                      ট্রিম শুরু ({effectiveTrimStart.toFixed(1)}s)
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0, maxTrim - 1)}
                      step={0.1}
                      value={effectiveTrimStart}
                      onChange={(e) =>
                        updateVoice({ trimStartSec: Number(e.target.value) })
                      }
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1 font-mono-tabular">
                      ট্রিম শেষ ({effectiveTrimEnd.toFixed(1)}s)
                    </label>
                    <input
                      type="range"
                      min={Math.min(maxTrim, effectiveTrimStart + 0.5)}
                      max={maxTrim}
                      step={0.1}
                      value={effectiveTrimEnd}
                      onChange={(e) =>
                        updateVoice({ trimEndSec: Number(e.target.value) })
                      }
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-[11px] text-slate-400 mb-1 font-mono-tabular">
                  গতি ({project.voice.rate.toFixed(2)}x)
                </label>
                <input
                  type="range"
                  min={0.75}
                  max={1.25}
                  step={0.05}
                  value={project.voice.rate}
                  onChange={(e) => updateVoice({ rate: Number(e.target.value) })}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>
            </div>

            {project.voice.uploadedAudioDataUrl && (
              <button
                type="button"
                disabled={isSyncingWaveform}
                onClick={handleSyncExistingAudio}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Activity className="w-4 h-4" />
                <span>
                  {isSyncingWaveform
                    ? 'ওয়েভফর্ম বিশ্লেষণ ও সিঙ্ক হচ্ছে...'
                    : 'অডিও অনুযায়ী দৃশ্যের সময় স্বয়ংক্রিয়ভাবে সিঙ্ক করুন'}
                </span>
              </button>
            )}
          </div>
        </section>

        {/* Right: Separate Background Music Track */}
        <section className="lg:col-span-5 bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                আলাদা ব্যাকগ্রাউন্ড মিউজিক ট্র্যাক
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                ন্যারেশনের নিচে মৃদুভাবে বাজবে ও রেন্ডারে যুক্ত হবে
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={project.music.enabled}
                onChange={(e) => updateMusic({ enabled: e.target.checked })}
                className="accent-amber-500 w-4 h-4"
              />
              <span>চালু</span>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1 font-mono-tabular">
                ভলিউম ({Math.round(project.music.volume * 100)}%)
              </label>
              <input
                type="range"
                min={0}
                max={0.8}
                step={0.05}
                value={project.music.volume}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  updateMusic({ volume: v });
                  musicPlayerRef.current?.setVolume(v);
                }}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1 font-mono-tabular">
                ফেইড ইন ({(project.music.fadeInSec ?? 0.8).toFixed(1)}s)
              </label>
              <input
                type="range"
                min={0.1}
                max={3}
                step={0.1}
                value={project.music.fadeInSec ?? 0.8}
                onChange={(e) =>
                  updateMusic({ fadeInSec: Number(e.target.value) })
                }
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1 font-mono-tabular">
                ফেইড আউট ({(project.music.fadeOutSec ?? 1.2).toFixed(1)}s)
              </label>
              <input
                type="range"
                min={0.1}
                max={3.5}
                step={0.1}
                value={project.music.fadeOutSec ?? 1.2}
                onChange={(e) =>
                  updateMusic({ fadeOutSec: Number(e.target.value) })
                }
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
          </div>

          <div className="space-y-2">
            {ROYALTY_FREE_TRACKS.map((track) => {
              const isSelected = project.music.trackId === track.id;
              const isPlaying = playingTrackId === track.id;
              return (
                <div
                  key={track.id}
                  className={`flex items-center justify-between gap-3 p-3 rounded-lg border transition-colors ${
                    isSelected
                      ? 'bg-amber-500/10 border-amber-500/50'
                      : 'bg-[#0B0F17] border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleTrackAudition(track.id)}
                      className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-amber-400 shrink-0 cursor-pointer"
                    >
                      {isPlaying ? (
                        <Square className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-100 truncate">
                        {track.titleBn}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono-tabular">
                        {track.moodBn} · {track.bpm} BPM
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      updateMusic({ trackId: track.id, enabled: true })
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>নির্বাচিত</span>
                      </>
                    ) : (
                      <>
                        <Music className="w-3 h-3" />
                        <span>বাছাই</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Sound Effects (SFX) Library & Audio Mixer */}
          <div className="pt-4 border-t border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">
                  সাউন্ড ইফেক্টস (SFX) ও অডিও মিক্সার
                </h3>
                <p className="text-[11px] text-slate-400">
                  দৃশ্য পরিবর্তনের শুরুতে SFX যুক্ত ও মিক্স করুন
                </p>
              </div>
              <span className="text-xs font-mono-tabular text-amber-400">
                SFX {Math.round((project.sfxVolume ?? 0.65) * 100)}%
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  মাস্টার SFX ভলিউম
                </label>
                <input
                  type="range"
                  min={0}
                  max={1.2}
                  step={0.05}
                  value={project.sfxVolume ?? 0.65}
                  onChange={(e) =>
                    onChangeProject({
                      ...project,
                      sfxVolume: Number(e.target.value),
                      updatedAt: Date.now(),
                    })
                  }
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              {project.scenes.length > 0 && (
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    লক্ষ্য দৃশ্য
                  </label>
                  <select
                    value={sfxTargetSceneIdx}
                    onChange={(e) => setSfxTargetSceneIdx(Number(e.target.value))}
                    className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100"
                  >
                    {project.scenes.map((sc, i) => (
                      <option key={sc.id} value={i}>
                        #{i + 1} · {sc.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SFX_LIBRARY.filter((s) => s.id !== 'none').map((sfx) => {
                const targetScene = project.scenes[sfxTargetSceneIdx];
                const isAssigned = targetScene?.sfxId === sfx.id;
                return (
                  <div
                    key={sfx.id}
                    className={`flex items-center justify-between gap-2 p-2 rounded-lg border ${
                      isAssigned
                        ? 'bg-amber-500/10 border-amber-500/50'
                        : 'bg-[#0B0F17] border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          void auditionSfx(sfx.id, project.sfxVolume ?? 0.65)
                        }
                        title="SFX শুনে দেখুন"
                        className="w-7 h-7 rounded bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-amber-400 shrink-0 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs text-slate-200 truncate">
                        {sfx.nameBn}
                      </span>
                    </div>
                    {project.scenes.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextScenes = project.scenes.map((sc, idx) =>
                            idx === sfxTargetSceneIdx
                              ? { ...sc, sfxId: sfx.id as SoundEffectId }
                              : sc
                          );
                          onChangeProject({
                            ...project,
                            scenes: nextScenes,
                            updatedAt: Date.now(),
                          });
                        }}
                        className={`px-2 py-1 rounded text-[11px] font-medium shrink-0 cursor-pointer ${
                          isAssigned
                            ? 'bg-amber-500 text-slate-950 font-semibold'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                        }`}
                      >
                        {isAssigned ? 'যুক্ত' : 'যোগ'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
