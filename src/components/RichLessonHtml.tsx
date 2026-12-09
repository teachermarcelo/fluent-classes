import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ExternalLink,
  FileText,
  Gamepad2,
  GraduationCap,
  Headphones,
  Lightbulb,
  Link2,
  MessageSquare,
  Mic,
  Music,
  Pause,
  PenTool,
  Play,
  Sparkles,
  Square,
  Video,
  Volume2,
} from 'lucide-react';
import type { TtsAudioClip } from '../types/lms';
import {
  extractBlockLinksFromHtml,
  sanitizeLessonHtml,
  type BlockLinkItem,
  type BlockLinkType,
} from '../utils/mediaSanitizer';
import {
  parseDialogueSegments,
  pauseSpeech,
  resumeSpeech,
  speakEnglish,
  stopSpeech,
} from '../utils/speech';

interface RichLessonHtmlProps {
  html?: string | null;
  className?: string;
}

type SectionThemeKey = 'sky' | 'violet' | 'amber' | 'emerald' | 'indigo' | 'rose';

interface SectionThemeStyle {
  key: SectionThemeKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  container: string;
  headerBg: string;
  headingText: string;
  iconBox: string;
  accentBtn: string;
  highlightCard: string;
}

const SECTION_THEMES: Record<SectionThemeKey, SectionThemeStyle> = {
  sky: {
    key: 'sky',
    label: 'Expressões & Vocabulário',
    icon: BookOpen,
    container:
      'bg-sky-50/70 dark:bg-[#0D173A] border-sky-200 dark:border-sky-400/30',
    headerBg:
      'bg-sky-100/80 dark:bg-sky-500/15 border-b border-sky-200 dark:border-sky-400/25',
    headingText: 'text-sky-900 dark:text-sky-200',
    iconBox: 'bg-sky-500 text-white',
    accentBtn:
      'bg-sky-600 hover:bg-sky-500 text-white shadow-sm shadow-sky-600/25',
    highlightCard:
      'bg-white dark:bg-[#111E4A] border-sky-200/90 dark:border-sky-400/25 hover:border-sky-400 dark:hover:border-sky-300',
  },
  violet: {
    key: 'violet',
    label: 'Conversação & Diálogo',
    icon: MessageSquare,
    container:
      'bg-violet-50/70 dark:bg-[#15123F] border-violet-200 dark:border-violet-400/30',
    headerBg:
      'bg-violet-100/80 dark:bg-violet-500/15 border-b border-violet-200 dark:border-violet-400/25',
    headingText: 'text-violet-900 dark:text-violet-200',
    iconBox: 'bg-violet-600 text-white',
    accentBtn:
      'bg-violet-600 hover:bg-violet-500 text-white shadow-sm shadow-violet-600/25',
    highlightCard:
      'bg-white dark:bg-[#1A1652] border-violet-200/90 dark:border-violet-400/25 hover:border-violet-400 dark:hover:border-violet-300',
  },
  amber: {
    key: 'amber',
    label: 'Atividade Interativa',
    icon: PenTool,
    container:
      'bg-amber-50/75 dark:bg-[#1D1635] border-amber-200 dark:border-amber-400/30',
    headerBg:
      'bg-amber-100/80 dark:bg-amber-500/15 border-b border-amber-200 dark:border-amber-400/25',
    headingText: 'text-amber-900 dark:text-amber-200',
    iconBox: 'bg-amber-500 text-white',
    accentBtn:
      'bg-amber-500 hover:bg-amber-400 text-[#140D33] shadow-sm shadow-amber-500/25',
    highlightCard:
      'bg-white dark:bg-[#231B42] border-amber-200/90 dark:border-amber-400/25 hover:border-amber-400 dark:hover:border-amber-300',
  },
  emerald: {
    key: 'emerald',
    label: 'Gramática & Estrutura',
    icon: GraduationCap,
    container:
      'bg-emerald-50/70 dark:bg-[#0D1E37] border-emerald-200 dark:border-emerald-400/30',
    headerBg:
      'bg-emerald-100/80 dark:bg-emerald-500/15 border-b border-emerald-200 dark:border-emerald-400/25',
    headingText: 'text-emerald-900 dark:text-emerald-200',
    iconBox: 'bg-emerald-600 text-white',
    accentBtn:
      'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm shadow-emerald-600/25',
    highlightCard:
      'bg-white dark:bg-[#112745] border-emerald-200/90 dark:border-emerald-400/25 hover:border-emerald-400 dark:hover:border-emerald-300',
  },
  indigo: {
    key: 'indigo',
    label: 'Leitura & Contexto',
    icon: Sparkles,
    container:
      'bg-indigo-50/70 dark:bg-[#111542] border-indigo-200 dark:border-indigo-400/30',
    headerBg:
      'bg-indigo-100/80 dark:bg-indigo-500/15 border-b border-indigo-200 dark:border-indigo-400/25',
    headingText: 'text-indigo-900 dark:text-indigo-200',
    iconBox: 'bg-indigo-600 text-white',
    accentBtn:
      'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm shadow-indigo-600/25',
    highlightCard:
      'bg-white dark:bg-[#161B52] border-indigo-200/90 dark:border-indigo-400/25 hover:border-indigo-400 dark:hover:border-indigo-300',
  },
  rose: {
    key: 'rose',
    label: 'Ponto Importante',
    icon: Lightbulb,
    container:
      'bg-rose-50/70 dark:bg-[#1F1238] border-rose-200 dark:border-rose-400/30',
    headerBg:
      'bg-rose-100/80 dark:bg-rose-500/15 border-b border-rose-200 dark:border-rose-400/25',
    headingText: 'text-rose-900 dark:text-rose-200',
    iconBox: 'bg-rose-600 text-white',
    accentBtn:
      'bg-rose-600 hover:bg-rose-500 text-white shadow-sm shadow-rose-600/25',
    highlightCard:
      'bg-white dark:bg-[#271746] border-rose-200/90 dark:border-rose-400/25 hover:border-rose-400 dark:hover:border-rose-300',
  },
};

const THEME_CYCLE: SectionThemeKey[] = ['sky', 'violet', 'amber', 'emerald', 'indigo', 'rose'];

