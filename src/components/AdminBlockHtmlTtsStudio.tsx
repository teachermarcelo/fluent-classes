import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Code2,
  ExternalLink,
  Eye,
  FileText,
  Gamepad2,
  Headphones,
  Link2,
  Music,
  Play,
  Plus,
  Sparkles,
  Square,
  Trash2,
  Type,
  Video,
  Volume2,
} from 'lucide-react';
import type { LessonSectionKey, TtsAudioClip } from '../types/lms';
import {
  extractBlockLinksFromHtml,
  inferBlockLinkType,
  isSafeHttpUrl,
  mergeBlockHtmlAndLinks,
  type BlockLinkItem,
  type BlockLinkType,
} from '../utils/mediaSanitizer';
import { speakEnglish, stopSpeech } from '../utils/speech';
import { RichLessonHtml } from './RichLessonHtml';
import { RichTextVisualEditor } from './RichTextVisualEditor';

interface AdminBlockHtmlTtsStudioProps {
  blockKey: LessonSectionKey;
  blockTitle: string;
  blockHtml: string;
  clips: TtsAudioClip[];
  suggestedText?: string;
  onChangeHtml: (nextHtml: string) => void;
  onChangeClips: (nextClips: TtsAudioClip[]) => void;
}

const LINK_TYPE_OPTIONS: { value: BlockLinkType; label: string }[] = [
  { value: 'link', label: 'Link / Site' },
  { value: 'pdf', label: 'PDF / Apostila' },
  { value: 'video', label: 'Vídeo / YouTube' },
  { value: 'audio', label: 'Áudio / Podcast' },
  { value: 'exercise', label: 'Exercício / Quiz' },
];

