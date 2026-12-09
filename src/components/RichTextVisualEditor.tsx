import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  BookOpen,
  Check,
  ClipboardPaste,
  Copy,
  Eraser,
  Heading2,
  Heading3,
  Highlighter,
  Italic,
  Lightbulb,
  Link2,
  List,
  ListOrdered,
  Palette,
  Redo2,
  Strikethrough,
  TriangleAlert,
  Type,
  Underline,
  Undo2,
  Volume2,
  X,
} from 'lucide-react';
import { cleanPastedLessonHtml, isSafeHttpUrl, sanitizeLessonHtml } from '../utils/mediaSanitizer';

interface RichTextVisualEditorProps {
  value: string;
  onChange: (nextHtml: string) => void;
  placeholder?: string;
  minHeightClass?: string;
  suggestedEnglishSample?: string;
}

const TEXT_COLOR_SWATCHES = [
  { label: 'Padrão', value: '' },
  { label: 'Azul Celeste', value: '#38bdf8' },
  { label: 'Azul Royal', value: '#2563eb' },
  { label: 'Esmeralda', value: '#10b981' },
  { label: 'Dourado', value: '#f59e0b' },
  { label: 'Coral / Vermelho', value: '#ef4444' },
  { label: 'Violeta', value: '#a855f7' },
  { label: 'Rosa', value: '#ec4899' },
  { label: 'Branco', value: '#ffffff' },
  { label: 'Grafite', value: '#334155' },
];

const HIGHLIGHT_SWATCHES = [
  { label: 'Sem marca-texto', value: 'transparent', chip: 'bg-transparent border-dashed border-indigo-300/60' },
  { label: 'Amarelo', value: 'rgba(250, 204, 21, 0.35)', chip: 'bg-yellow-300' },
  { label: 'Azul Claro', value: 'rgba(56, 189, 248, 0.30)', chip: 'bg-sky-400' },
  { label: 'Verde', value: 'rgba(16, 185, 129, 0.30)', chip: 'bg-emerald-400' },
  { label: 'Rosa', value: 'rgba(244, 63, 94, 0.28)', chip: 'bg-rose-400' },
  { label: 'Violeta', value: 'rgba(168, 85, 247, 0.30)', chip: 'bg-violet-400' },
];