function pickSectionTheme(title: string, idx: number): SectionThemeStyle {
  const low = title.toLowerCase();
  if (/convers|dialog|diálogo|listen|áudio|audio|role\s*play/.test(low)) return SECTION_THEMES.violet;
  if (/answer|question|pergunt|exerc|quiz|ativid|pratic|practice|complete|challenge|responda/.test(low)) {
    return SECTION_THEMES.amber;
  }
  if (/gram|rule|regra|struct|estrutur|verb|tense|formula/.test(low)) return SECTION_THEMES.emerald;
  if (/important|tip|dica|atenção|attention|note|nota|alert|warning|key\s*point|resumo/.test(low)) {
    return SECTION_THEMES.rose;
  }
  if (/phrase|vocab|express|word|palavra|greet|sauda|introduc/.test(low)) return SECTION_THEMES.sky;
  if (/read|leitur|text|story|histór|cultur/.test(low)) return SECTION_THEMES.indigo;
  return SECTION_THEMES[THEME_CYCLE[idx % THEME_CYCLE.length]];
}

interface ParsedInteractiveItem {
  id: string;
  kind: 'phrase' | 'dialogue' | 'question' | 'callout';
  speaker?: string;
  primaryEn: string;
  secondaryPt?: string;
  hint?: string;
}

interface ParsedHtmlSection {
  id: string;
  title: string;
  subtitle?: string;
  theme: SectionThemeStyle;
  items: ParsedInteractiveItem[];
  fallbackHtml: string;
  allEnglishLines: string[];
}