export const AdminBlockHtmlTtsStudio: React.FC<AdminBlockHtmlTtsStudioProps> = ({
  blockKey,
  blockTitle,
  blockHtml,
  clips,
  suggestedText,
  onChangeHtml,
  onChangeClips,
}) => {
  const { bodyHtml, links } = useMemo(() => extractBlockLinksFromHtml(blockHtml), [blockHtml]);

  const [openPanel, setOpenPanel] = useState<'none' | 'text' | 'links' | 'tts' | 'html'>(() => {
    if (bodyHtml.trim()) return 'text';
    if (links.length > 0) return 'links';
    if (clips.length > 0) return 'tts';
    return 'none';
  });
  const [previewOpen, setPreviewOpen] = useState(false);
  const [playingClipId, setPlayingClipId] = useState<string | null>(null);

  // Multi-link builder state
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [newLinkType, setNewLinkType] = useState<BlockLinkType>('link');
  const [bulkLinksOpen, setBulkLinksOpen] = useState(false);
  const [bulkLinksInput, setBulkLinksInput] = useState('');
  const [linkError, setLinkError] = useState('');

  const updateBodyHtml = (nextBody: string) => {
    onChangeHtml(mergeBlockHtmlAndLinks(nextBody, links));
  };

  const updateLinks = (nextLinks: BlockLinkItem[]) => {
    onChangeHtml(mergeBlockHtmlAndLinks(bodyHtml, nextLinks));
  };

  const handleAddSingleLink = () => {
    const url = newLinkUrl.trim();
    if (!isSafeHttpUrl(url)) {
      setLinkError('Informe uma URL válida começando com https:// ou http://');
      return;
    }
    const label = newLinkLabel.trim() || url.replace(/^https?:\/\/(www\.)?/i, '').slice(0, 56);
    const resolvedType = newLinkType === 'link' ? inferBlockLinkType(url, label) : newLinkType;
    const item: BlockLinkItem = {
      id: `lnk-${blockKey}-${Date.now().toString(36)}-${links.length + 1}`,
      label,
      url,
      type: resolvedType,
    };
    updateLinks([...links, item]);
    setNewLinkLabel('');
    setNewLinkUrl('');
    setNewLinkType('link');
    setLinkError('');
  };

  const handleAddBulkLinks = () => {
    const rawLines = bulkLinksInput
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (rawLines.length === 0) return;

    const parsed: BlockLinkItem[] = [];
    for (let i = 0; i < rawLines.length; i++) {
      const line = rawLines[i];
      let label = '';
      let url = '';
      if (line.includes('|')) {
        const [left, ...rest] = line.split('|');
        label = left.trim();
        url = rest.join('|').trim();
      } else {
        const urlMatch = line.match(/https?:\/\/\S+/i);
        if (urlMatch) {
          url = urlMatch[0].trim();
          label = line.replace(urlMatch[0], '').replace(/^[-–—:•\s]+|[-–—:\s]+$/g, '').trim();
        }
      }
      if (!isSafeHttpUrl(url)) continue;
      const finalLabel = label || url.replace(/^https?:\/\/(www\.)?/i, '').slice(0, 56);
      parsed.push({
        id: `lnk-${blockKey}-bulk-${Date.now().toString(36)}-${i}`,
        label: finalLabel,
        url,
        type: inferBlockLinkType(url, finalLabel),
      });
    }

    if (parsed.length === 0) {
      setLinkError('Nenhum link válido encontrado. Use links com https:// (opcional: Título | https://...).');
      return;
    }

    updateLinks([...links, ...parsed]);
    setBulkLinksInput('');
    setBulkLinksOpen(false);
    setLinkError('');
  };

  const updateLinkItem = (idx: number, patch: Partial<BlockLinkItem>) => {
    const copy = links.map((l, i) => (i === idx ? { ...l, ...patch } : l));
    updateLinks(copy);
  };

  const moveLinkItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= links.length) return;
    const copy = [...links];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    updateLinks(copy);
  };

  const removeLinkItem = (idx: number) => {
    updateLinks(links.filter((_, i) => i !== idx));
  };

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
    const sampleEn =
      (suggestedText || '').split(/\r?\n/)[0]?.trim().slice(0, 140) || 'Good morning! How are you today?';
    const label = accent === 'en-GB' ? 'Ouvir em Inglês (UK)' : 'Ouvir em Inglês (US)';
    const snippet = `[tts text="${sampleEn.replace(/"/g, "'")}" accent="${accent}" rate="0.95" label="${label}"]`;
    updateBodyHtml(bodyHtml ? `${bodyHtml}\n<p>${snippet}</p>` : `<p>${snippet}</p>`);
    setOpenPanel('html');
  };

  const renderLinkTypeIcon = (type: BlockLinkType) => {
    if (type === 'pdf') return <FileText className="w-3.5 h-3.5 text-rose-300" />;
    if (type === 'video') return <Video className="w-3.5 h-3.5 text-sky-300" />;
    if (type === 'audio') return <Music className="w-3.5 h-3.5 text-emerald-300" />;
    if (type === 'exercise') return <Gamepad2 className="w-3.5 h-3.5 text-amber-300" />;
    return <Link2 className="w-3.5 h-3.5 text-violet-300" />;
  };

  return (
    <div className="mt-3 pt-3 border-t border-indigo-400/20 space-y-3">
      {/* Compact 4-Tool Studio Bar inside EVERY modular block */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOpenPanel((p) => (p === 'text' ? 'none' : 'text'))}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 border transition cursor-pointer whitespace-nowrap ${
              openPanel === 'text' || bodyHtml.trim()
                ? 'bg-fuchsia-500/20 border-fuchsia-400/50 text-fuchsia-100'
                : 'bg-[#080A26] border-indigo-400/25 text-indigo-200 hover:border-fuchsia-400/45'
            }`}
          >
            <Type className="w-3.5 h-3.5" />
            <span>Texto Formatado {bodyHtml.trim() ? '· Ativo' : ''}</span>
          </button>

          <button
            type="button"
            onClick={() => setOpenPanel((p) => (p === 'links' ? 'none' : 'links'))}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 border transition cursor-pointer whitespace-nowrap ${
              openPanel === 'links' || links.length > 0
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                : 'bg-[#080A26] border-indigo-400/25 text-indigo-200 hover:border-emerald-400/45'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Múltiplos Links ({links.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setOpenPanel((p) => (p === 'tts' ? 'none' : 'tts'))}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 border transition cursor-pointer whitespace-nowrap ${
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
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 border transition cursor-pointer whitespace-nowrap ${
              openPanel === 'html'
                ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                : 'bg-[#080A26] border-indigo-400/25 text-indigo-200 hover:border-amber-400/40'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Código HTML</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {blockHtml.trim() && (
            <button
              type="button"
              onClick={() => setPreviewOpen((v) => !v)}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                previewOpen
                  ? 'bg-cyan-500/25 border-cyan-400/50 text-cyan-100'
                  : 'bg-[#080A26] border-indigo-400/25 text-indigo-200 hover:border-cyan-400/40'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>{previewOpen ? 'Fechar Prévia' : 'Ver Prévia'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => addNewClip()}
            className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3 h-3" />
            <span>Áudio TTS</span>
          </button>
        </div>
      </div>

      {/* 1. VISUAL RICH TEXT EDITOR (Colors, Bold, FORTE, Sizes, Copy/Paste Lesson Text) */}
      {openPanel === 'text' && (
        <div className="rounded-xl bg-[#070B24] border border-fuchsia-400/30 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-fuchsia-200 flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 text-fuchsia-400" />
                <span>Editor Visual de Texto — Bloco {blockTitle}</span>
              </div>
              <p className="text-[11px] text-indigo-300/80">
                Cole textos prontos de outras aulas ou digite aqui usando negrito, <strong className="text-amber-200">FORTE</strong>, cores, marca-texto, listas, caixas de dica e links.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpenPanel('html')}
              className="px-2.5 py-1 rounded-lg bg-[#0D1236] hover:bg-[#171E54] border border-indigo-400/30 text-[11px] font-semibold text-amber-200 cursor-pointer"
            >
              Alternar para HTML
            </button>
          </div>

          <RichTextVisualEditor
            value={bodyHtml}
            onChange={updateBodyHtml}
            suggestedEnglishSample={suggestedText}
            placeholder={`Cole aqui o texto da aula para o bloco ${blockTitle} (Ctrl+V mantém negrito, cores e listas) ou comece a digitar...`}
          />
        </div>
      )}

      {/* 2. MULTIPLE LINKS BUILDER (Optional — Unlimited links per block + Bulk Paste!) */}
      {openPanel === 'links' && (
        <div className="rounded-xl bg-[#070B24] border border-emerald-400/30 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-emerald-200 flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Múltiplos Links do Bloco {blockTitle} (Opcional)</span>
              </div>
              <p className="text-[11px] text-indigo-300/80">
                Adicione quantos links extras quiser (PDF, YouTube, Google Drive, Wordwall, Kahoot, Áudio, Sites) — todos aparecem como cartões clicáveis para o aluno.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setBulkLinksOpen((v) => !v);
                setLinkError('');
              }}
              className="px-2.5 py-1.5 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/40 text-violet-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              <span>{bulkLinksOpen ? 'Fechar Colagem em Massa' : 'Colar Vários Links'}</span>
            </button>
          </div>

          {/* Add Single Link Row */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
            <div className="md:col-span-4">
              <input
                type="text"
                value={newLinkLabel}
                onChange={(e) => setNewLinkLabel(e.target.value)}
                placeholder="Título (ex: Apostila PDF da Lição)"
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#080A26] border border-indigo-400/30 text-xs text-white"
              />
            </div>
            <div className="md:col-span-4">
              <input
                type="url"
                value={newLinkUrl}
                onChange={(e) => {
                  setNewLinkUrl(e.target.value);
                  setLinkError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSingleLink();
                  }
                }}
                placeholder="https://..."
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#080A26] border border-indigo-400/30 text-xs text-white"
              />
            </div>
            <div className="md:col-span-2">
              <select
                value={newLinkType}
                onChange={(e) => setNewLinkType(e.target.value as BlockLinkType)}
                className="w-full px-2 py-1.5 rounded-lg bg-[#080A26] border border-indigo-400/30 text-xs text-white"
              >
                {LINK_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <button
                type="button"
                onClick={handleAddSingleLink}
                className="w-full px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#051226] text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar</span>
              </button>
            </div>
          </div>

          {/* Optional Bulk Paste Multiple Links */}
          {bulkLinksOpen && (
            <div className="rounded-xl bg-[#0D1236] border border-violet-400/30 p-3 space-y-2">
              <label className="block text-[11px] font-semibold text-violet-200">
                Cole vários links (1 por linha — aceita &quot;Título | https://...&quot; ou apenas &quot;https://...&quot;):
              </label>
              <textarea
                rows={4}
                value={bulkLinksInput}
                onChange={(e) => setBulkLinksInput(e.target.value)}
                placeholder={`Apostila em PDF | https://exemplo.com/guia.pdf\nVídeo Extra de Pronúncia | https://youtu.be/abc123\nhttps://wordwall.net/resource/12345`}
                className="w-full px-2.5 py-2 rounded-lg bg-[#080A26] border border-indigo-400/30 font-mono text-xs text-violet-100"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAddBulkLinks}
                  className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Importar Todos os Links</span>
                </button>
              </div>
            </div>
          )}

          {linkError && <div className="text-[11px] font-semibold text-rose-300">{linkError}</div>}

          {/* Added Links List */}
          {links.length === 0 ? (
            <div className="rounded-lg border border-dashed border-emerald-400/25 p-3 text-center text-[11px] text-indigo-300/80">
              Nenhum link extra neste bloco ainda (opcional). Adicione acima ou cole vários links de uma vez.
            </div>
          ) : (
            <div className="space-y-2">
              {links.map((item, idx) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-[#0D1236] border border-indigo-400/25 p-2.5 grid grid-cols-1 md:grid-cols-12 gap-2 items-center"
                >
                  <div className="md:col-span-4 flex items-center gap-2">
                    <span className="shrink-0">{renderLinkTypeIcon(item.type)}</span>
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) => updateLinkItem(idx, { label: e.target.value })}
                      className="w-full px-2 py-1 rounded-lg bg-[#080A26] border border-indigo-400/25 text-xs text-white"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <input
                      type="url"
                      value={item.url}
                      onChange={(e) => updateLinkItem(idx, { url: e.target.value })}
                      className="w-full px-2 py-1 rounded-lg bg-[#080A26] border border-indigo-400/25 text-xs text-sky-200"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <select
                      value={item.type}
                      onChange={(e) => updateLinkItem(idx, { type: e.target.value as BlockLinkType })}
                      className="w-full px-2 py-1 rounded-lg bg-[#080A26] border border-indigo-400/25 text-xs text-white"
                    >
                      {LINK_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-2 flex items-center justify-end gap-1">
                    {isSafeHttpUrl(item.url) && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-200"
                        title="Testar link em nova aba"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => moveLinkItem(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg bg-[#080A26] border border-indigo-400/25 text-indigo-200 disabled:opacity-35 cursor-pointer"
                      title="Subir link"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveLinkItem(idx, 1)}
                      disabled={idx === links.length - 1}
                      className="p-1.5 rounded-lg bg-[#080A26] border border-indigo-400/25 text-indigo-200 disabled:opacity-35 cursor-pointer"
                      title="Descer link"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeLinkItem(idx)}
                      className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-200 cursor-pointer"
                      title="Remover link"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. UNLIMITED NATIVE ENGLISH TTS AUDIO STUDIO */}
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
                          <option value="en-US">US (en-US)</option>
                          <option value="en-GB">UK (en-GB)</option>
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

      {/* 4. ADVANCED RAW HTML + INTERACTIVE TTS SHORTCODES */}
      {openPanel === 'html' && (
        <div className="rounded-xl bg-[#070B24] border border-amber-400/30 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-amber-400" />
                <span>Código HTML do Bloco {blockTitle} (sincronizado com o Editor Visual)</span>
              </div>
              <p className="text-[11px] text-indigo-300/80">
                Cole HTML pronto (tabelas, listas, cores, destaques) e adicione botões TTS com{' '}
                <code className="text-sky-300">[tts text=&quot;Frase em inglês&quot; accent=&quot;en-US&quot; label=&quot;Ouvir&quot;]</code>.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setOpenPanel('text')}
                className="px-2.5 py-1 rounded-lg bg-fuchsia-500/20 hover:bg-fuchsia-500/30 border border-fuchsia-400/40 text-fuchsia-200 text-[11px] font-bold cursor-pointer"
              >
                Abrir Editor Visual
              </button>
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
            </div>
          </div>

          <textarea
            rows={5}
            value={bodyHtml}
            onChange={(e) => updateBodyHtml(e.target.value)}
            placeholder={`<h3>Material Extra (${blockTitle})</h3>\n<p>Clique para ouvir: [tts text="Hello! Nice to meet you." accent="en-US" label="Ouvir frase"]</p>`}
            className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 font-mono text-xs text-amber-100"
          />
        </div>
      )}

      {/* LIVE PREVIEW (Shows Formatted Text + Callouts + Clickable Links + TTS Audio Buttons) */}
      {previewOpen && blockHtml.trim() && (
        <div className="rounded-xl bg-[#0D1036] border border-cyan-400/30 p-3.5">
          <div className="text-[11px] font-semibold text-cyan-300 mb-2">
            Pré-visualização ao vivo do bloco {blockTitle} (links e áudios interativos)
          </div>
          <RichLessonHtml html={blockHtml} />
        </div>
      )}
    </div>
  );
};
