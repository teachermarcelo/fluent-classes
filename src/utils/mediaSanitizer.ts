import DOMPurify from 'dompurify';
import type { CEFRLevel, CourseCategory } from '../types/lms';

/**
 * Validates that an external URL uses safe http: or https: protocols only.
 */
export function isSafeHttpUrl(raw?: string | null): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Extracts a safe YouTube privacy-enhanced embed URL from any standard YouTube link.
 */
export function extractYouTubeEmbedUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    let videoId: string | null = null;

    if (host === 'youtu.be') {
      videoId = parsed.pathname.slice(1).split('/')[0] || null;
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v');
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.slice('/embed/'.length).split('/')[0] || null;
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.slice('/shorts/'.length).split('/')[0] || null;
      } else if (parsed.pathname.startsWith('/live/')) {
        videoId = parsed.pathname.slice('/live/'.length).split('/')[0] || null;
      }
    }

    if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;
    }
  } catch {
    return null;
  }
  return null;
}

export function isAudioLink(url: string): boolean {
  return /\.(mp3|wav|ogg|m4a|aac|flac)(\?.*)?$/i.test(url.trim());
}

export function isDirectVideoLink(url: string): boolean {
  return /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(url.trim());
}

/**
 * Sanitizes creator-supplied lesson HTML safely via DOMPurify, stripping scripts,
 * inline event handlers, and unsafe URI schemes while preserving rich formatting.
 */
export function sanitizeLessonHtml(rawHtml?: string | null): string {
  if (!rawHtml || typeof rawHtml !== 'string') return '';
  return DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: [
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'hr',
      'strong', 'b', 'em', 'i', 'u', 's', 'mark', 'small', 'span', 'div',
      'ul', 'ol', 'li', 'blockquote', 'pre', 'code',
      'table', 'thead', 'tbody', 'tr', 'th', 'td',
      'a', 'img', 'audio', 'video', 'source', 'figure', 'figcaption', 'details', 'summary',
    ],
    ALLOWED_ATTR: [
      'href', 'target', 'rel', 'src', 'alt', 'title', 'controls', 'width', 'height',
      'class', 'colspan', 'rowspan', 'type',
    ],
    ALLOW_DATA_ATTR: false,
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'style'],
  });
}

export type BulkCreateMode = 'complete' | 'topics' | 'youtube' | 'links' | 'html';

export interface BulkLessonDraft {
  courseId: string;
  category: CourseCategory;
  cefr: CEFRLevel | 'SPEC' | 'KIDS';
  levelId: string;
  moduleNumber: number;
  lessonNumber: number;
  title: string;
  theme?: string;
  grammarTopic?: string;
  grammarFormula?: string;
  grammarNotePt?: string;
  readingText?: string;
  readingPt?: string;
  listeningDialogue?: string;
  transcription?: string;
  writingPromptPt?: string;
  videoUrl?: string;
  youtubeUrl?: string;
  audioUrl?: string;
  htmlContent?: string;
  isFreePreview?: boolean;
  isPublished?: boolean;
}

const CEFR_VALID = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'SPEC', 'KIDS']);

export function resolveCourseMeta(category: CourseCategory, cefr: string): {
  courseId: string;
  levelId: string;
  resolvedCefr: CEFRLevel | 'SPEC' | 'KIDS';
} {
  if (category === 'business') {
    return { courseId: 'business-english', levelId: 'level-business', resolvedCefr: 'SPEC' };
  }
  if (category === 'biblical') {
    return { courseId: 'biblical-english', levelId: 'level-biblical', resolvedCefr: 'SPEC' };
  }
  if (category === 'kids') {
    return { courseId: 'kids-english', levelId: 'level-kids', resolvedCefr: 'KIDS' };
  }
  const clean = cefr.toUpperCase();
  const validMain: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  const finalCefr: CEFRLevel = validMain.includes(clean as CEFRLevel) ? (clean as CEFRLevel) : 'A1';
  return {
    courseId: 'english-master-journey',
    levelId: `level-${finalCefr.toLowerCase()}`,
    resolvedCefr: finalCefr,
  };
}