function cleanAudioButtonNoise(text: string): string {
  return text
    .replace(/[🔊🔈🔉▶■⏹⏸🎧]+/g, ' ')
    .replace(/\b(Listen|Play conversation|Play dialogue|Stop|Ouvir|Parar)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isLikelyPortuguese(text: string): boolean {
  if (!text) return false;
  return /[áàâãéêíóôõúç]/i.test(text) ||
    /\b(você|como|qual|onde|quantos|tenho|sou|olá|oi|prazer|também|meu|minha|anos|nome|de|para|com|não|sim|estou|faz)\b/i.test(
      text
    );
}

function extractInteractiveSectionData(
  sectionId: string,
  title: string,
  nodes: HTMLElement[],
  idx: number
): ParsedHtmlSection {
  const theme = pickSectionTheme(title, idx);
  const items: ParsedInteractiveItem[] = [];
  const remainingNodes: HTMLElement[] = [];
  const allEnglishLines: string[] = [];
  let subtitle: string | undefined;

  const isQuestionSection =
    /answer|question|pergunt|responda|exercise|exercício|speaking/i.test(title);
  const isConversationSection = /convers|dialog|diálogo|role\s*play/i.test(title);

  // Flatten container divs that simply wrap multiple phrase/dialogue blocks
  const flattened: HTMLElement[] = [];
  for (const node of nodes) {
    const tag = node.tagName.toLowerCase();
    if (
      (tag === 'div' || tag === 'section' || tag === 'article') &&
      node.children.length >= 2 &&
      !node.querySelector('table') &&
      !node.matches('[data-tts]')
    ) {
      const childEls = Array.from(node.children).filter(
        (c): c is HTMLElement => c instanceof HTMLElement
      );
      const childLooksLikeItems = childEls.every((c) => {
        const ct = c.tagName.toLowerCase();
        return ct === 'div' || ct === 'p' || ct === 'li' || ct === 'button';
      });
      if (childLooksLikeItems) {
        flattened.push(...childEls);
        continue;
      }
    }
    flattened.push(node);
  }

  for (let i = 0; i < flattened.length; i++) {
    const el = flattened[i];
    const tag = el.tagName.toLowerCase();
    const rawText = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!rawText) continue;

    // Skip standalone "Play conversation" / "Stop" control bars (we render a sleek working one!)
    if (
      /^[▶■⏹🔊\s]*(Play conversation|Play dialogue|Stop|Ouvir conversa|Parar)[▶■⏹🔊\s]*(Stop|Parar)?$/i.test(
        rawText
      ) ||
      (tag === 'div' &&
        el.querySelectorAll('button').length > 0 &&
        cleanAudioButtonNoise(rawText).length === 0)
    ) {
      continue;
    }

    // First short instructional line right below heading becomes section subtitle
    if (
      i === 0 &&
      !subtitle &&
      (tag === 'p' || tag === 'div') &&
      !el.querySelector('strong, b, button, [data-tts]') &&
      rawText.length <= 160
    ) {
      subtitle = rawText;
      continue;
    }

    // Try to detect structured phrase / dialogue / question block
    const strongEl = el.querySelector('strong, b');
    const explicitTtsEl = el.querySelector('[data-tts]');
    const hasAudioCue =
      Boolean(explicitTtsEl) ||
      Boolean(el.querySelector('button')) ||
      /[🔊🔈🔉]/.test(rawText);

    // Case A: Dialogue line — "Daniel: Hello! What's your name?" + optional translation
    const speakerMatch = rawText.match(/^([A-Z][a-zA-Z]{1,18}):\s*(.+)$/);
    if (speakerMatch && (isConversationSection || hasAudioCue || strongEl)) {
      const speaker = speakerMatch[1].trim();
      let rest = speakerMatch[2].trim();

      // Check if el has <br> or child elements separating EN and PT
      const clone = el.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('button').forEach((b) => b.remove());
      const parts = clone.innerHTML
        .split(/<br\s*\/?>|<\/p>\s*<p[^>]*>|<\/div>\s*<div[^>]*>/i)
        .map((chunk) => {
          const tmp = document.createElement('div');
          tmp.innerHTML = chunk;
          return cleanAudioButtonNoise(tmp.textContent || '');
        })
        .filter(Boolean);

      let lineEn = cleanAudioButtonNoise(rest);
      let linePt: string | undefined;

      if (parts.length >= 2) {
        lineEn = parts[0].replace(new RegExp(`^${speaker}:\\s*`, 'i'), '').trim();
        linePt = parts.slice(1).join(' ').trim();
      } else if (i + 1 < flattened.length) {
        // Check if next sibling is the Portuguese translation line!
        const nextEl = flattened[i + 1];
        const nextText = cleanAudioButtonNoise(nextEl.textContent || '');
        const nextHasSpeaker = /^([A-Z][a-zA-Z]{1,18}):\s*/.test(nextText);
        if (
          nextText &&
          !nextHasSpeaker &&
          !nextEl.querySelector('strong, b') &&
          (isLikelyPortuguese(nextText) || nextEl.querySelector('button') || /[🔊]/.test(nextEl.textContent || ''))
        ) {
          linePt = nextText;
          i += 1; // consume translation sibling
        }
      }

      if (explicitTtsEl?.getAttribute('data-tts')) {
        lineEn = explicitTtsEl.getAttribute('data-tts')!.trim();
      }

      if (lineEn) {
        allEnglishLines.push(`${speaker}: ${lineEn}`);
        items.push({
          id: `${sectionId}-item-${items.length}`,
          kind: 'dialogue',
          speaker,
          primaryEn: lineEn,
          secondaryPt: linePt || undefined,
        });
        continue;
      }
    }

    // Case B: Numbered Question / Practice prompt (e.g. "1. What's your name?" + "My name is...")
    if (
      (isQuestionSection || /^\d+\.\s+/.test(rawText)) &&
      strongEl &&
      (tag === 'div' || tag === 'p' || tag === 'li')
    ) {
      const strongText = cleanAudioButtonNoise(strongEl.textContent || '');
      if (strongText) {
        const clone = el.cloneNode(true) as HTMLElement;
        clone.querySelectorAll('button').forEach((b) => b.remove());
        clone.querySelectorAll('strong, b').forEach((s) => s.remove());
        let hintText = cleanAudioButtonNoise(clone.textContent || '');

        // Look ahead if hint or Listen button is in next sibling(s)
        while (!hintText && i + 1 < flattened.length) {
          const nextEl = flattened[i + 1];
          const nextRaw = (nextEl.textContent || '').trim();
          const nextClean = cleanAudioButtonNoise(nextRaw);
          if (nextEl.querySelector('strong, b') || /^\d+\.\s+/.test(nextRaw)) break;
          if (nextClean) {
            hintText = nextClean;
            i += 1;
            // Also consume standalone Listen button right after hint
            if (
              i + 1 < flattened.length &&
              cleanAudioButtonNoise(flattened[i + 1].textContent || '').length === 0
            ) {
              i += 1;
            }
            break;
          } else {
            // standalone Listen button
            i += 1;
          }
        }

        const speakableEn =
          explicitTtsEl?.getAttribute('data-tts')?.trim() ||
          strongText.replace(/^\d+\.\s*/, '').trim();

        if (speakableEn) {
          allEnglishLines.push(speakableEn);
          items.push({
            id: `${sectionId}-item-${items.length}`,
            kind: 'question',
            primaryEn: strongText,
            hint: hintText || undefined,
          });
          continue;
        }
      }
    }

    // Preserve teacher-formatted rich text (custom colors, highlights, extra-strong, callouts, inline links)
    const hasCustomRichFormatting =
      el.hasAttribute('style') ||
      el.hasAttribute('data-callout') ||
      el.classList.contains('fi-callout-tip') ||
      el.classList.contains('fi-callout-warn') ||
      el.classList.contains('fi-callout-grammar') ||
      Boolean(
        el.querySelector(
          'span[style], font, a, mark, .fi-strong-extra, .fi-highlight, .fi-callout-tip, .fi-callout-warn, .fi-callout-grammar'
        )
      );

    // Case C: English phrase in <strong>/<b> + Portuguese translation + optional Listen button
    // (Directly fixes "How old are you?Quantos anos você tem? 🔊 Listen"!)
    if (
      strongEl &&
      !hasCustomRichFormatting &&
      (tag === 'div' || tag === 'p' || tag === 'li') &&
      !el.querySelector('table')
    ) {
      const strongText = cleanAudioButtonNoise(strongEl.textContent || '');
      const startsWithStrong = rawText.startsWith(strongText);
      const clone = el.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('button').forEach((b) => b.remove());
      const firstStrong = clone.querySelector('strong, b');
      if (firstStrong) firstStrong.remove();
      let restText = cleanAudioButtonNoise(clone.textContent || '');

      // Check if next sibling is a standalone "🔊 Listen" button and consume it
      let nextHasAudio = false;
      if (i + 1 < flattened.length) {
        const nextEl = flattened[i + 1];
        const nextRaw = (nextEl.textContent || '').trim();
        const nextClean = cleanAudioButtonNoise(nextRaw);
        if (nextClean.length === 0 && (nextEl.querySelector('button') || /[🔊▶]/.test(nextRaw))) {
          nextHasAudio = true;
          i += 1;
        } else if (!restText && !nextEl.querySelector('strong, b') && isLikelyPortuguese(nextClean)) {
          restText = nextClean;
          i += 1;
        }
      }

      const strongLooksEnglish = Boolean(strongText) && !isLikelyPortuguese(strongText);
      if (
        strongText &&
        startsWithStrong &&
        (hasAudioCue || nextHasAudio || (strongLooksEnglish && Boolean(restText)))
      ) {
        const speakableEn = explicitTtsEl?.getAttribute('data-tts')?.trim() || strongText;
        allEnglishLines.push(speakableEn);
        items.push({
          id: `${sectionId}-item-${items.length}`,
          kind: isQuestionSection ? 'question' : 'phrase',
          primaryEn: strongText,
          secondaryPt: restText || undefined,
        });
        continue;
      }
    }

    // Fallback: keep original rich HTML element intact (tables, lists, custom callouts, etc.)
    const cleanElText = cleanAudioButtonNoise(rawText);
    if (cleanElText && !isLikelyPortuguese(cleanElText) && cleanElText.length > 3) {
      allEnglishLines.push(cleanElText);
    }
    remainingNodes.push(el);
  }

  const fallbackHtml = remainingNodes.map((n) => n.outerHTML).join('\n');

  return {
    id: sectionId,
    title,
    subtitle,
    theme,
    items,
    fallbackHtml,
    allEnglishLines,
  };
}

function parseInteractiveHtmlSections(sanitizedHtml: string): ParsedHtmlSection[] {
  if (!sanitizedHtml || typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return [];
  }
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div id="fi-root">${sanitizedHtml}</div>`, 'text/html');
    const root = doc.getElementById('fi-root');
    if (!root) return [];

    // Unwrap a single outer wrapper div/section if everything is nested inside one container
    let workingRoot: HTMLElement = root;
    while (
      workingRoot.children.length === 1 &&
      ['div', 'section', 'article'].includes(workingRoot.children[0].tagName.toLowerCase()) &&
      workingRoot.textContent?.trim() === workingRoot.children[0].textContent?.trim()
    ) {
      workingRoot = workingRoot.children[0] as HTMLElement;
    }

    const children = Array.from(workingRoot.children).filter(
      (c): c is HTMLElement => c instanceof HTMLElement
    );
    if (children.length === 0) return [];

    const rawSections: Array<{ title: string; nodes: HTMLElement[] }> = [];
    let currentTitle = 'Conteúdo Interativo da Aula';
    let currentNodes: HTMLElement[] = [];

    const isHeadingEl = (el: HTMLElement): boolean => {
      const tag = el.tagName.toLowerCase();
      return tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4';
    };

    for (const child of children) {
      // If a wrapper div/section starts with a heading, treat it as a dedicated section!
      const tag = child.tagName.toLowerCase();
      if (
        (tag === 'section' || tag === 'article' || tag === 'div') &&
        child.firstElementChild instanceof HTMLElement &&
        isHeadingEl(child.firstElementChild)
      ) {
        if (currentNodes.length > 0) {
          rawSections.push({ title: currentTitle, nodes: currentNodes });
          currentNodes = [];
        }
        const subTitle = (child.firstElementChild.textContent || '').trim() || 'Seção da Aula';
        const subNodes = Array.from(child.children)
          .slice(1)
          .filter((c): c is HTMLElement => c instanceof HTMLElement);
        rawSections.push({ title: subTitle, nodes: subNodes });
        continue;
      }

      if (isHeadingEl(child)) {
        if (currentNodes.length > 0) {
          rawSections.push({ title: currentTitle, nodes: currentNodes });
          currentNodes = [];
        }
        currentTitle = (child.textContent || '').trim() || 'Seção da Aula';
      } else {
        currentNodes.push(child);
      }
    }

    if (currentNodes.length > 0) {
      rawSections.push({ title: currentTitle, nodes: currentNodes });
    }

    return rawSections.map((sec, idx) =>
      extractInteractiveSectionData(`fi-sec-${idx}`, sec.title, sec.nodes, idx)
    );
  } catch {
    return [];
  }
}

const SPEAKER_COLORS = [
  {
    badge: 'bg-cyan-600 text-white',
    ring: 'border-cyan-300 dark:border-cyan-400/40 bg-cyan-50/60 dark:bg-cyan-500/10',
    nameText: 'text-cyan-800 dark:text-cyan-300',
  },
  {
    badge: 'bg-fuchsia-600 text-white',
    ring: 'border-fuchsia-300 dark:border-fuchsia-400/40 bg-fuchsia-50/60 dark:bg-fuchsia-500/10',
    nameText: 'text-fuchsia-800 dark:text-fuchsia-300',
  },
  {
    badge: 'bg-emerald-600 text-white',
    ring: 'border-emerald-300 dark:border-emerald-400/40 bg-emerald-50/60 dark:bg-emerald-500/10',
    nameText: 'text-emerald-800 dark:text-emerald-300',
  },
  {
    badge: 'bg-amber-600 text-white',
    ring: 'border-amber-300 dark:border-amber-400/40 bg-amber-50/60 dark:bg-amber-500/10',
    nameText: 'text-amber-800 dark:text-amber-300',
  },
];

/**
 * Renders creator-supplied lesson HTML safely via DOMPurify AND automatically transforms it into
 * color-coded, fully clickable interactive sections (Audio US/UK, 2-voice conversations,
 * student answer boxes, auto-highlighted English phrases, and live practice progress!).
 */
export const RichLessonHtml: React.FC<RichLessonHtmlProps> = ({ html, className = '' }) => {
  const [accent, setAccent] = useState<'en-US' | 'en-GB'>('en-US');
  const [rate, setRate] = useState<number>(0.95);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [activeLineIdx, setActiveLineIdx] = useState<number>(-1);
  const [practicedIds, setPracticedIds] = useState<Record<string, boolean>>({});
  const [studentAnswers, setStudentAnswers] = useState<Record<string, string>>({});

  const { bodyHtml, links: blockLinks } = useMemo(
    () => extractBlockLinksFromHtml(html),
    [html]
  );
  const sanitized = useMemo(() => sanitizeLessonHtml(bodyHtml), [bodyHtml]);
  const sections = useMemo(() => parseInteractiveHtmlSections(sanitized), [sanitized]);

  if (!sanitized && blockLinks.length === 0) return null;

  const totalInteractiveItems = sections.reduce((acc, s) => acc + s.items.length, 0);
  const hasAnyAudioTrigger =
    totalInteractiveItems > 0 ||
    sanitized.includes('data-tts=') ||
    sections.some((s) => s.allEnglishLines.length > 0);
  const practicedCount = Object.values(practicedIds).filter(Boolean).length;

  const linkMetaMap: Record<
    BlockLinkType,
    { label: string; icon: React.ComponentType<{ className?: string }>; cardCls: string; badgeCls: string }
  > = {
    pdf: {
      label: 'PDF / Apostila',
      icon: FileText,
      cardCls:
        'bg-rose-50/70 dark:bg-rose-500/10 border-rose-200 dark:border-rose-400/30 hover:border-rose-400',
      badgeCls: 'text-rose-700 dark:text-rose-300',
    },
    video: {
      label: 'Vídeo / YouTube',
      icon: Video,
      cardCls:
        'bg-sky-50/70 dark:bg-sky-500/10 border-sky-200 dark:border-sky-400/30 hover:border-sky-400',
      badgeCls: 'text-sky-700 dark:text-sky-300',
    },
    audio: {
      label: 'Áudio / Podcast',
      icon: Music,
      cardCls:
        'bg-emerald-50/70 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-400/30 hover:border-emerald-400',
      badgeCls: 'text-emerald-700 dark:text-emerald-300',
    },
    exercise: {
      label: 'Exercício / Quiz',
      icon: Gamepad2,
      cardCls:
        'bg-amber-50/70 dark:bg-amber-500/10 border-amber-200 dark:border-amber-400/30 hover:border-amber-400',
      badgeCls: 'text-amber-800 dark:text-amber-300',
    },
    link: {
      label: 'Link / Recurso',
      icon: Link2,
      cardCls:
        'bg-violet-50/70 dark:bg-violet-500/10 border-violet-200 dark:border-violet-400/30 hover:border-violet-400',
      badgeCls: 'text-violet-700 dark:text-violet-300',
    },
  };

  const renderBlockLinksGrid = (items: BlockLinkItem[]) => {
    if (!items.length) return null;
    return (
      <div className="rounded-2xl border border-emerald-200 dark:border-emerald-400/30 bg-emerald-50/40 dark:bg-[#0D1A38] p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
            <Link2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Links & Recursos Extras</span>
            <span className="text-[11px] font-normal text-slate-500 dark:text-indigo-300/80">
              · {items.length} {items.length === 1 ? 'link' : 'links'}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {items.map((lnk) => {
            const meta = linkMetaMap[lnk.type] || linkMetaMap.link;
            const LinkIcon = meta.icon;
            return (
              <a
                key={lnk.id}
                href={lnk.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 transition-all group ${meta.cardCls}`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`shrink-0 ${meta.badgeCls}`}>
                    <LinkIcon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate group-hover:underline">
                      {lnk.label}
                    </div>
                    <div className={`text-[11px] font-medium truncate ${meta.badgeCls}`}>
                      {meta.label}
                    </div>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-slate-400 dark:text-indigo-300 group-hover:text-slate-900 dark:group-hover:text-white shrink-0" />
              </a>
            );
          })}
        </div>
      </div>
    );
  };

  const markPracticed = (id: string) => {
    setPracticedIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  };

  const handleStopAll = () => {
    stopSpeech();
    setPlayingId(null);
    setActiveLineIdx(-1);
  };

  const handleSpeakItem = (id: string, text: string, customAccent?: 'en-US' | 'en-GB') => {
    const clean = text.trim();
    if (!clean) return;
    if (playingId === id) {
      handleStopAll();
      return;
    }
    markPracticed(id);
    setPlayingId(id);
    setActiveLineIdx(-1);
    speakEnglish(clean, {
      accent: customAccent || accent,
      rate,
      voiceGender: 'auto',
      onEnd: () => {
        setPlayingId(null);
        setActiveLineIdx(-1);
      },
    });
  };

  const handlePlaySection = (section: ParsedHtmlSection) => {
    const script = section.allEnglishLines.join('\n').trim();
    if (!script) return;
    const playKey = `sec-play-${section.id}`;
    if (playingId === playKey) {
      handleStopAll();
      return;
    }
    section.items.forEach((it) => markPracticed(it.id));
    setPlayingId(playKey);
    setActiveLineIdx(0);
    speakEnglish(script, {
      accent,
      rate,
      voiceGender: 'auto',
      onLineChange: (idx) => setActiveLineIdx(idx),
      onEnd: () => {
        setPlayingId(null);
        setActiveLineIdx(-1);
      },
    });
  };

  // Smart click delegation for any remaining raw HTML elements (tables, paragraphs, custom buttons, [tts])
  const handleFallbackHtmlClick = (
    e: React.MouseEvent<HTMLDivElement>,
    section?: ParsedHtmlSection
  ) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    // 1. Explicit data-tts-action="stop"
    const stopEl = target.closest('[data-tts-action="stop"]') as HTMLElement | null;
    if (stopEl) {
      e.preventDefault();
      handleStopAll();
      return;
    }

    // 2. Explicit data-tts-action="play-section"
    const playSecEl = target.closest('[data-tts-action="play-section"]') as HTMLElement | null;
    if (playSecEl && section) {
      e.preventDefault();
      handlePlaySection(section);
      return;
    }

    // 3. Explicit [data-tts] trigger
    const ttsTrigger = target.closest('[data-tts]') as HTMLElement | null;
    if (ttsTrigger) {
      e.preventDefault();
      e.stopPropagation();
      const text = (ttsTrigger.getAttribute('data-tts') || '').trim();
      if (!text) return;
      const rawAcc = ttsTrigger.getAttribute('data-accent');
      const resolvedAcc: 'en-US' | 'en-GB' =
        rawAcc && /gb|uk/i.test(rawAcc) ? 'en-GB' : rawAcc ? 'en-US' : accent;
      handleSpeakItem(`inline-${text}`, text, resolvedAcc);
      return;
    }

    // 4. Smart recovery for ANY button whose onclick was stripped (e.g. "Listen", "Play conversation", "Stop")
    const btn = target.closest('button') as HTMLElement | null;
    if (btn) {
      e.preventDefault();
      const label = (btn.textContent || '').trim();
      if (/stop|parar|■|⏹/i.test(label)) {
        handleStopAll();
        return;
      }
      if (/play conversation|play dialogue|ouvir conversa|ouvir diálogo/i.test(label) && section) {
        handlePlaySection(section);
        return;
      }
      // Find nearest English text from parent block or previous sibling
      const parent = btn.parentElement;
      const strongInParent = parent?.querySelector('strong, b')?.textContent?.trim();
      const prevText = btn.previousElementSibling?.textContent?.trim();
      const parentClone = parent?.cloneNode(true) as HTMLElement | undefined;
      parentClone?.querySelectorAll('button').forEach((b) => b.remove());
      const fallbackText = cleanAudioButtonNoise(
        strongInParent || prevText || parentClone?.textContent || ''
      );
      if (fallbackText) {
        handleSpeakItem(`btn-${fallbackText}`, fallbackText);
      }
      return;
    }

    // 5. Clicking on highlighted <strong>, <b>, or <mark> speaks that phrase in English!
    const highlight = target.closest('strong, b, mark') as HTMLElement | null;
    if (highlight) {
      const phrase = cleanAudioButtonNoise(highlight.textContent || '');
      if (phrase.length >= 2 && !isLikelyPortuguese(phrase)) {
        handleSpeakItem(`hl-${phrase}`, phrase);
      }
    }
  };

  const richProseClasses = `space-y-3 text-sm leading-relaxed text-slate-700 dark:text-[#E2E8FF]
    [&_h1]:text-xl [&_h1]:font-extrabold [&_h1]:text-slate-900 dark:[&_h1]:text-white
    [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-slate-900 dark:[&_h2]:text-white
    [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-sky-700 dark:[&_h3]:text-[#38BDF8]
    [&_p]:text-slate-700 dark:[&_p]:text-[#CBD5F5]
    [&_strong]:font-bold [&_strong]:cursor-pointer hover:[&_strong]:text-violet-700 dark:hover:[&_strong]:text-amber-300
    [&_.fi-strong-extra]:font-black [&_.fi-strong-extra]:tracking-tight
    [&_.fi-highlight]:px-1 [&_.fi-highlight]:py-0.5 [&_.fi-highlight]:rounded
    [&_.fi-callout-tip]:rounded-xl [&_.fi-callout-tip]:border [&_.fi-callout-tip]:border-emerald-300 dark:[&_.fi-callout-tip]:border-emerald-400/35 [&_.fi-callout-tip]:bg-emerald-50 dark:[&_.fi-callout-tip]:bg-emerald-500/15 [&_.fi-callout-tip]:px-4 [&_.fi-callout-tip]:py-3 [&_.fi-callout-tip]:text-emerald-950 dark:[&_.fi-callout-tip]:text-emerald-100
    [&_.fi-callout-warn]:rounded-xl [&_.fi-callout-warn]:border [&_.fi-callout-warn]:border-rose-300 dark:[&_.fi-callout-warn]:border-rose-400/35 [&_.fi-callout-warn]:bg-rose-50 dark:[&_.fi-callout-warn]:bg-rose-500/15 [&_.fi-callout-warn]:px-4 [&_.fi-callout-warn]:py-3 [&_.fi-callout-warn]:text-rose-950 dark:[&_.fi-callout-warn]:text-rose-100
    [&_.fi-callout-grammar]:rounded-xl [&_.fi-callout-grammar]:border [&_.fi-callout-grammar]:border-indigo-300 dark:[&_.fi-callout-grammar]:border-indigo-400/40 [&_.fi-callout-grammar]:bg-indigo-50 dark:[&_.fi-callout-grammar]:bg-indigo-500/15 [&_.fi-callout-grammar]:px-4 [&_.fi-callout-grammar]:py-3 [&_.fi-callout-grammar]:text-indigo-950 dark:[&_.fi-callout-grammar]:text-indigo-100
    [&_mark]:bg-amber-200/80 dark:[&_mark]:bg-amber-400/25 [&_mark]:text-amber-950 dark:[&_mark]:text-amber-200 [&_mark]:px-1.5 [&_mark]:py-0.5 [&_mark]:rounded [&_mark]:font-semibold [&_mark]:cursor-pointer
    [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1.5
    [&_blockquote]:rounded-xl [&_blockquote]:bg-violet-50 dark:[&_blockquote]:bg-violet-500/10 [&_blockquote]:border [&_blockquote]:border-violet-200 dark:[&_blockquote]:border-violet-400/30 [&_blockquote]:px-4 [&_blockquote]:py-3 [&_blockquote]:italic [&_blockquote]:text-violet-900 dark:[&_blockquote]:text-violet-200
    [&_table]:w-full [&_table]:border-collapse [&_table]:rounded-xl [&_table]:overflow-hidden
    [&_th]:border [&_th]:border-slate-200 dark:[&_th]:border-[#2C2C54] [&_th]:bg-indigo-50 dark:[&_th]:bg-[#141438] [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-bold [&_th]:text-slate-900 dark:[&_th]:text-white
    [&_td]:border [&_td]:border-slate-200 dark:[&_td]:border-[#2C2C54] [&_td]:px-3 [&_td]:py-2
    [&_a]:text-sky-600 dark:[&_a]:text-[#38BDF8] [&_a]:underline [&_a]:font-semibold
    [&_button]:inline-flex [&_button]:items-center [&_button]:gap-1.5 [&_button]:rounded-lg [&_button]:border [&_button]:border-sky-300 dark:[&_button]:border-[#38BDF8]/40 [&_button]:bg-sky-50 dark:[&_button]:bg-[#0C2542] [&_button]:px-2.5 [&_button]:py-1 [&_button]:mx-0.5 [&_button]:text-xs [&_button]:font-semibold [&_button]:text-sky-800 dark:[&_button]:text-[#E0F2FE] [&_button]:transition hover:[&_button]:bg-sky-100 dark:hover:[&_button]:bg-[#0EA5E9]/30 [&_button]:cursor-pointer
    [&_span[data-tts]]:inline-flex [&_span[data-tts]]:items-center [&_span[data-tts]]:gap-1 [&_span[data-tts]]:rounded-lg [&_span[data-tts]]:border [&_span[data-tts]]:border-sky-300 dark:[&_span[data-tts]]:border-[#38BDF8]/40 [&_span[data-tts]]:bg-sky-50 dark:[&_span[data-tts]]:bg-[#0C2542] [&_span[data-tts]]:px-2 [&_span[data-tts]]:py-0.5 [&_span[data-tts]]:text-xs [&_span[data-tts]]:font-semibold [&_span[data-tts]]:text-sky-800 dark:[&_span[data-tts]]:text-[#E0F2FE] [&_span[data-tts]]:cursor-pointer`;

  // If DOM parsing yielded no sections (plain text fragment or only links), render directly + link cards
  if (sections.length === 0) {
    return (
      <div className={`space-y-4 ${className}`}>
        {sanitized && (
          <div
            onClick={(e) => handleFallbackHtmlClick(e)}
            className={richProseClasses}
            dangerouslySetInnerHTML={{ __html: sanitized }}
          />
        )}
        {renderBlockLinksGrid(blockLinks)}
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Interactive Global Audio & Practice Control Strip (shown when block contains speakable content) */}
      {hasAnyAudioTrigger && (
      <div className="rounded-xl border border-slate-200 dark:border-indigo-400/25 bg-slate-50/90 dark:bg-[#0A0E30] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-slate-800 dark:text-white">
            <Volume2 className="w-4 h-4 text-violet-600 dark:text-cyan-300" />
            Clique em qualquer frase para ouvir
          </span>
          {totalInteractiveItems > 0 && (
            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
              · {practicedCount}/{totalInteractiveItems} praticados
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAccent((a) => (a === 'en-US' ? 'en-GB' : 'en-US'))}
            className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-indigo-400/30 bg-white dark:bg-[#141848] text-slate-800 dark:text-cyan-200 text-[11px] font-bold hover:border-violet-400 cursor-pointer transition-colors"
            title="Alternar sotaque de voz"
          >
            {accent === 'en-GB' ? '🇬🇧 UK' : '🇺🇸 US'}
          </button>

          {[0.75, 0.95, 1.15].map((spd) => (
            <button
              key={spd}
              type="button"
              onClick={() => setRate(spd)}
              className={`px-2 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                Math.abs(rate - spd) < 0.06
                  ? 'border-violet-500 bg-violet-600 text-white'
                  : 'border-slate-300 dark:border-indigo-400/25 bg-white dark:bg-[#141848] text-slate-600 dark:text-indigo-200 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {spd === 0.75 ? '0.75x' : spd === 0.95 ? '1x' : '1.15x'}
            </button>
          ))}

          {playingId && (
            <button
              type="button"
              onClick={handleStopAll}
              className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Square className="w-3 h-3 fill-current" />
              Parar
            </button>
          )}
        </div>
      </div>
      )}

      {/* Distinct Color-Coded Section Cards */}
      {sections.map((section) => {
        const Icon = section.theme.icon;
        const isPlayingSection = playingId === `sec-play-${section.id}`;
        const hasDialogue = section.items.some((it) => it.kind === 'dialogue');
        const speakerIndexMap = new Map<string, number>();

        return (
          <section
            key={section.id}
            className={`rounded-2xl border overflow-hidden transition-colors ${section.theme.container}`}
          >
            {/* Color-Coded Section Header */}
            <div
              className={`px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 ${section.theme.headerBg}`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${section.theme.iconBox}`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h3 className={`font-display font-extrabold text-sm sm:text-base leading-tight ${section.theme.headingText}`}>
                    {section.title}
                  </h3>
                  {section.subtitle && (
                    <p className="text-xs text-slate-600 dark:text-indigo-200/85 mt-0.5">
                      {section.subtitle}
                    </p>
                  )}
                </div>
              </div>

              {section.allEnglishLines.length > 0 && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handlePlaySection(section)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${section.theme.accentBtn}`}
                  >
                    {isPlayingSection ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span>Parar</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>{hasDialogue ? 'Ouvir Conversa (2 Vozes)' : 'Ouvir Seção'}</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Interactive Section Content */}
            <div className="p-4 space-y-2.5">
              {section.items.map((item, itemIdx) => {
                const isDone = Boolean(practicedIds[item.id]);
                const isItemPlaying =
                  playingId === item.id || (isPlayingSection && activeLineIdx === itemIdx);

                // 1. DIALOGUE CARD (Distinct speaker color, click anywhere to listen!)
                if (item.kind === 'dialogue') {
                  const spName = item.speaker || 'Speaker';
                  if (!speakerIndexMap.has(spName)) {
                    speakerIndexMap.set(spName, speakerIndexMap.size);
                  }
                  const spPalette =
                    SPEAKER_COLORS[(speakerIndexMap.get(spName) || 0) % SPEAKER_COLORS.length];

                  return (
                    <div
                      key={item.id}
                      onClick={() => handleSpeakItem(item.id, item.primaryEn)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSpeakItem(item.id, item.primaryEn);
                        }
                      }}
                      className={`rounded-xl border p-3.5 flex items-start justify-between gap-3 cursor-pointer transition-all ${
                        isItemPlaying
                          ? 'ring-2 ring-violet-500 dark:ring-cyan-400 bg-white dark:bg-[#192659] border-violet-400 shadow-md'
                          : `${spPalette.ring} hover:brightness-[0.98] dark:hover:brightness-110`
                      }`}
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold tracking-tight ${spPalette.badge}`}
                          >
                            {spName}
                          </span>
                          <span className="font-display font-bold text-sm sm:text-[15px] text-slate-950 dark:text-white leading-snug">
                            {item.primaryEn}
                          </span>
                        </div>
                        {item.secondaryPt && (
                          <p className="text-xs sm:text-[13px] text-slate-600 dark:text-indigo-200/85 pl-0.5">
                            {item.secondaryPt}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isDone && (
                          <span
                            className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 flex items-center justify-center"
                            title="Praticado"
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </span>
                        )}
                        <span
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                            isItemPlaying
                              ? 'bg-violet-600 text-white'
                              : 'bg-white dark:bg-[#13184A] border border-slate-200 dark:border-indigo-400/30 text-slate-700 dark:text-cyan-200'
                          }`}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">{isItemPlaying ? 'Ouvindo' : 'Ouvir'}</span>
                        </span>
                      </div>
                    </div>
                  );
                }

                // 2. INTERACTIVE QUESTION / PRACTICE CARD (Listen + Type/Practice Answer + Mark Done!)
                if (item.kind === 'question') {
                  const ans = studentAnswers[item.id] || '';
                  const questionCleanEn = item.primaryEn.replace(/^\d+\.\s*/, '').trim();

                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-3.5 space-y-2.5 transition-all ${
                        isDone
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-400/40'
                          : section.theme.highlightCard
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleSpeakItem(item.id, questionCleanEn)}
                          className="text-left flex-1 min-w-0 group cursor-pointer"
                        >
                          <div className="font-display font-extrabold text-sm sm:text-[15px] text-slate-950 dark:text-white group-hover:text-violet-700 dark:group-hover:text-amber-300 transition-colors">
                            {item.primaryEn}
                          </div>
                          {item.hint && (
                            <div className="mt-1 text-xs font-medium text-amber-800 dark:text-amber-200/90">
                              Estrutura sugerida: <span className="font-mono font-bold">{item.hint}</span>
                            </div>
                          )}
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleSpeakItem(item.id, questionCleanEn)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                              isItemPlaying
                                ? 'bg-amber-500 text-[#140D33]'
                                : 'bg-amber-100 dark:bg-amber-500/20 hover:bg-amber-200 dark:hover:bg-amber-500/30 text-amber-900 dark:text-amber-200'
                            }`}
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Ouvir</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setPracticedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                            }
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                              isDone
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-100 dark:bg-[#141848] border border-slate-300 dark:border-indigo-400/30 text-slate-700 dark:text-indigo-200 hover:border-emerald-400'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{isDone ? 'Feito' : 'Marcar'}</span>
                          </button>
                        </div>
                      </div>

                      {/* Interactive Student Practice Answer Input */}
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={ans}
                          onChange={(e) => {
                            const val = e.target.value;
                            setStudentAnswers((prev) => ({ ...prev, [item.id]: val }));
                            if (val.trim().length >= 3) markPracticed(item.id);
                          }}
                          placeholder={
                            item.hint
                              ? `Pratique respondendo em inglês (ex: ${item.hint})`
                              : 'Escreva sua resposta em inglês aqui para praticar...'
                          }
                          className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D1036] border border-slate-300 dark:border-indigo-400/30 focus:border-amber-500 dark:focus:border-amber-400 focus:outline-none text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-indigo-300/60"
                        />
                        {ans.trim().length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleSpeakItem(`ans-${item.id}`, ans)}
                            className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                            title="Ouvir sua resposta em inglês"
                          >
                            <Mic className="w-3.5 h-3.5" />
                            <span>Ouvir minha resposta</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                }

                // 3. CLICKABLE PHRASE / EXPRESSION CARD (Clean EN highlight + PT translation + Audio!)
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSpeakItem(item.id, item.primaryEn)}
                    className={`w-full text-left rounded-xl border p-3.5 flex items-center justify-between gap-3 transition-all cursor-pointer group ${
                      isItemPlaying
                        ? 'ring-2 ring-sky-500 dark:ring-cyan-400 bg-sky-50 dark:bg-[#122658] border-sky-400 shadow-md'
                        : section.theme.highlightCard
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="font-display font-extrabold text-sm sm:text-[15px] text-slate-950 dark:text-white group-hover:text-sky-700 dark:group-hover:text-cyan-300 transition-colors">
                        {item.primaryEn}
                      </div>
                      {item.secondaryPt && (
                        <div className="text-xs sm:text-[13px] text-slate-600 dark:text-indigo-200/85">
                          {item.secondaryPt}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isDone && (
                        <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      )}
                      <span
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                          isItemPlaying
                            ? 'bg-sky-600 text-white'
                            : 'bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-200 group-hover:bg-sky-600 group-hover:text-white'
                        }`}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{isItemPlaying ? 'Ouvindo...' : 'Listen'}</span>
                      </span>
                    </div>
                  </button>
                );
              })}

              {/* Any remaining rich HTML (tables, lists, callouts, custom tags) inside this section */}
              {section.fallbackHtml && (
                <div
                  onClick={(e) => handleFallbackHtmlClick(e, section)}
                  className={richProseClasses}
                  dangerouslySetInnerHTML={{ __html: section.fallbackHtml }}
                />
              )}
            </div>
          </section>
        );
      })}
      {renderBlockLinksGrid(blockLinks)}
    </div>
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
 * and automatic 2-voice dialogue highlighting (Light & Dark mode).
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
    <div className="rounded-2xl border border-cyan-300 dark:border-[#38BDF8]/30 bg-cyan-50/70 dark:bg-[#0A1330]/90 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-cyan-800 dark:text-[#38BDF8]">
          <Headphones className="w-4 h-4" />
          <span>
            {title} ({clips.length})
          </span>
        </div>
        <span className="text-[11px] text-slate-600 dark:text-[#94A3B8]">
          Voz nativa US / UK · Instantâneo
        </span>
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
                  ? 'border-cyan-500 dark:border-[#38BDF8] bg-white dark:bg-[#0F2447]/90 shadow-lg shadow-cyan-500/10'
                  : 'border-slate-200 dark:border-[#25254B] bg-white dark:bg-[#0F0F2B]/90'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => (isThisPlaying && !paused ? handlePause() : handlePlay(clip))}
                    className={`w-9 h-9 shrink-0 rounded-lg flex items-center justify-center font-bold transition cursor-pointer ${
                      isThisPlaying && !paused
                        ? 'bg-cyan-500 text-white dark:text-[#081226]'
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
                      className="w-8 h-8 shrink-0 rounded-lg border border-slate-300 dark:border-[#334155] bg-slate-100 dark:bg-[#141438] text-slate-700 dark:text-[#CBD5E1] hover:text-slate-950 dark:hover:text-white flex items-center justify-center cursor-pointer"
                      title="Parar áudio"
                    >
                      <Square className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {clip.title || `Áudio ${idx + 1}`}
                      </span>
                      {isDialogue && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-violet-100 dark:bg-[#A855F7]/20 text-violet-800 dark:text-[#D8B4FE] border border-violet-300 dark:border-[#A855F7]/30">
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
                    className="px-2 py-1 rounded-md text-[11px] font-bold border border-slate-300 dark:border-[#2C2C54] bg-slate-50 dark:bg-[#141438] text-slate-800 dark:text-[#E0F2FE] hover:border-cyan-500 cursor-pointer"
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
                          ? 'border-cyan-500 bg-cyan-500/20 text-cyan-800 dark:text-[#38BDF8]'
                          : 'border-slate-300 dark:border-[#2C2C54] bg-slate-50 dark:bg-[#141438] text-slate-600 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-white'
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
                    className="px-2 py-1 rounded-md text-[11px] text-slate-600 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-white border border-slate-300 dark:border-[#2C2C54] bg-slate-50 dark:bg-[#141438] cursor-pointer"
                  >
                    {isExpanded ? 'Ocultar texto' : 'Ver texto'}
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div className="mt-2.5 pt-2.5 border-t border-slate-200 dark:border-[#1E293B] space-y-1.5 text-xs text-slate-700 dark:text-[#CBD5F5]">
                  {isDialogue ? (
                    segments.map((seg, sIdx) => (
                      <button
                        key={sIdx}
                        type="button"
                        onClick={() =>
                          speakEnglish(seg.text, {
                            accent,
                            rate,
                            voiceGender: sIdx % 2 === 0 ? 'female' : 'male',
                          })
                        }
                        className={`w-full text-left rounded-lg px-2.5 py-1.5 transition cursor-pointer ${
                          isThisPlaying && activeLineIdx === sIdx
                            ? 'bg-cyan-100 dark:bg-[#38BDF8]/15 border border-cyan-400 text-slate-950 dark:text-white'
                            : 'bg-slate-50 dark:bg-[#121232]/70 hover:bg-cyan-50 dark:hover:bg-[#192252]'
                        }`}
                      >
                        {seg.speaker && (
                          <span className="font-bold text-cyan-700 dark:text-[#38BDF8] mr-1.5">
                            {seg.speaker}:
                          </span>
                        )}
                        <span>{seg.text}</span>
                      </button>
                    ))
                  ) : (
                    <button
                      type="button"
                      onClick={() => handlePlay(clip)}
                      className="w-full text-left leading-relaxed flex items-start gap-2 hover:text-cyan-700 dark:hover:text-cyan-300 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-cyan-600 dark:text-[#38BDF8] shrink-0 mt-0.5" />
                      <span>{clip.text}</span>
                    </button>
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
