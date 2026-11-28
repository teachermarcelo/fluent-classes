import React, { useMemo, useState } from 'react';
import { Headphones, Pause, Play, Square, Volume2 } from 'lucide-react';
import type { TtsAudioClip } from '../types/lms';
import { sanitizeLessonHtml } from '../utils/mediaSanitizer';
import { parseDialogueSegments, pauseSpeech, resumeSpeech, speakEnglish, stopSpeech } from '../utils/speech';

interface RichLessonHtmlProps {
  html?: string | null;
  className?: string;
}

/**
 * Renders creator-supplied lesson HTML safely via DOMPurify AND activates any
 * embedded native English TTS triggers ([tts ...] or data-tts="...") via React event delegation.
 */
export const RichLessonHtml: React.FC<RichLessonHtmlProps> = ({ html, className = '' }) => {
  const [activeTtsText, setActiveTtsText] = useState<string | null>(null);

  const sanitized = useMemo(() => sanitizeLessonHtml(html), [html]);
  if (!sanitized) return null;

  const handleContainerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    const trigger = target?.closest?.('[data-tts]') as HTMLElement | null;
    if (!trigger) return;

    e.preventDefault();
    e.stopPropagation();

    const text = (trigger.getAttribute('data-tts') || '').trim();
    if (!text) return;

    if (activeTtsText === text) {
      stopSpeech();
      setActiveTtsText(null);
      return;
    }

    const rawAccent = trigger.getAttribute('data-accent') || 'en-US';
    const accent: 'en-US' | 'en-GB' = /gb|uk/i.test(rawAccent) ? 'en-GB' : 'en-US';
    const rateNum = Number(trigger.getAttribute('data-rate'));
    const rate = Number.isFinite(rateNum) ? Math.min(1.35, Math.max(0.65, rateNum)) : 0.95;
    const rawVoice = (trigger.getAttribute('data-voice') || 'auto').toLowerCase();
    const voiceGender: 'auto' | 'female' | 'male' =
      rawVoice === 'female' || rawVoice === 'male' ? rawVoice : 'auto';

    setActiveTtsText(text);
    speakEnglish(text, {
      accent,
      rate,
      voiceGender,
      onEnd: () => setActiveTtsText(null),
    });
  };

  return (
    <div
      onClick={handleContainerClick}
      className={`space-y-3 text-sm leading-relaxed text-[#E2E8FF]
        [&_h1]:text-xl [&_h1]:font-extrabold [&_h1]:text-white
        [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-white
        [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-[#38BDF8]
        [&_p]:text-[#CBD5F5]
        [&_strong]:text-white
        [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5
        [&_blockquote]:border-l-2 [&_blockquote]:border-[#A855F7] [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-[#D8B4FE]
        [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-[#2C2C54] [&_th]:bg-[#141438] [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_td]:border [&_td]:border-[#2C2C54] [&_td]:px-3 [&_td]:py-2
        [&_a]:text-[#38BDF8] [&_a]:underline
        [&_button[data-tts]]:inline-flex [&_button[data-tts]]:items-center [&_button[data-tts]]:gap-1.5 [&_button[data-tts]]:rounded-lg [&_button[data-tts]]:border [&_button[data-tts]]:border-[#38BDF8]/40 [&_button[data-tts]]:bg-[#0C2542] [&_button[data-tts]]:px-2.5 [&_button[data-tts]]:py-1 [&_button[data-tts]]:mx-0.5 [&_button[data-tts]]:text-xs [&_button[data-tts]]:font-semibold [&_button[data-tts]]:text-[#E0F2FE] [&_button[data-tts]]:transition [&_button[data-tts]]:hover:bg-[#0EA5E9]/30 [&_button[data-tts]]:cursor-pointer
        [&_span[data-tts]]:inline-flex [&_span[data-tts]]:items-center [&_span[data-tts]]:gap-1 [&_span[data-tts]]:rounded-lg [&_span[data-tts]]:border [&_span[data-tts]]:border-[#38BDF8]/40 [&_span[data-tts]]:bg-[#0C2542] [&_span[data-tts]]:px-2 [&_span[data-tts]]:py-0.5 [&_span[data-tts]]:text-xs [&_span[data-tts]]:font-semibold [&_span[data-tts]]:text-[#E0F2FE] [&_span[data-tts]]:cursor-pointer
        ${className}`}
      dangerouslySetInnerHTML={{ __html: sanitized }}
    />
  );
};

interface TtsAudioDeckProps {
  clips?: TtsAudioClip[];
  title?: string;
  compact?: boolean;
}

/**
 * Interactive native English TTS audio player deck for any modular lesson section.
 * Supports unlimited clips per section, US/UK accent switch, speed controls,
 * and automatic 2-voice dialogue highlighting.
 */