function detectCategoryFromTag(tag: string, fallback: CourseCategory): CourseCategory {
  const low = tag.toLowerCase();
  if (low.includes('business') || low.includes('negoc')) return 'business';
  if (low.includes('biblic') || low.includes('bíbl')) return 'biblical';
  if (low.includes('kids') || low.includes('infantil')) return 'kids';
  if (low.includes('main') || low.includes('cefr') || low.includes('geral')) return 'main_journey';
  return fallback;
}

function extractInlineRoutingPrefix(
  line: string,
  defaultCategory: CourseCategory,
  defaultCefr: CEFRLevel | 'SPEC' | 'KIDS'
): { rest: string; category: CourseCategory; cefr: CEFRLevel | 'SPEC' | 'KIDS' } {
  // Supports optional prefix like "[A2]" or "[B1 | Business]"
  const match = line.match(/^\[([^\]]+)\]\s*(.*)$/);
  if (!match) return { rest: line, category: defaultCategory, cefr: defaultCefr };

  const tags = match[1].split(/[|,;/]+/).map((t) => t.trim()).filter(Boolean);
  let cat = defaultCategory;
  let cefr = defaultCefr;

  for (const t of tags) {
    const up = t.toUpperCase();
    if (CEFR_VALID.has(up)) {
      cefr = up as CEFRLevel | 'SPEC' | 'KIDS';
    } else {
      cat = detectCategoryFromTag(t, cat);
    }
  }
  return { rest: match[2].trim(), category: cat, cefr };
}

/**
 * Parses creator bulk input into ready-to-save lessons across all 5 optional modes.
 */