const FONT_SIZE_OPTIONS = [
  { label: 'Pequeno', value: '13px' },
  { label: 'Normal', value: '15px' },
  { label: 'Médio', value: '18px' },
  { label: 'Grande', value: '22px' },
  { label: 'Destaque', value: '26px' },
];

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function plainTextToParagraphHtml(plain: string): string {
  const normalized = plain.replace(/\r\n?/g, '\n').trim();
  if (!normalized) return '';
  return normalized
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeHtmlText(block).replace(/\n/g, '<br />')}</p>`)
    .join('');
}

export const RichTextVisualEditor: React.FC<RichTextVisualEditorProps> = ({
  value,
  onChange,
  placeholder = 'Cole aqui o texto da sua aula ou digite livremente. Selecione trechos para aplicar cores, negrito, forte, tamanho, listas, caixas de dica e links...',
  minHeightClass = 'min-h-[170px]',
  suggestedEnglishSample,
}) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const lastEmittedRef = useRef<string>(value || '');
  const savedRangeRef = useRef<Range | null>(null);

  const [openMenu, setOpenMenu] = useState<'none' | 'color' | 'highlight' | 'size' | 'link'>('none');
  const [linkLabel, setLinkLabel] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkError, setLinkError] = useState('');
  const [statusToast, setStatusToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setStatusToast(msg);
    window.setTimeout(() => {
      setStatusToast((cur) => (cur === msg ? null : cur));
    }, 2400);
  };

  // Sync external prop changes without disrupting user typing cursor
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const incoming = value || '';
    if (incoming !== lastEmittedRef.current) {
      const safe = sanitizeLessonHtml(incoming);
      el.innerHTML = safe;
      lastEmittedRef.current = incoming;
    }
  }, [value]);

  // Initial mount hydration
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    el.innerHTML = sanitizeLessonHtml(value || '');
    lastEmittedRef.current = value || '';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const raw = el.innerHTML;
    const isEffectivelyEmpty =
      !el.textContent?.trim() && !el.querySelector('img, hr, table, audio, video, button, a');
    const next = isEffectivelyEmpty ? '' : sanitizeLessonHtml(raw);
    lastEmittedRef.current = next;
    onChange(next);
  };

  const captureSelection = () => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !editorRef.current) return;
    const range = sel.getRangeAt(0);
    if (editorRef.current.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  };

  const restoreSelection = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (sel && savedRangeRef.current) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  };

  const runExec = (command: string, commandValue?: string) => {
    restoreSelection();
    try {
      document.execCommand('styleWithCSS', false, 'true');
    } catch {
      // Ignore if unsupported
    }
    document.execCommand(command, false, commandValue);
    captureSelection();
    emitChange();
  };

  const wrapSelectionWithStyle = (styleString: string, className?: string) => {
    restoreSelection();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !editorRef.current) return;
    const range = sel.getRangeAt(0);
    if (!editorRef.current.contains(range.commonAncestorContainer)) return;

    const selectedText = range.toString();
    if (!selectedText) {
      showToast('Selecione um trecho do texto primeiro.');
      return;
    }

    const span = document.createElement('span');
    if (styleString) span.setAttribute('style', styleString);
    if (className) span.className = className;

    try {
      const fragment = range.extractContents();
      span.appendChild(fragment);
      range.insertNode(span);
      const newRange = document.createRange();
      newRange.selectNodeContents(span);
      sel.removeAllRanges();
      sel.addRange(newRange);
      savedRangeRef.current = newRange.cloneRange();
    } catch {
      const safeHtml = `<span${className ? ` class="${className}"` : ''}${styleString ? ` style="${styleString}"` : ''}>${escapeHtmlText(selectedText)}</span>`;
      document.execCommand('insertHTML', false, safeHtml);
    }
    emitChange();
  };

  const applyExtraStrong = () => {
    wrapSelectionWithStyle('font-weight: 900; font-size: 1.06em', 'fi-strong-extra');
  };

  const applyTextColor = (colorHex: string) => {
    if (!colorHex) {
      runExec('removeFormat');
    } else {
      wrapSelectionWithStyle(`color: ${colorHex}`);
    }
    setOpenMenu('none');
  };

  const applyHighlightColor = (bgColor: string) => {
    if (bgColor === 'transparent') {
      wrapSelectionWithStyle('background-color: transparent');
    } else {
      wrapSelectionWithStyle(`background-color: ${bgColor}`, 'fi-highlight');
    }
    setOpenMenu('none');
  };

  const applyFontSize = (sizePx: string) => {
    wrapSelectionWithStyle(`font-size: ${sizePx}`);
    setOpenMenu('none');
  };

  const insertHtmlSnippet = (snippetHtml: string) => {
    restoreSelection();
    const el = editorRef.current;
    if (!el) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !el.contains(sel.anchorNode)) {
      el.innerHTML = `${el.innerHTML}${snippetHtml}`;
    } else {
      document.execCommand('insertHTML', false, snippetHtml);
    }
    emitChange();
  };

  const insertCalloutBox = (kind: 'tip' | 'warn' | 'grammar') => {
    const selText = window.getSelection()?.toString().trim() || '';
    const map = {
      tip: {
        cls: 'fi-callout-tip',
        heading: 'Dica Prática:',
        body: selText || 'Escreva aqui uma dica importante para o aluno praticar em voz alta.',
      },
      warn: {
        cls: 'fi-callout-warn',
        heading: 'Atenção / Erro Comum:',
        body: selText || 'Destaque aqui o erro que o aluno deve evitar nesta lição.',
      },
      grammar: {
        cls: 'fi-callout-grammar',
        heading: 'Regra / Estrutura:',
        body: selText || 'Subject + Verb + Complement',
      },
    }[kind];

    insertHtmlSnippet(
      `<div class="${map.cls}" data-callout="${kind}"><p><strong>${map.heading}</strong> ${escapeHtmlText(map.body)}</p></div><p><br /></p>`
    );
  };

  const insertTtsFromSelection = (accent: 'en-US' | 'en-GB') => {
    restoreSelection();
    const selText = window.getSelection()?.toString().trim() || '';
    const phrase =
      selText ||
      (suggestedEnglishSample || '').split(/\r?\n/)[0]?.trim().slice(0, 140) ||
      'Good morning! How are you today?';
    const label = accent === 'en-GB' ? 'Ouvir (UK)' : 'Ouvir (US)';
    const safePhrase = escapeHtmlText(phrase);
    const snippet = selText
      ? `<strong>${safePhrase}</strong> <button type="button" class="fi-tts-inline-btn" data-tts="${safePhrase}" data-accent="${accent}" data-rate="0.95" data-voice="auto">🔊 ${label}</button> `
      : `<p><strong>${safePhrase}</strong> <button type="button" class="fi-tts-inline-btn" data-tts="${safePhrase}" data-accent="${accent}" data-rate="0.95" data-voice="auto">🔊 ${label}</button></p>`;
    insertHtmlSnippet(snippet);
  };

  const openInlineLinkForm = () => {
    captureSelection();
    const selectedText = window.getSelection()?.toString().trim() || '';
    setLinkLabel(selectedText);
    setLinkUrl('');
    setLinkError('');
    setOpenMenu((cur) => (cur === 'link' ? 'none' : 'link'));
  };

  const handleConfirmInlineLink = () => {
    const cleanUrl = linkUrl.trim();
    if (!isSafeHttpUrl(cleanUrl)) {
      setLinkError('Digite um link válido começando com https:// ou http://');
      return;
    }
    const label = linkLabel.trim() || cleanUrl.replace(/^https?:\/\/(www\.)?/i, '').slice(0, 48);
    const anchorHtml = `<a href="${escapeHtmlText(cleanUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtmlText(label)}</a> `;
    insertHtmlSnippet(anchorHtml);
    setLinkLabel('');
    setLinkUrl('');
    setLinkError('');
    setOpenMenu('none');
    showToast('Link inserido no texto!');
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const clipboardHtml = e.clipboardData.getData('text/html');
    const clipboardText = e.clipboardData.getData('text/plain');

    if (clipboardHtml && clipboardHtml.trim()) {
      const cleaned = cleanPastedLessonHtml(clipboardHtml);
      if (cleaned) {
        document.execCommand('insertHTML', false, cleaned);
        emitChange();
        showToast('Texto colado preservando a formatação!');
        return;
      }
    }

    if (clipboardText) {
      const htmlParagraphs = plainTextToParagraphHtml(clipboardText);
      if (htmlParagraphs) {
        document.execCommand('insertHTML', false, htmlParagraphs);
        emitChange();
        showToast('Texto da aula colado!');
      }
    }
  };

  const handleSmartPasteButton = async () => {
    try {
      if (navigator.clipboard?.read) {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          if (item.types.includes('text/html')) {
            const blob = await item.getType('text/html');
            const htmlText = await blob.text();
            const cleaned = cleanPastedLessonHtml(htmlText);
            if (cleaned) {
              insertHtmlSnippet(cleaned);
              showToast('Texto colado com formatação preservada!');
              return;
            }
          }
          if (item.types.includes('text/plain')) {
            const blob = await item.getType('text/plain');
            const plain = await blob.text();
            const htmlParagraphs = plainTextToParagraphHtml(plain);
            if (htmlParagraphs) {
              insertHtmlSnippet(htmlParagraphs);
              showToast('Texto colado da área de transferência!');
              return;
            }
          }
        }
      } else if (navigator.clipboard?.readText) {
        const plain = await navigator.clipboard.readText();
        if (plain.trim()) {
          insertHtmlSnippet(plainTextToParagraphHtml(plain));
          showToast('Texto colado da área de transferência!');
          return;
        }
      }
      showToast('Use Ctrl+V (ou Cmd+V) direto dentro da caixa de texto.');
    } catch {
      editorRef.current?.focus();
      showToast('Clique na área de texto e aperte Ctrl+V (ou Cmd+V) para colar.');
    }
  };

  const handleCopyPlainOrHtml = async () => {
    const el = editorRef.current;
    if (!el || !el.textContent?.trim()) {
      showToast('Nada para copiar neste bloco ainda.');
      return;
    }
    try {
      await navigator.clipboard.writeText(el.innerText);
      showToast('Texto do bloco copiado!');
    } catch {
      showToast('Selecione o texto e aperte Ctrl+C para copiar.');
    }
  };

  const toolbarBtnClass =
    'px-2 py-1.5 rounded-lg bg-[#111642] hover:bg-violet-600/35 border border-indigo-400/25 hover:border-violet-400/50 text-indigo-100 hover:text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0 whitespace-nowrap';

  return (
    <div className="rounded-xl bg-[#080B27] border border-indigo-400/30 overflow-hidden">
      {/* Row 1: Primary Text Formatting Toolbar */}
      <div className="px-2.5 py-2 bg-[#0D1138] border-b border-indigo-400/20 flex flex-wrap items-center gap-1.5">
        {/* Bold / Extra Strong / Italic / Underline / Strike */}
        <div className="flex items-center gap-1 pr-1.5 border-r border-indigo-400/20">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExec('bold')}
            title="Negrito (Ctrl+B)"
            className={toolbarBtnClass}
          >
            <Bold className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Negrito</span>
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={applyExtraStrong}
            title="Forte / Extra-Negrito (destaque pesado)"
            className="px-2 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-[11px] font-black inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span>FORTE</span>
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExec('italic')}
            title="Itálico (Ctrl+I)"
            className={toolbarBtnClass}
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExec('underline')}
            title="Sublinhado (Ctrl+U)"
            className={toolbarBtnClass}
          >
            <Underline className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExec('strikeThrough')}
            title="Tachado"
            className={toolbarBtnClass}
          >
            <Strikethrough className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Headings & Font Size */}
        <div className="flex items-center gap-1 pr-1.5 border-r border-indigo-400/20">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExec('formatBlock', '<h2>')}
            title="Título de Seção (H2)"
            className={toolbarBtnClass}
          >
            <Heading2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExec('formatBlock', '<h3>')}
            title="Subtítulo (H3)"
            className={toolbarBtnClass}
          >
            <Heading3 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              captureSelection();
              setOpenMenu((m) => (m === 'size' ? 'none' : 'size'));
            }}
            title="Tamanho da fonte"
            className={`${toolbarBtnClass} ${openMenu === 'size' ? 'bg-violet-600/40 border-violet-400 text-white' : ''}`}
          >
            <Type className="w-3.5 h-3.5" />
            <span>Tamanho</span>
          </button>
        </div>

        {/* Text Color & Highlight */}
        <div className="flex items-center gap-1 pr-1.5 border-r border-indigo-400/20">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              captureSelection();
              setOpenMenu((m) => (m === 'color' ? 'none' : 'color'));
            }}
            title="Cor do texto"
            className={`${toolbarBtnClass} ${openMenu === 'color' ? 'bg-violet-600/40 border-violet-400 text-white' : ''}`}
          >
            <Palette className="w-3.5 h-3.5 text-sky-300" />
            <span>Cor</span>
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              captureSelection();
              setOpenMenu((m) => (m === 'highlight' ? 'none' : 'highlight'));
            }}
            title="Cor de fundo / Marca-texto"
            className={`${toolbarBtnClass} ${openMenu === 'highlight' ? 'bg-violet-600/40 border-violet-400 text-white' : ''}`}
          >
            <Highlighter className="w-3.5 h-3.5 text-amber-300" />
            <span>Marca-texto</span>
          </button>
        </div>

        {/* Alignment & Lists */}
        <div className="flex items-center gap-1 pr-1.5 border-r border-indigo-400/20">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExec('justifyLeft')}
            title="Alinhar à esquerda"
            className={toolbarBtnClass}
          >
            <AlignLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExec('justifyCenter')}
            title="Centralizar"
            className={toolbarBtnClass}
          >
            <AlignCenter className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExec('justifyRight')}
            title="Alinhar à direita"
            className={toolbarBtnClass}
          >
            <AlignRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExec('insertUnorderedList')}
            title="Lista com marcadores"
            className={toolbarBtnClass}
          >
            <List className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExec('insertOrderedList')}
            title="Lista numerada"
            className={toolbarBtnClass}
          >
            <ListOrdered className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Undo / Redo / Clear Format */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExec('undo')}
            title="Desfazer"
            className={toolbarBtnClass}
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExec('redo')}
            title="Refazer"
            className={toolbarBtnClass}
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExec('removeFormat')}
            title="Limpar formatação do trecho selecionado"
            className={toolbarBtnClass}
          >
            <Eraser className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Row 2: Lesson Quick-Inserts (Callouts, Inline Link, Audio TTS, Smart Paste & Copy) */}
      <div className="px-2.5 py-1.5 bg-[#0A0E30] border-b border-indigo-400/15 flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={openInlineLinkForm}
            className={`px-2 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
              openMenu === 'link'
                ? 'bg-sky-500/30 border-sky-400 text-white'
                : 'bg-sky-500/15 hover:bg-sky-500/25 border-sky-400/35 text-sky-200'
            }`}
          >
            <Link2 className="w-3 h-3" />
            <span>+ Link no Texto</span>
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => insertTtsFromSelection('en-US')}
            title="Selecione uma frase em inglês ou clique para inserir um botão de áudio nativo US"
            className="px-2 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Volume2 className="w-3 h-3" />
            <span>+ Áudio US</span>
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => insertTtsFromSelection('en-GB')}
            title="Inserir botão de áudio nativo UK"
            className="px-2 py-1 rounded-lg bg-violet-500/15 hover:bg-violet-500/25 border border-violet-400/35 text-violet-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Volume2 className="w-3 h-3" />
            <span>+ Áudio UK</span>
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => insertCalloutBox('tip')}
            className="px-2 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Lightbulb className="w-3 h-3" />
            <span>Caixa Dica</span>
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => insertCalloutBox('warn')}
            className="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <TriangleAlert className="w-3 h-3" />
            <span>Caixa Atenção</span>
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => insertCalloutBox('grammar')}
            className="px-2 py-1 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/35 text-indigo-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <BookOpen className="w-3 h-3" />
            <span>Caixa Regra</span>
          </button>
        </div>

        {/* Copy / Smart Paste Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleSmartPasteButton}
            className="px-2.5 py-1 rounded-lg bg-fuchsia-500/20 hover:bg-fuchsia-500/30 border border-fuchsia-400/40 text-fuchsia-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            title="Cola texto copiado de outra aula, Word, Google Docs ou site preservando a formatação"
          >
            <ClipboardPaste className="w-3 h-3" />
            <span>Colar Texto</span>
          </button>
          <button
            type="button"
            onClick={handleCopyPlainOrHtml}
            className="px-2 py-1 rounded-lg bg-[#14194A] hover:bg-[#1D2466] border border-indigo-400/25 text-indigo-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
            title="Copiar texto deste bloco"
          >
            <Copy className="w-3 h-3" />
            <span className="hidden sm:inline">Copiar</span>
          </button>
        </div>
      </div>

      {/* Expandable Contextual Popover Bars (Color / Highlight / Size / Inline Link) */}
      {openMenu === 'color' && (
        <div className="px-3 py-2 bg-[#111642] border-b border-indigo-400/25 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-indigo-200">Cor do texto:</span>
          {TEXT_COLOR_SWATCHES.map((sw) => (
            <button
              key={sw.label}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyTextColor(sw.value)}
              title={sw.label}
              className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#080B27] hover:bg-[#19205C] border border-indigo-400/25 text-[11px] text-indigo-100 cursor-pointer"
            >
              <span
                className="w-3.5 h-3.5 rounded-full border border-white/40 shrink-0"
                style={{ backgroundColor: sw.value || '#e2e8f0' }}
              />
              <span>{sw.label}</span>
            </button>
          ))}
        </div>
      )}

      {openMenu === 'highlight' && (
        <div className="px-3 py-2 bg-[#111642] border-b border-indigo-400/25 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-indigo-200">Marca-texto:</span>
          {HIGHLIGHT_SWATCHES.map((sw) => (
            <button
              key={sw.label}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyHighlightColor(sw.value)}
              className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#080B27] hover:bg-[#19205C] border border-indigo-400/25 text-[11px] text-indigo-100 cursor-pointer"
            >
              <span className={`w-3.5 h-3.5 rounded border border-white/30 ${sw.chip}`} />
              <span>{sw.label}</span>
            </button>
          ))}
        </div>
      )}

      {openMenu === 'size' && (
        <div className="px-3 py-2 bg-[#111642] border-b border-indigo-400/25 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-indigo-200">Tamanho do trecho selecionado:</span>
          {FONT_SIZE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyFontSize(opt.value)}
              className="px-2.5 py-1 rounded-md bg-[#080B27] hover:bg-violet-600/35 border border-indigo-400/30 text-xs font-semibold text-white cursor-pointer"
            >
              {opt.label} ({opt.value})
            </button>
          ))}
        </div>
      )}

      {openMenu === 'link' && (
        <div className="px-3 py-2.5 bg-[#111642] border-b border-sky-400/30 space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
            <input
              type="text"
              value={linkLabel}
              onChange={(e) => setLinkLabel(e.target.value)}
              placeholder="Texto clicável (ex: Abrir guia de pronúncia)"
              className="sm:col-span-4 px-2.5 py-1.5 rounded-lg bg-[#080A26] border border-indigo-400/30 text-xs text-white"
            />
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => {
                setLinkUrl(e.target.value);
                setLinkError('');
              }}
              placeholder="https://exemplo.com/material"
              className="sm:col-span-5 px-2.5 py-1.5 rounded-lg bg-[#080A26] border border-indigo-400/30 text-xs text-white"
            />
            <div className="sm:col-span-3 flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleConfirmInlineLink}
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#051226] text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Inserir</span>
              </button>
              <button
                type="button"
                onClick={() => setOpenMenu('none')}
                className="p-1.5 rounded-lg bg-[#080A26] border border-indigo-400/25 text-indigo-200 cursor-pointer"
                title="Fechar"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          {linkError && <div className="text-[11px] font-semibold text-rose-300">{linkError}</div>}
        </div>
      )}

      {/* Editable Rich Text Canvas */}
      <div className="relative">
        {!value.trim() && (
          <div className="pointer-events-none absolute top-3 left-3.5 right-3.5 text-xs text-indigo-300/55 leading-relaxed">
            {placeholder}
          </div>
        )}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={emitChange}
          onBlur={() => {
            captureSelection();
            emitChange();
          }}
          onMouseUp={captureSelection}
          onKeyUp={captureSelection}
          onPaste={handlePaste}
          className={`${minHeightClass} max-h-[420px] overflow-y-auto px-3.5 py-3 text-sm leading-relaxed text-indigo-50 focus:outline-none
            [&_h2]:text-lg [&_h2]:font-extrabold [&_h2]:text-white [&_h2]:mt-2 [&_h2]:mb-1
            [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-sky-300 [&_h3]:mt-2 [&_h3]:mb-1
            [&_p]:my-1.5
            [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-1.5
            [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-1.5
            [&_a]:text-sky-300 [&_a]:underline
            [&_.fi-callout-tip]:rounded-xl [&_.fi-callout-tip]:border [&_.fi-callout-tip]:border-emerald-400/35 [&_.fi-callout-tip]:bg-emerald-500/15 [&_.fi-callout-tip]:px-3.5 [&_.fi-callout-tip]:py-2.5 [&_.fi-callout-tip]:my-2
            [&_.fi-callout-warn]:rounded-xl [&_.fi-callout-warn]:border [&_.fi-callout-warn]:border-rose-400/35 [&_.fi-callout-warn]:bg-rose-500/15 [&_.fi-callout-warn]:px-3.5 [&_.fi-callout-warn]:py-2.5 [&_.fi-callout-warn]:my-2
            [&_.fi-callout-grammar]:rounded-xl [&_.fi-callout-grammar]:border [&_.fi-callout-grammar]:border-indigo-400/40 [&_.fi-callout-grammar]:bg-indigo-500/20 [&_.fi-callout-grammar]:px-3.5 [&_.fi-callout-grammar]:py-2.5 [&_.fi-callout-grammar]:my-2
            [&_.fi-tts-inline-btn]:inline-flex [&_.fi-tts-inline-btn]:items-center [&_.fi-tts-inline-btn]:gap-1 [&_.fi-tts-inline-btn]:px-2 [&_.fi-tts-inline-btn]:py-0.5 [&_.fi-tts-inline-btn]:rounded-md [&_.fi-tts-inline-btn]:bg-sky-500/25 [&_.fi-tts-inline-btn]:border [&_.fi-tts-inline-btn]:border-sky-400/40 [&_.fi-tts-inline-btn]:text-sky-100 [&_.fi-tts-inline-btn]:text-xs [&_.fi-tts-inline-btn]:font-bold`}
        />
      </div>

      {/* Subtle Bottom Helper Strip */}
      <div className="px-3 py-1.5 bg-[#0A0E2F] border-t border-indigo-400/15 flex flex-wrap items-center justify-between gap-2 text-[11px] text-indigo-300/80">
        <span>
          Dica: cole direto com <strong className="text-indigo-100">Ctrl+V</strong> de outra aula, Word ou Google Docs mantendo negrito, cores e listas.
        </span>
        {statusToast && (
          <span className="font-bold text-emerald-300">{statusToast}</span>
        )}
      </div>
    </div>
  );
};