export const TtsAudioDeck: React.FC<TtsAudioDeckProps> = ({
  clips,
  title = 'Áudios Nativos em Inglês (TTS)',
  compact = false,
}) => {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [activeLineIdx, setActiveLineIdx] = useState<number>(-1);
  const [rateOverrides, setRateOverrides] = useState<Record<string, number>>({});
  const [accentOverrides, setAccentOverrides] = useState<Record<string, 'en-US' | 'en-GB'>>({});
  const [expandedText, setExpandedText] = useState<Record<string, boolean>>({});

  if (!Array.isArray(clips) || clips.length === 0) return null;

  const handlePlay = (clip: TtsAudioClip) => {
    if (playingId === clip.id && paused) {
      resumeSpeech();
      setPaused(false);
      return;
    }
    const accent = accentOverrides[clip.id] || clip.accent || 'en-US';
    const rate = rateOverrides[clip.id] ?? clip.rate ?? 0.95;
    setPlayingId(clip.id);
    setPaused(false);
    setActiveLineIdx(0);
    speakEnglish(clip.text, {
      accent,
      rate,
      voiceGender: clip.voiceGender || 'auto',
      onLineChange: (idx) => setActiveLineIdx(idx),
      onEnd: () => {
        setPlayingId(null);
        setPaused(false);
        setActiveLineIdx(-1);
      },
    });
  };

  const handlePause = () => {
    pauseSpeech();
    setPaused(true);
  };

  const handleStop = () => {
    stopSpeech();
    setPlayingId(null);
    setPaused(false);
    setActiveLineIdx(-1);
  };

  return (
    <div className="rounded-xl border border-[#38BDF8]/30 bg-[#0A1330]/90 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#38BDF8]">
          <Headphones className="w-4 h-4" />
          <span>
            {title} ({clips.length})
          </span>
        </div>
        <span className="text-[11px] text-[#94A3B8]">Voz nativa US / UK • Instantâneo</span>
      </div>

      <div className="space-y-2.5">
        {clips.map((clip, idx) => {
          const isThisPlaying = playingId === clip.id;
          const accent = accentOverrides[clip.id] || clip.accent || 'en-US';
          const rate = rateOverrides[clip.id] ?? clip.rate ?? 0.95;
          const segments = parseDialogueSegments(clip.text);
          const isDialogue = segments.length > 1;
          const isExpanded = expandedText[clip.id] ?? (!compact && clips.length <= 3);

          return (
            <div
              key={clip.id || idx}
              className={`rounded-xl border p-3 transition ${
                isThisPlaying
                  ? 'border-[#38BDF8] bg-[#0F2447]/90 shadow-lg shadow-[#38BDF8]/10'
                  : 'border-[#25254B] bg-[#0F0F2B]/90'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => (isThisPlaying && !paused ? handlePause() : handlePlay(clip))}
                    className={`w-9 h-9 shrink-0 rounded-lg flex items-center justify-center font-bold transition cursor-pointer ${
                      isThisPlaying && !paused
                        ? 'bg-[#38BDF8] text-[#081226]'
                        : 'bg-gradient-to-r from-[#0EA5E9] to-[#6366F1] text-white hover:brightness-110'
                    }`}
                    title={isThisPlaying && !paused ? 'Pausar' : 'Ouvir áudio em inglês'}
                  >
                    {isThisPlaying && !paused ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4 ml-0.5" />
                    )}
                  </button>

                  {isThisPlaying && (
                    <button
                      type="button"
                      onClick={handleStop}
                      className="w-8 h-8 shrink-0 rounded-lg border border-[#334155] bg-[#141438] text-[#CBD5E1] hover:text-white flex items-center justify-center cursor-pointer"
                      title="Parar áudio"
                    >
                      <Square className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-white truncate">
                        {clip.title || `Áudio ${idx + 1}`}
                      </span>
                      {isDialogue && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#A855F7]/20 text-[#D8B4FE] border border-[#A855F7]/30">
                          Diálogo 2 vozes
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() =>
                      setAccentOverrides((prev) => ({
                        ...prev,
                        [clip.id]: accent === 'en-US' ? 'en-GB' : 'en-US',
                      }))
                    }
                    className="px-2 py-1 rounded-md text-[11px] font-bold border border-[#2C2C54] bg-[#141438] text-[#E0F2FE] hover:border-[#38BDF8] cursor-pointer"
                    title="Alternar sotaque Americano (US) / Britânico (UK)"
                  >
                    {accent === 'en-GB' ? '🇬🇧 UK' : '🇺🇸 US'}
                  </button>

                  {[0.75, 0.95, 1.15].map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setRateOverrides((prev) => ({ ...prev, [clip.id]: spd }))}
                      className={`px-1.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer transition ${
                        Math.abs(rate - spd) < 0.06
                          ? 'border-[#38BDF8] bg-[#38BDF8]/20 text-[#38BDF8]'
                          : 'border-[#2C2C54] bg-[#141438] text-[#94A3B8] hover:text-white'
                      }`}
                    >
                      {spd === 0.75 ? '0.75x' : spd === 0.95 ? '1x' : '1.15x'}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedText((prev) => ({ ...prev, [clip.id]: !isExpanded }))
                    }
                    className="px-2 py-1 rounded-md text-[11px] text-[#94A3B8] hover:text-white border border-[#2C2C54] bg-[#141438] cursor-pointer"
                  >
                    {isExpanded ? 'Ocultar texto' : 'Ver texto'}
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div className="mt-2.5 pt-2.5 border-t border-[#1E293B] space-y-1.5 text-xs text-[#CBD5F5]">
                  {isDialogue ? (
                    segments.map((seg, sIdx) => (
                      <div
                        key={sIdx}
                        className={`rounded-lg px-2.5 py-1.5 transition ${
                          isThisPlaying && activeLineIdx === sIdx
                            ? 'bg-[#38BDF8]/15 border border-[#38BDF8]/40 text-white'
                            : 'bg-[#121232]/70'
                        }`}
                      >
                        {seg.speaker && (
                          <span className="font-bold text-[#38BDF8] mr-1.5">{seg.speaker}:</span>
                        )}
                        <span>{seg.text}</span>
                      </div>
                    ))
                  ) : (
                    <p className="leading-relaxed flex items-start gap-2">
                      <Volume2 className="w-3.5 h-3.5 text-[#38BDF8] shrink-0 mt-0.5" />
                      <span>{clip.text}</span>
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