export function parseBulkLessonsInput(params: {
  mode: BulkCreateMode;
  rawText: string;
  defaultCategory: CourseCategory;
  defaultCefr: CEFRLevel | 'SPEC' | 'KIDS';
  startModuleNumber: number;
  startLessonNumber: number;
  isFreePreview?: boolean;
  isPublished?: boolean;
}): BulkLessonDraft[] {
  const {
    mode,
    rawText,
    defaultCategory,
    defaultCefr,
    startModuleNumber,
    startLessonNumber,
    isFreePreview = false,
    isPublished = true,
  } = params;

  const trimmed = rawText.trim();
  if (!trimmed) return [];

  const drafts: BulkLessonDraft[] = [];

  if (mode === 'topics') {
    const lines = trimmed
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    lines.forEach((rawLine, idx) => {
      const { rest, category, cefr } = extractInlineRoutingPrefix(rawLine, defaultCategory, defaultCefr);
      const parts = rest.split('|').map((p) => p.trim());
      const title = parts[0] || `Aula ${startLessonNumber + idx}`;
      const grammarTopic = parts[1] || '';
      const maybeLink = parts[2] || '';
      const meta = resolveCourseMeta(category, cefr);
      const draft: BulkLessonDraft = {
        ...meta,
        cefr: meta.resolvedCefr,
        category,
        moduleNumber: startModuleNumber,
        lessonNumber: startLessonNumber + idx,
        title,
        grammarTopic: grammarTopic || undefined,
        isFreePreview,
        isPublished,
      };
      if (maybeLink && isSafeHttpUrl(maybeLink)) {
        if (extractYouTubeEmbedUrl(maybeLink)) draft.youtubeUrl = maybeLink;
        else if (isAudioLink(maybeLink)) draft.audioUrl = maybeLink;
        else draft.videoUrl = maybeLink;
      }
      drafts.push(draft);
    });
    return drafts;
  }

  if (mode === 'youtube' || mode === 'links') {
    const lines = trimmed
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    lines.forEach((rawLine, idx) => {
      const { rest, category, cefr } = extractInlineRoutingPrefix(rawLine, defaultCategory, defaultCefr);
      const parts = rest.split('|').map((p) => p.trim()).filter(Boolean);
      let title = '';
      let url = '';
      let extraTranscript = '';

      if (parts.length >= 2) {
        if (isSafeHttpUrl(parts[0]) && !isSafeHttpUrl(parts[1])) {
          url = parts[0];
          title = parts[1];
        } else {
          title = parts[0];
          url = parts[1];
        }
        if (parts[2]) extraTranscript = parts[2];
      } else {
        const urlMatch = rest.match(/https?:\/\/\S+/i);
        url = urlMatch ? urlMatch[0] : '';
        title = rest.replace(/https?:\/\/\S+/gi, '').replace(/^[-–—:|]+|[-–—:|]+$/g, '').trim();
      }

      if (!title) {
        title = mode === 'youtube'
          ? `Vídeo Aula ${startLessonNumber + idx}`
          : `Aula Multimídia ${startLessonNumber + idx}`;
      }

      const meta = resolveCourseMeta(category, cefr);
      const draft: BulkLessonDraft = {
        ...meta,
        cefr: meta.resolvedCefr,
        category,
        moduleNumber: startModuleNumber,
        lessonNumber: startLessonNumber + idx,
        title,
        transcription: extraTranscript || undefined,
        isFreePreview,
        isPublished,
      };

      if (url && isSafeHttpUrl(url)) {
        if (extractYouTubeEmbedUrl(url)) {
          draft.youtubeUrl = url;
        } else if (isAudioLink(url)) {
          draft.audioUrl = url;
        } else if (isDirectVideoLink(url) || mode === 'links') {
          draft.videoUrl = url;
        }
      }
      drafts.push(draft);
    });
    return drafts;
  }

  if (mode === 'html') {
    const blocks = trimmed
      .split(/(?:\r?\n\s*---\s*\r?\n|<!--\s*aula\s*-->)/i)
      .map((b) => b.trim())
      .filter(Boolean);

    blocks.forEach((block, idx) => {
      const firstLine = block.split(/\r?\n/)[0]?.trim() || '';
      const routing = extractInlineRoutingPrefix(firstLine, defaultCategory, defaultCefr);
      const htmlBody = firstLine.startsWith('[')
        ? [routing.rest, ...block.split(/\r?\n/).slice(1)].filter(Boolean).join('\n')
        : block;
      const headingMatch = htmlBody.match(/<h[1-3][^>]*>([^<]+)<\/h[1-3]>/i);
      const title = headingMatch?.[1]?.trim() || `Aula HTML ${startLessonNumber + idx}`;
      const meta = resolveCourseMeta(routing.category, routing.cefr);
      drafts.push({
        ...meta,
        cefr: meta.resolvedCefr,
        category: routing.category,
        moduleNumber: startModuleNumber,
        lessonNumber: startLessonNumber + idx,
        title,
        htmlContent: htmlBody,
        isFreePreview,
        isPublished,
      });
    });
    return drafts;
  }

  // Mode: 'complete' (blocks separated by ---)
  const blocks = trimmed
    .split(/\r?\n\s*---\s*\r?\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  blocks.forEach((block, idx) => {
    let category = defaultCategory;
    let cefr = defaultCefr;
    let moduleNumber = startModuleNumber;
    let title = '';
    let theme = '';
    let grammarTopic = '';
    let grammarFormula = '';
    let grammarNotePt = '';
    let readingText = '';
    let readingPt = '';
    let transcription = '';
    let videoUrl = '';
    let youtubeUrl = '';
    let audioUrl = '';
    let htmlContent = '';

    const lines = block.split(/\r?\n/);
    let activeKey: string | null = null;
    const freeLines: string[] = [];

    const appendToKey = (key: string, val: string) => {
      switch (key) {
        case 'titulo':
          title = title ? `${title} ${val}` : val;
          break;
        case 'nivel':
          if (CEFR_VALID.has(val.toUpperCase())) cefr = val.toUpperCase() as CEFRLevel | 'SPEC' | 'KIDS';
          break;
        case 'categoria':
          category = detectCategoryFromTag(val, category);
          break;
        case 'modulo': {
          const n = parseInt(val, 10);
          if (Number.isFinite(n) && n >= 1) moduleNumber = n;
          break;
        }
        case 'tema':
          theme = theme ? `${theme} ${val}` : val;
          break;
        case 'gramatica':
          grammarTopic = grammarTopic ? `${grammarTopic} ${val}` : val;
          break;
        case 'formula':
          grammarFormula = grammarFormula ? `${grammarFormula} ${val}` : val;
          break;
        case 'nota':
          grammarNotePt = grammarNotePt ? `${grammarNotePt}\n${val}` : val;
          break;
        case 'texto':
          readingText = readingText ? `${readingText}\n${val}` : val;
          break;
        case 'traducao':
          readingPt = readingPt ? `${readingPt}\n${val}` : val;
          break;
        case 'transcricao':
          transcription = transcription ? `${transcription}\n${val}` : val;
          break;
        case 'youtube':
          if (isSafeHttpUrl(val)) youtubeUrl = val;
          break;
        case 'video':
          if (isSafeHttpUrl(val)) videoUrl = val;
          break;
        case 'audio':
          if (isSafeHttpUrl(val)) audioUrl = val;
          break;
        case 'html':
          htmlContent = htmlContent ? `${htmlContent}\n${val}` : val;
          break;
        default:
          break;
      }
    };

    for (let li = 0; li < lines.length; li++) {
      const rawLine = lines[li];
      if (li === 0 && rawLine.trim().startsWith('[')) {
        const routed = extractInlineRoutingPrefix(rawLine.trim(), category, cefr);
        category = routed.category;
        cefr = routed.cefr;
        if (routed.rest) freeLines.push(routed.rest);
        continue;
      }
      const kv = rawLine.match(
        /^(t[ií]tulo|title|n[ií]vel|level|cefr|categoria|category|m[oó]dulo|module|tema|theme|gram[aá]tica|grammar|f[oó]rmula|formula|nota|texto|leitura|reading|tradu[çc][aã]o|transcri[çc][aã]o|transcription|youtube|v[ií]deo|video|[aá]udio|audio|html)\s*:\s*(.*)$/i
      );
      if (kv) {
        const rawKey = kv[1]
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        const keyMap: Record<string, string> = {
          titulo: 'titulo',
          title: 'titulo',
          nivel: 'nivel',
          level: 'nivel',
          cefr: 'nivel',
          categoria: 'categoria',
          category: 'categoria',
          modulo: 'modulo',
          module: 'modulo',
          tema: 'tema',
          theme: 'tema',
          gramatica: 'gramatica',
          grammar: 'gramatica',
          formula: 'formula',
          nota: 'nota',
          texto: 'texto',
          leitura: 'texto',
          reading: 'texto',
          traducao: 'traducao',
          transcricao: 'transcricao',
          transcription: 'transcricao',
          youtube: 'youtube',
          video: 'video',
          audio: 'audio',
          html: 'html',
        };
        activeKey = keyMap[rawKey] || null;
        if (activeKey && kv[2].trim()) {
          appendToKey(activeKey, kv[2].trim());
        }
      } else if (activeKey) {
        appendToKey(activeKey, rawLine);
      } else if (rawLine.trim()) {
        freeLines.push(rawLine.trim());
      }
    }

    if (!title) {
      title = freeLines[0] || `Aula ${startLessonNumber + idx}`;
    }
    if (!readingText && freeLines.length > 1) {
      readingText = freeLines.slice(1).join('\n');
    }

    const meta = resolveCourseMeta(category, cefr);
    drafts.push({
      ...meta,
      cefr: meta.resolvedCefr,
      category,
      moduleNumber,
      lessonNumber: startLessonNumber + idx,
      title,
      theme: theme || undefined,
      grammarTopic: grammarTopic || undefined,
      grammarFormula: grammarFormula || undefined,
      grammarNotePt: grammarNotePt || undefined,
      readingText: readingText || undefined,
      readingPt: readingPt || undefined,
      transcription: transcription || undefined,
      listeningDialogue: transcription || undefined,
      videoUrl: videoUrl || undefined,
      youtubeUrl: youtubeUrl || undefined,
      audioUrl: audioUrl || undefined,
      htmlContent: htmlContent || undefined,
      isFreePreview,
      isPublished,
    });
  });

  return drafts;
}
