import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Code2,
  Eye,
  Headphones,
  Play,
  Plus,
  Sparkles,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import type { LessonSectionKey, TtsAudioClip } from '../types/lms';
import { speakEnglish, stopSpeech } from '../utils/speech';
import { RichLessonHtml } from './RichLessonHtml';

interface AdminBlockHtmlTtsStudioProps {
  blockKey: LessonSectionKey;
  blockTitle: string;
  blockHtml: string;
  clips: TtsAudioClip[];
  suggestedText?: string;
  onChangeHtml: (nextHtml: string) => void;
  onChangeClips: (nextClips: TtsAudioClip[]) => void;
}

export const AdminBlockHtmlTtsStudio: React.FC<AdminBlockHtmlTtsStudioProps> = ({
  blockKey,
  blockTitle,
  blockHtml,
  clips,
  suggestedText,
  onChangeHtml,
  onChangeClips,
}) => {
  const [openPanel, setOpenPanel] = useState<'none' | 'tts' | 'html'>(() =>
    clips.length > 0 ? 'tts' : blockHtml.trim() ? 'html' : 'none'
  );
  const [previewHtml, setPreviewHtml] = useState(false);
  const [playingClipId, setPlayingClipId] = useState<string | null>(null);

  const addNewClip = (initialText = '', initialTitle = '') => {
    const nextIdx = clips.length + 1;
    const newClip: TtsAudioClip = {
      id: `tts-${blockKey}-${Date.now().toString(36)}-${nextIdx}`,
      section: blockKey,
      title: initialTitle || `Áudio ${nextIdx} — ${blockTitle}`,
      text: initialText,
      accent: 'en-US',
      voiceGender: 'auto',
      rate: 0.95,
    };
    onChangeClips([...clips, newClip]);
    setOpenPanel('tts');
  };

  const updateClip = (id: string, patch: Partial<TtsAudioClip>) => {
    onChangeClips(clips.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const removeClip = (id: string) => {
    if (playingClipId === id) {
      stopSpeech();
      setPlayingClipId(null);
    }
    onChangeClips(clips.filter((c) => c.id !== id));
  };

  const moveClip = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= clips.length) return;
    const copy = [...clips];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    onChangeClips(copy);
  };

  const handleTestClip = (clip: TtsAudioClip) => {
    if (playingClipId === clip.id) {
      stopSpeech();
      setPlayingClipId(null);
      return;
    }
    if (!clip.text.trim()) return;
    setPlayingClipId(clip.id);
    speakEnglish(clip.text, {
      accent: clip.accent || 'en-US',
      rate: clip.rate ?? 0.95,
      voiceGender: clip.voiceGender || 'auto',
      onEnd: () => setPlayingClipId(null),
    });
  };

  const insertTtsShortcodeIntoHtml = (accent: 'en-US' | 'en-GB') => {
    const sampleEn = (suggestedText || '').split(/\r?\n/)[0]?.trim().slice(0, 140) || 'Good morning! How are you today?';
    const label = accent === 'en-GB' ? 'Ouvir em Inglês (UK)' : 'Ouvir em Inglês (US)';
    const snippet = `[tts text="${sampleEn.replace(/"/g, "'")}" accent="${accent}" rate="0.95" label="${label}"]`;
    onChangeHtml(blockHtml ? `${blockHtml}\n<p>${snippet}</p>` : `<p>${snippet}</p>`);
    setOpenPanel('html');
  };

  return (
    <div className="mt-3 pt-3 border-t border-indigo-400/20 space-y-3">
      {/* Compact toggle toolbar inside each modular block */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOpenPanel((p) => (p === 'tts' ? 'none' : 'tts'))}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 border transition cursor-pointer ${
              openPanel === 'tts' || clips.length > 0
                ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                : 'bg-[#080A26] border-indigo-400/25 text-indigo-200 hover:border-sky-400/40'
            }`}
          >
            <Headphones className="w-3.5 h-3.5" />
            <span>Áudios TTS Inglês ({clips.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setOpenPanel((p) => (p === 'html' ? 'none' : 'html'))}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 border transition cursor-pointer ${
              openPanel === 'html' || blockHtml.trim()
                ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                : 'bg-[#080A26] border-indigo-400/25 text-indigo-200 hover:border-amber-400/40'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>HTML deste Bloco {blockHtml.trim() ? '• Ativo' : '(Opcional)'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => addNewClip()}
          className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          <span>+ Áudio TTS</span>
        </button>
      </div>

      {/* UNLIMITED NATIVE ENGLISH TTS AUDIO STUDIO */}
      {openPanel === 'tts' && (
        <div className="rounded-xl bg-[#070B24] border border-sky-400/30 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-sky-200 flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-sky-400" />
                <span>Estúdio de Áudios TTS Nativos em Inglês — Bloco {blockTitle}</span>
              </div>
              <p className="text-[11px] text-indigo-300/80">
                Crie quantos áudios quiser. Diálogos com &quot;Ana: ... Lucas: ...&quot; alternam automaticamente entre voz feminina e masculina.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {suggestedText && suggestedText.trim() && (
                <button
                  type="button"
                  onClick={() => addNewClip(suggestedText.trim(), `Áudio do Bloco ${blockTitle}`)}
                  className="px-2.5 py-1.5 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/40 text-violet-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Gerar do Texto deste Bloco</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => addNewClip()}
                className="px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#051226] text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Novo Áudio TTS</span>
              </button>
            </div>
          </div>

          {clips.length === 0 ? (
            <div className="rounded-lg border border-dashed border-sky-400/25 p-3 text-center text-[11px] text-indigo-300/80">
              Nenhum áudio TTS neste bloco ainda. Clique em <strong>&quot;Novo Áudio TTS&quot;</strong> acima para criar quantos áudios nativos em inglês desejar.
            </div>
          ) : (
            <div className="space-y-2.5">
              {clips.map((clip, idx) => {
                const isPlaying = playingClipId === clip.id;
                return (
                  <div
                    key={clip.id}
                    className="rounded-xl bg-[#0D1236] border border-indigo-400/25 p-3 space-y-2.5"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                      <div className="md:col-span-5">
                        <input
                          type="text"
                          value={clip.title}
                          onChange={(e) => updateClip(clip.id, { title: e.target.value })}
                          placeholder="Título do áudio (ex: Diálogo 1 - Lento)"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <select
                          value={clip.accent}
                          onChange={(e) =>
                            updateClip(clip.id, { accent: e.target.value === 'en-GB' ? 'en-GB' : 'en-US' })
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                        >
                          <option value="en-US">🇺🇸 US (en-US)</option>
                          <option value="en-GB">🇬🇧 UK (en-GB)</option>
                        </select>
                      </div>
                      <div className="md:col-span-2">
                        <select
                          value={clip.voiceGender || 'auto'}
                          onChange={(e) =>
                            updateClip(clip.id, {
                              voiceGender:
                                e.target.value === 'female' || e.target.value === 'male'
                                  ? e.target.value
                                  : 'auto',
                            })
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                        >
                          <option value="auto">Auto / Diálogo</option>
                          <option value="female">Voz Feminina</option>
                          <option value="male">Voz Masculina</option>
                        </select>
                      </div>
                      <div className="md:col-span-1">
                        <select
                          value={String(clip.rate ?? 0.95)}
                          onChange={(e) => updateClip(clip.id, { rate: Number(e.target.value) || 0.95 })}
                          className="w-full px-1.5 py-1.5 rounded-lg bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                          title="Velocidade padrão"
                        >
                          <option value="0.75">0.75x</option>
                          <option value="0.85">0.85x</option>
                          <option value="0.95">0.95x</option>
                          <option value="1">1.0x</option>
                          <option value="1.15">1.15x</option>
                        </select>
                      </div>
                      <div className="md:col-span-2 flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => handleTestClip(clip)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                            isPlaying
                              ? 'bg-rose-500 text-white'
                              : 'bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-sky-200'
                          }`}
                          title="Testar áudio agora"
                        >
                          {isPlaying ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                          <span>{isPlaying ? 'Parar' : 'Testar'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => moveClip(idx, -1)}
                          disabled={idx === 0}
                          className="p-1.5 rounded-lg bg-[#080A26] border border-indigo-400/25 text-indigo-200 disabled:opacity-35 cursor-pointer"
                          title="Subir áudio"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveClip(idx, 1)}
                          disabled={idx === clips.length - 1}
                          className="p-1.5 rounded-lg bg-[#080A26] border border-indigo-400/25 text-indigo-200 disabled:opacity-35 cursor-pointer"
                          title="Descer áudio"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeClip(clip.id)}
                          className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-200 cursor-pointer"
                          title="Remover áudio"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <textarea
                      rows={2}
                      value={clip.text}
                      onChange={(e) => updateClip(clip.id, { text: e.target.value })}
                      placeholder="Digite o texto ou diálogo em inglês que será falado com voz nativa... Ex: Receptionist: Hello! What is your name? Ana: My name is Ana."
                      className="w-full px-2.5 py-2 rounded-lg bg-[#080A26] border border-indigo-400/30 text-xs text-sky-100"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* PER-BLOCK OPTIONAL HTML + INTERACTIVE TTS SHORTCODES */}
      {openPanel === 'html' && (
        <div className="rounded-xl bg-[#070B24] border border-amber-400/30 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-amber-400" />
                <span>HTML Personalizado do Bloco {blockTitle} (com Áudios TTS embutidos)</span>
              </div>
              <p className="text-[11px] text-indigo-300/80">
                Use HTML (tabelas, listas, imagens, destaques) e adicione quantos botões de áudio quiser com{' '}
                <code className="text-sky-300">[tts text=&quot;Frase em inglês&quot; accent=&quot;en-US&quot; label=&quot;Ouvir&quot;]</code>.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => insertTtsShortcodeIntoHtml('en-US')}
                className="px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 text-[11px] font-bold cursor-pointer"
              >
                + Botão TTS (US)
              </button>
              <button
                type="button"
                onClick={() => insertTtsShortcodeIntoHtml('en-GB')}
                className="px-2.5 py-1 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/40 text-violet-200 text-[11px] font-bold cursor-pointer"
              >
                + Botão TTS (UK)
              </button>
              <button
                type="button"
                onClick={() => setPreviewHtml((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                  previewHtml
                    ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                    : 'bg-[#0D1236] border-indigo-400/30 text-indigo-200'
                }`}
              >
                <Eye className="w-3 h-3" />
                <span>{previewHtml ? 'Ocultar Prévia' : 'Prévia + Testar TTS'}</span>
              </button>
            </div>
          </div>

          <textarea
            rows={4}
            value={blockHtml}
            onChange={(e) => onChangeHtml(e.target.value)}
            placeholder={`<h3>Material Extra (${blockTitle})</h3>\n<p>Clique para ouvir: [tts text="Hello! Nice to meet you." accent="en-US" label="Ouvir frase"]</p>`}
            className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 font-mono text-xs text-amber-100"
          />

          {previewHtml && blockHtml.trim() && (
            <div className="rounded-xl bg-[#0D1036] border border-cyan-400/30 p-3.5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-300 mb-2">
                Pré-visualização ao vivo (clique nos botões 🔊 para ouvir)
              </div>
              <RichLessonHtml html={blockHtml} />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
