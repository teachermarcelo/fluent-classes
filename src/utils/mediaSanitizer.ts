import DOMPurify from 'dompurify';
import {
  DEFAULT_LESSON_SECTION_ORDER,
  type CEFRLevel,
  type CourseCategory,
  type CustomSpeakingData,
  type CustomSpeakingPhrase,
  type LessonMaterialItem,
  type LessonSectionKey,
  type QuizQuestion,
} from '../types/lms';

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

export type BulkCreateMode = 'complete' | 'json' | 'topics' | 'youtube' | 'links' | 'html';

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
  readingHeadline?: string;
  readingText?: string;
  readingPt?: string;
  listeningDialogue?: string;
  transcription?: string;
  writingPromptPt?: string;
  writingModelAnswer?: string;
  focusVocab?: [string, string, string, string, string][];
  customSpeaking?: CustomSpeakingData | null;
  customQuiz?: QuizQuestion[] | null;
  customObjectives?: string[];
  materials?: LessonMaterialItem[];
  sectionOrder?: LessonSectionKey[];
  hiddenSections?: LessonSectionKey[];
  videoUrl?: string;
  youtubeUrl?: string;
  audioUrl?: string;
  htmlContent?: string;
  isFreePreview?: boolean;
  isPublished?: boolean;
}

const CEFR_VALID = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'SPEC', 'KIDS']);
const SECTION_KEY_SET = new Set<LessonSectionKey>(DEFAULT_LESSON_SECTION_ORDER);

export function normalizeSectionKey(raw: string): LessonSectionKey | null {
  const clean = raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (SECTION_KEY_SET.has(clean as LessonSectionKey)) return clean as LessonSectionKey;
  if (clean.includes('video') || clean.includes('aula')) return 'video';
  if (clean.includes('leitura') || clean.includes('read')) return 'reading';
  if (clean.includes('escuta') || clean.includes('audio') || clean.includes('listen')) return 'listening';
  if (clean.includes('fala') || clean.includes('convers') || clean.includes('speak')) return 'speaking';
  if (clean.includes('escrita') || clean.includes('redac') || clean.includes('writ')) return 'writing';
  if (clean.includes('gramat') || clean.includes('gramm')) return 'grammar';
  if (clean.includes('vocab') || clean.includes('expres')) return 'vocabulary';
  if (clean.includes('exerc') || clean.includes('quiz') || clean.includes('ativid')) return 'exercises';
  return null;
}

export function parseSectionList(raw: string): LessonSectionKey[] {
  const keys = raw
    .split(/[,;|/\s]+/)
    .map((s) => normalizeSectionKey(s))
    .filter((k): k is LessonSectionKey => Boolean(k));
  return Array.from(new Set(keys));
}

export function parseVocabLines(raw: string): [string, string, string, string, string][] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split('|').map((s) => s.trim());
      const word = parts[0] || '';
      const translation = parts[1] || word;
      const ipa = parts[2] || `/${word.toLowerCase()}/`;
      const pos = parts[3] || 'expression';
      const example = parts[4] || `Practice using "${word}" in a real English sentence.`;
      return [word, translation, ipa, pos, example] as [string, string, string, string, string];
    })
    .filter((item) => Boolean(item[0]));
}

export function formatVocabLines(vocab?: [string, string, string, string, string][]): string {
  if (!Array.isArray(vocab) || vocab.length === 0) return '';
  return vocab.map(([w, tr, ipa, pos, ex]) => `${w} | ${tr} | ${ipa} | ${pos} | ${ex}`).join('\n');
}

export function parseSpeakingLines(raw: string): CustomSpeakingPhrase[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split('|').map((s) => s.trim());
      return {
        en: parts[0] || '',
        pt: parts[1] || parts[0] || '',
        tipPt: parts[2] || 'Ouça, repita em voz alta e grave sua pronúncia para comparar.',
      };
    })
    .filter((p) => Boolean(p.en));
}

export function formatSpeakingLines(phrases?: CustomSpeakingPhrase[]): string {
  if (!Array.isArray(phrases) || phrases.length === 0) return '';
  return phrases.map((p) => `${p.en} | ${p.pt}${p.tipPt ? ` | ${p.tipPt}` : ''}`).join('\n');
}

/**
 * Format per line:
 * Pergunta em inglês ou português | Opção A ; Opção B ; Opção C ; Opção D | Opção Correta | Explicação PT (opcional)
 */
export function parseQuizLines(raw: string, prefix = 'custom-q'): QuizQuestion[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, idx) => {
      const parts = line.split('|').map((s) => s.trim());
      const prompt = parts[0] || '';
      const rawOptions = (parts[1] || '')
        .split(';')
        .map((o) => o.trim())
        .filter(Boolean);
      const options = rawOptions.length >= 2 ? rawOptions : ['True', 'False'];
      const correctAnswer = parts[2] && options.includes(parts[2]) ? parts[2] : parts[2] || options[0];
      const finalOptions = options.includes(correctAnswer) ? options : [correctAnswer, ...options];
      const explanationPt = parts[3] || 'Revise o conteúdo da aula para fixar esta resposta.';
      return {
        id: `${prefix}-${idx + 1}`,
        skill: 'grammar' as const,
        format: 'multiple_choice' as const,
        prompt,
        options: finalOptions,
        correctAnswer,
        explanationPt,
        topicTag: 'Exercício do Criador',
      };
    })
    .filter((q) => Boolean(q.prompt));
}

export function formatQuizLines(questions?: QuizQuestion[] | null): string {
  if (!Array.isArray(questions) || questions.length === 0) return '';
  return questions
    .map(
      (q) =>
        `${q.prompt} | ${(q.options || [q.correctAnswer]).join(' ; ')} | ${q.correctAnswer} | ${q.explanationPt || ''}`
    )
    .join('\n');
}

export function parseMaterialsLines(raw: string): LessonMaterialItem[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split('|').map((s) => s.trim());
      if (parts.length >= 2) {
        return { label: parts[0], url: parts[1], type: 'link' as const };
      }
      return { label: 'Material Complementar', url: parts[0], type: 'link' as const };
    })
    .filter((m) => isSafeHttpUrl(m.url));
}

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
  if (low.includes('main') || low.includes('cefr') || low.includes('geral') || low.includes('jornada')) {
    return 'main_journey';
  }
  return fallback;
}

function extractInlineRoutingPrefix(
  line: string,
  defaultCategory: CourseCategory,
  defaultCefr: CEFRLevel | 'SPEC' | 'KIDS'
): { rest: string; category: CourseCategory; cefr: CEFRLevel | 'SPEC' | 'KIDS' } {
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

function parseJsonBulkItems(
  rawText: string,
  defaultCategory: CourseCategory,
  defaultCefr: CEFRLevel | 'SPEC' | 'KIDS',
  startModuleNumber: number,
  startLessonNumber: number,
  isFreePreview: boolean,
  isPublished: boolean
): BulkLessonDraft[] | null {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned.startsWith('[') && !cleaned.startsWith('{')) return null;

  try {
    const parsed = JSON.parse(cleaned) as unknown;
    const list: Record<string, unknown>[] = Array.isArray(parsed)
      ? parsed.filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as Record<string, unknown>).lessons)
        ? ((parsed as Record<string, unknown>).lessons as Record<string, unknown>[])
        : parsed && typeof parsed === 'object'
          ? [parsed as Record<string, unknown>]
          : [];

    if (list.length === 0) return null;

    return list.map((obj, idx) => {
      const catRaw = String(obj.category || obj.categoria || '');
      const category = catRaw ? detectCategoryFromTag(catRaw, defaultCategory) : defaultCategory;
      const cefrRaw = String(obj.cefr || obj.nivel || obj.level || defaultCefr).toUpperCase();
      const cefr = CEFR_VALID.has(cefrRaw) ? (cefrRaw as CEFRLevel | 'SPEC' | 'KIDS') : defaultCefr;
      const meta = resolveCourseMeta(category, cefr);

      const vocabRaw = obj.focusVocab || obj.vocabulary || obj.vocabulario;
      let focusVocab: [string, string, string, string, string][] | undefined;
      if (Array.isArray(vocabRaw)) {
        focusVocab = vocabRaw
          .map((v) => {
            if (Array.isArray(v) && v.length >= 2) {
              return [
                String(v[0] || ''),
                String(v[1] || ''),
                String(v[2] || `/${String(v[0] || '').toLowerCase()}/`),
                String(v[3] || 'expression'),
                String(v[4] || ''),
              ] as [string, string, string, string, string];
            }
            if (v && typeof v === 'object') {
              const vo = v as Record<string, unknown>;
              const w = String(vo.word || vo.palavra || '');
              return [
                w,
                String(vo.translationPt || vo.traducao || w),
                String(vo.ipa || `/${w.toLowerCase()}/`),
                String(vo.partOfSpeech || vo.classe || 'expression'),
                String(vo.exampleEn || vo.exemplo || ''),
              ] as [string, string, string, string, string];
            }
            return null;
          })
          .filter((x): x is [string, string, string, string, string] => Boolean(x && x[0]));
      } else if (typeof vocabRaw === 'string') {
        focusVocab = parseVocabLines(vocabRaw);
      }

      let customSpeaking: CustomSpeakingData | null = null;
      const spRaw = obj.customSpeaking || obj.speaking || obj.conversacao;
      if (typeof spRaw === 'string') {
        const phrases = parseSpeakingLines(spRaw);
        if (phrases.length) customSpeaking = { phrases };
      } else if (Array.isArray(spRaw)) {
        const phrases = spRaw
          .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
          .map((p) => ({
            en: String(p.en || p.phrase || ''),
            pt: String(p.pt || p.translation || ''),
            tipPt: p.tipPt ? String(p.tipPt) : undefined,
          }))
          .filter((p) => p.en);
        if (phrases.length) customSpeaking = { phrases };
      } else if (spRaw && typeof spRaw === 'object') {
        const sObj = spRaw as Record<string, unknown>;
        const phrases = Array.isArray(sObj.phrases)
          ? sObj.phrases
              .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
              .map((p) => ({
                en: String(p.en || ''),
                pt: String(p.pt || ''),
                tipPt: p.tipPt ? String(p.tipPt) : undefined,
              }))
              .filter((p) => p.en)
          : [];
        customSpeaking = {
          phrases,
          scenarioPt: sObj.scenarioPt ? String(sObj.scenarioPt) : undefined,
          partnerLineEn: sObj.partnerLineEn ? String(sObj.partnerLineEn) : undefined,
          suggestedResponseEn: sObj.suggestedResponseEn ? String(sObj.suggestedResponseEn) : undefined,
        };
      }

      let customQuiz: QuizQuestion[] | null = null;
      const exRaw = obj.customQuiz || obj.exercises || obj.exercicios || obj.quiz;
      if (typeof exRaw === 'string') {
        const parsedQ = parseQuizLines(exRaw, `json-q-${idx}`);
        if (parsedQ.length) customQuiz = parsedQ;
      } else if (Array.isArray(exRaw)) {
        const mappedQ = exRaw
          .filter((q): q is Record<string, unknown> => Boolean(q && typeof q === 'object'))
          .map((q, qi) => {
            const opts = Array.isArray(q.options) ? q.options.map((o) => String(o)) : ['True', 'False'];
            const corr = String(q.correctAnswer || q.correta || opts[0] || '');
            return {
              id: `json-q-${idx}-${qi + 1}`,
              skill: 'grammar' as const,
              format: 'multiple_choice' as const,
              prompt: String(q.prompt || q.question || q.pergunta || ''),
              options: opts.includes(corr) ? opts : [corr, ...opts],
              correctAnswer: corr,
              explanationPt: String(q.explanationPt || q.explicacao || 'Revise o conteúdo da aula.'),
              topicTag: String(q.topicTag || obj.grammarTopic || 'Exercício'),
            };
          })
          .filter((q) => q.prompt);
        if (mappedQ.length) customQuiz = mappedQ;
      }

      const rawOrder = obj.sectionOrder || obj.ordem;
      const sectionOrder = Array.isArray(rawOrder)
        ? rawOrder.map((k) => normalizeSectionKey(String(k))).filter((k): k is LessonSectionKey => Boolean(k))
        : typeof rawOrder === 'string'
          ? parseSectionList(rawOrder)
          : undefined;

      const rawHidden = obj.hiddenSections || obj.ocultar;
      const hiddenSections = Array.isArray(rawHidden)
        ? rawHidden.map((k) => normalizeSectionKey(String(k))).filter((k): k is LessonSectionKey => Boolean(k))
        : typeof rawHidden === 'string'
          ? parseSectionList(rawHidden)
          : undefined;

      const yt = String(obj.youtubeUrl || obj.youtube || '');
      const vid = String(obj.videoUrl || obj.video || '');
      const aud = String(obj.audioUrl || obj.audio || '');

      return {
        ...meta,
        cefr: meta.resolvedCefr,
        category,
        moduleNumber: Math.max(1, Number(obj.moduleNumber || obj.modulo || startModuleNumber)),
        lessonNumber: Math.max(1, Number(obj.lessonNumber || obj.aula || startLessonNumber + idx)),
        title: String(obj.title || obj.titulo || `Aula ${startLessonNumber + idx}`),
        theme: obj.theme || obj.tema ? String(obj.theme || obj.tema) : undefined,
        grammarTopic: obj.grammarTopic || obj.gramatica ? String(obj.grammarTopic || obj.gramatica) : undefined,
        grammarFormula: obj.grammarFormula || obj.formula ? String(obj.grammarFormula || obj.formula) : undefined,
        grammarNotePt:
          obj.grammarNotePt || obj.explicacaoGramatica || obj.nota
            ? String(obj.grammarNotePt || obj.explicacaoGramatica || obj.nota)
            : undefined,
        readingHeadline:
          obj.readingHeadline || obj.tituloLeitura ? String(obj.readingHeadline || obj.tituloLeitura) : undefined,
        readingText: obj.readingText || obj.leitura || obj.reading ? String(obj.readingText || obj.leitura || obj.reading) : undefined,
        readingPt: obj.readingPt || obj.traducao ? String(obj.readingPt || obj.traducao) : undefined,
        listeningDialogue:
          obj.listeningDialogue || obj.listening || obj.transcricao || obj.transcription
            ? String(obj.listeningDialogue || obj.listening || obj.transcricao || obj.transcription)
            : undefined,
        transcription:
          obj.transcription || obj.transcricao || obj.listeningDialogue || obj.listening
            ? String(obj.transcription || obj.transcricao || obj.listeningDialogue || obj.listening)
            : undefined,
        writingPromptPt:
          obj.writingPromptPt || obj.writing || obj.escrita ? String(obj.writingPromptPt || obj.writing || obj.escrita) : undefined,
        writingModelAnswer:
          obj.writingModelAnswer || obj.modeloEscrita ? String(obj.writingModelAnswer || obj.modeloEscrita) : undefined,
        focusVocab: focusVocab && focusVocab.length > 0 ? focusVocab : undefined,
        customSpeaking,
        customQuiz,
        customObjectives: Array.isArray(obj.customObjectives || obj.objetivos)
          ? ((obj.customObjectives || obj.objetivos) as unknown[]).map((o) => String(o)).filter(Boolean)
          : undefined,
        materials: Array.isArray(obj.materials || obj.materiais)
          ? ((obj.materials || obj.materiais) as Record<string, unknown>[])
              .map((m) => ({ label: String(m.label || 'Material'), url: String(m.url || ''), type: 'link' as const }))
              .filter((m) => isSafeHttpUrl(m.url))
          : undefined,
        sectionOrder: sectionOrder && sectionOrder.length > 0 ? sectionOrder : undefined,
        hiddenSections: hiddenSections && hiddenSections.length > 0 ? hiddenSections : undefined,
        youtubeUrl: isSafeHttpUrl(yt) ? yt : undefined,
        videoUrl: isSafeHttpUrl(vid) ? vid : undefined,
        audioUrl: isSafeHttpUrl(aud) ? aud : undefined,
        htmlContent: obj.htmlContent || obj.html ? String(obj.htmlContent || obj.html) : undefined,
        isFreePreview: typeof obj.isFreePreview === 'boolean' ? obj.isFreePreview : isFreePreview,
        isPublished: typeof obj.isPublished === 'boolean' ? obj.isPublished : isPublished,
      };
    });
  } catch {
    return null;
  }
}

/**
 * Parses creator bulk input into ready-to-save lessons across all 6 modes
 * (complete blocks, structured JSON, topics, YouTube, media links, and HTML).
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

  // Auto-parse JSON whenever mode === 'json' or input is valid JSON array/object
  if (mode === 'json' || trimmed.startsWith('[{') || trimmed.startsWith('```json') || trimmed.startsWith('{"lessons"')) {
    const jsonParsed = parseJsonBulkItems(
      trimmed,
      defaultCategory,
      defaultCefr,
      startModuleNumber,
      startLessonNumber,
      isFreePreview,
      isPublished
    );
    if (jsonParsed) return jsonParsed;
    if (mode === 'json') return [];
  }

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

  // Mode: 'complete' (blocks separated by ---) supporting all 8 modular lesson sections
  const blocks = trimmed
    .split(/\r?\n\s*---\s*\r?\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  blocks.forEach((block, idx) => {
    let category = defaultCategory;
    let cefr = defaultCefr;
    let moduleNumber = startModuleNumber;
    let lessonNumber = startLessonNumber + idx;
    let title = '';
    let theme = '';
    let grammarTopic = '';
    let grammarFormula = '';
    let grammarNotePt = '';
    let readingHeadline = '';
    let readingText = '';
    let readingPt = '';
    let transcription = '';
    let speakingRaw = '';
    let writingPromptPt = '';
    let writingModelAnswer = '';
    let vocabRaw = '';
    let exercisesRaw = '';
    let objectivesRaw = '';
    let materialsRaw = '';
    let orderRaw = '';
    let hiddenRaw = '';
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
        case 'aula': {
          const n = parseInt(val, 10);
          if (Number.isFinite(n) && n >= 1) lessonNumber = n;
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
        case 'tituloleitura':
          readingHeadline = readingHeadline ? `${readingHeadline} ${val}` : val;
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
        case 'speaking':
          speakingRaw = speakingRaw ? `${speakingRaw}\n${val}` : val;
          break;
        case 'writing':
          writingPromptPt = writingPromptPt ? `${writingPromptPt}\n${val}` : val;
          break;
        case 'modeloescrita':
          writingModelAnswer = writingModelAnswer ? `${writingModelAnswer}\n${val}` : val;
          break;
        case 'vocabulario':
          vocabRaw = vocabRaw ? `${vocabRaw}\n${val}` : val;
          break;
        case 'exercicios':
          exercisesRaw = exercisesRaw ? `${exercisesRaw}\n${val}` : val;
          break;
        case 'objetivos':
          objectivesRaw = objectivesRaw ? `${objectivesRaw}\n${val}` : val;
          break;
        case 'materiais':
          materialsRaw = materialsRaw ? `${materialsRaw}\n${val}` : val;
          break;
        case 'ordem':
          orderRaw = orderRaw ? `${orderRaw},${val}` : val;
          break;
        case 'ocultar':
          hiddenRaw = hiddenRaw ? `${hiddenRaw},${val}` : val;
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
        /^(t[ií]tulo|title|n[ií]vel|level|cefr|categoria|category|m[oó]dulo|module|aula|lesson|tema|theme|gram[aá]tica|grammar|f[oó]rmula|formula|nota|explica[çc][aã]o|tituloleitura|readingtitle|texto|leitura|reading|tradu[çc][aã]o|transcri[çc][aã]o|transcription|listening|di[aá]logo|speaking|conversa[çc][aã]o|writing|escrita|modeloescrita|writingmodel|vocabul[aá]rio|vocabulary|exerc[ií]cios|exercises|quiz|objetivos|objectives|materiais|materials|ordem|order|ocultar|hide|youtube|v[ií]deo|video|[aá]udio|audio|html)\s*:\s*(.*)$/i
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
          aula: 'aula',
          lesson: 'aula',
          tema: 'tema',
          theme: 'tema',
          gramatica: 'gramatica',
          grammar: 'gramatica',
          formula: 'formula',
          nota: 'nota',
          explicacao: 'nota',
          tituloleitura: 'tituloleitura',
          readingtitle: 'tituloleitura',
          texto: 'texto',
          leitura: 'texto',
          reading: 'texto',
          traducao: 'traducao',
          transcricao: 'transcricao',
          transcription: 'transcricao',
          listening: 'transcricao',
          dialogo: 'transcricao',
          speaking: 'speaking',
          conversacao: 'speaking',
          writing: 'writing',
          escrita: 'writing',
          modeloescrita: 'modeloescrita',
          writingmodel: 'modeloescrita',
          vocabulario: 'vocabulario',
          vocabulary: 'vocabulario',
          exercicios: 'exercicios',
          exercises: 'exercicios',
          quiz: 'exercicios',
          objetivos: 'objetivos',
          objectives: 'objetivos',
          materiais: 'materiais',
          materials: 'materiais',
          ordem: 'ordem',
          order: 'ordem',
          ocultar: 'ocultar',
          hide: 'ocultar',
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
      title = freeLines[0] || `Aula ${lessonNumber}`;
    }
    if (!readingText && freeLines.length > 1) {
      readingText = freeLines.slice(1).join('\n');
    }

    const focusVocab = vocabRaw ? parseVocabLines(vocabRaw) : undefined;
    const speakingPhrases = speakingRaw ? parseSpeakingLines(speakingRaw) : [];
    const customSpeaking: CustomSpeakingData | null =
      speakingPhrases.length > 0 ? { phrases: speakingPhrases } : null;
    const customQuiz = exercisesRaw ? parseQuizLines(exercisesRaw, `bulk-q-${idx}`) : null;
    const customObjectives = objectivesRaw
      ? objectivesRaw
          .split(/\r?\n/)
          .map((s) => s.replace(/^[-•*]\s*/, '').trim())
          .filter(Boolean)
      : undefined;
    const materials = materialsRaw ? parseMaterialsLines(materialsRaw) : undefined;
    const sectionOrder = orderRaw ? parseSectionList(orderRaw) : undefined;
    const hiddenSections = hiddenRaw ? parseSectionList(hiddenRaw) : undefined;

    const meta = resolveCourseMeta(category, cefr);
    drafts.push({
      ...meta,
      cefr: meta.resolvedCefr,
      category,
      moduleNumber,
      lessonNumber,
      title,
      theme: theme || undefined,
      grammarTopic: grammarTopic || undefined,
      grammarFormula: grammarFormula || undefined,
      grammarNotePt: grammarNotePt || undefined,
      readingHeadline: readingHeadline || undefined,
      readingText: readingText || undefined,
      readingPt: readingPt || undefined,
      transcription: transcription || undefined,
      listeningDialogue: transcription || undefined,
      writingPromptPt: writingPromptPt || undefined,
      writingModelAnswer: writingModelAnswer || undefined,
      focusVocab: focusVocab && focusVocab.length > 0 ? focusVocab : undefined,
      customSpeaking,
      customQuiz: customQuiz && customQuiz.length > 0 ? customQuiz : null,
      customObjectives: customObjectives && customObjectives.length > 0 ? customObjectives : undefined,
      materials: materials && materials.length > 0 ? materials : undefined,
      sectionOrder: sectionOrder && sectionOrder.length > 0 ? sectionOrder : undefined,
      hiddenSections: hiddenSections && hiddenSections.length > 0 ? hiddenSections : undefined,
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

export const BULK_PROMPT_TEMPLATES = {
  blocks: `Atue como professor especialista de inglês (CEFR A1–C2). Crie [QUANTIDADE, ex: 5] aulas completas no formato exato de blocos abaixo, separando cada aula com uma linha contendo apenas "---". Todos os campos são opcionais, mas siga exatamente os nomes das chaves para importação automática:

[A1 | Jornada]
Titulo: Ordering Coffee Like a Native
Modulo: 1
Tema: Café e Rotina
Youtube: https://www.youtube.com/watch?v=EXEMPLO
Audio: https://exemplo.com/audio.mp3
Objetivos:
Pedir bebidas educadamente usando "I would like"
Entender perguntas comuns de atendentes
TituloLeitura: Morning at the Coffee Shop
Reading: Every morning, Lucas visits a small cafe near his office. "Good morning! I would like a medium cappuccino, please," he says with a smile.
Traducao: Todas as manhãs, Lucas visita um pequeno café perto do escritório. "Bom dia! Eu gostaria de um cappuccino médio, por favor", diz ele sorrindo.
Listening: Barista: Good morning! What can I get for you today? Lucas: Hi! I would like a medium cappuccino and a croissant, please. Barista: Anything else? Lucas: No, thank you. How much is it?
Speaking:
I would like a coffee, please. | Eu gostaria de um café, por favor. | Pronuncie "would" como /wʊd/, sem falar o L.
Can I pay by card? | Posso pagar com cartão? | Entonação subindo no final por ser pergunta.
Writing: Escreva um pequeno diálogo de 4 frases pedindo sua bebida e comida favoritas em uma cafeteria.
ModeloEscrita: Good afternoon! I would like an iced tea and a cheese sandwich, please. For here, thank you. How much is it?
Grammar: Polite Requests with "Would like"
Formula: Subject + would like + noun / to + verb
Explicacao: Usamos "would like" para fazer pedidos educados em restaurantes, lojas e reuniões. É mais polido do que "I want".
Vocabulary:
beverage | bebida | /ˈbev.ər.ɪdʒ/ | noun | Would you like a hot beverage?
receipt | recibo | /rɪˈsiːt/ | noun | Here is your receipt, thank you!
to go | para viagem | /tuː ɡoʊ/ | expression | I will take my coffee to go.
Exercises:
Qual forma é mais educada para pedir um café em inglês? | I want coffee ; I would like a coffee, please ; Give me coffee ; Coffee now | I would like a coffee, please | "Would like" é a estrutura padrão de cortesia em inglês.
O que significa "for here or to go"? | Quente ou gelado ; Para consumir aqui ou para viagem ; Com açúcar ou sem ; Dinheiro ou cartão | Para consumir aqui ou para viagem | Expressão muito usada em cafeterias e restaurantes.
HTML: <h3>Dica Cultural</h3><p>Nos EUA e Reino Unido, dizer <strong>"please"</strong> e <strong>"thank you"</strong> faz toda diferença no atendimento.</p>
Ordem: video, reading, listening, speaking, writing, grammar, vocabulary, exercises
---

Regras importantes:
- Use tags no topo de cada bloco: [A1 | Jornada], [A2 | Jornada], [B1 | Business], [B2 | Biblical], [KIDS | Kids].
- Não adicione texto explicativo antes ou depois dos blocos. Entregue apenas o conteúdo pronto para colar.
- Tema das aulas que eu quero agora: [DIGITE AQUI SEUS TEMAS E NÍVEIS]`,

  json: `Atue como professor especialista de inglês. Gere um arquivo JSON válido (apenas o array JSON, sem texto antes ou depois) com [QUANTIDADE, ex: 5] aulas prontas para importação direta na minha plataforma. Siga exatamente esta estrutura:

[
  {
    "category": "main_journey",
    "cefr": "A1",
    "moduleNumber": 1,
    "title": "Introducing Yourself with Confidence",
    "theme": "Apresentações",
    "youtubeUrl": "",
    "audioUrl": "",
    "customObjectives": [
      "Falar nome, profissão e cidade em inglês",
      "Fazer perguntas simples para conhecer pessoas"
    ],
    "readingHeadline": "First Day in London",
    "readingText": "Hello! My name is Clara. I am from Brazil and I am a graphic designer. Nice to meet you!",
    "readingPt": "Olá! Meu nome é Clara. Eu sou do Brasil e sou designer gráfica. Prazer em conhecer você!",
    "listeningDialogue": "Mark: Hi! I am Mark. Where are you from? Clara: Nice to meet you, Mark! I am from Brazil.",
    "customSpeaking": {
      "phrases": [
        { "en": "Nice to meet you!", "pt": "Prazer em conhecer você!", "tipPt": "Junte 'meet you' com som suave." },
        { "en": "I work as a designer.", "pt": "Eu trabalho como designer.", "tipPt": "Sempre use 'a/an' antes de profissões." }
      ],
      "scenarioPt": "Você acabou de chegar a um evento internacional e está se apresentando.",
      "partnerLineEn": "Hi there! Welcome to the event. What is your name and what do you do?",
      "suggestedResponseEn": "Hi! My name is Clara. I am from Brazil and I work as a designer."
    },
    "writingPromptPt": "Escreva 4 frases apresentando seu nome, país, profissão e um hobby.",
    "writingModelAnswer": "Hello! My name is Rafael. I am from Brazil and I work in marketing. In my free time, I love reading.",
    "grammarTopic": "Verb To Be (Present Simple)",
    "grammarFormula": "Subject + am / is / are + complement",
    "grammarNotePt": "Usamos 'am' com I, 'is' com he/she/it e 'are' com you/we/they.",
    "focusVocab": [
      ["hometown", "cidade natal", "/ˈhoʊm.taʊn/", "noun", "My hometown is near the beach."],
      ["profession", "profissão", "/prəˈfeʃ.ən/", "noun", "What is your profession?"],
      ["pleasure", "prazer", "/ˈpleʒ.ər/", "noun", "It is a pleasure to meet you."]
    ],
    "customQuiz": [
      {
        "prompt": "Complete corretamente: She ___ from São Paulo.",
        "options": ["am", "is", "are", "be"],
        "correctAnswer": "is",
        "explanationPt": "Para 'she', o verbo To Be no presente é sempre 'is'."
      }
    ],
    "htmlContent": "<h3>Resumo Rápido</h3><p>Lembre-se: <strong>I am</strong>, <strong>You are</strong>, <strong>He/She is</strong>.</p>",
    "sectionOrder": ["video", "reading", "listening", "speaking", "writing", "grammar", "vocabulary", "exercises"],
    "hiddenSections": []
  }
]

Valores válidos para "category": "main_journey", "business", "biblical", "kids".
Valores válidos para "cefr": "A1", "A2", "B1", "B2", "C1", "C2", "SPEC", "KIDS".
Tema das aulas que eu quero agora: [DIGITE AQUI SEUS TEMAS E NÍVEIS]`,

  topics: `Crie uma lista com [QUANTIDADE, ex: 20] aulas organizadas por nível e categoria no formato de 1 aula por linha, exatamente assim:

[NÍVEL | CATEGORIA] Título da Aula | Tópico Gramatical | Link opcional (YouTube/MP3/MP4)

Exemplo:
[A1 | Jornada] Greetings and Polite Expressions | Verb To Be
[A2 | Jornada] Talking About Last Weekend | Past Simple Regular Verbs
[B1 | Business] Running Productive Status Meetings | Present Perfect
[B2 | Biblical] Parables and Metaphors in English | Reported Speech
[KIDS | Kids] Colors, Animals and Numbers Fun | Singular & Plural

Entregue apenas as linhas prontas para colar no modo "Somente Tópicos".
Temas desejados: [DIGITE AQUI SEUS TEMAS]`,
};

export const BULK_SAMPLE_TXT = `[A1 | Jornada]
Titulo: Ordering Coffee Like a Native
Modulo: 1
Tema: Café e Rotina
Objetivos:
Pedir bebidas educadamente usando "I would like"
Entender perguntas comuns de atendentes
TituloLeitura: Morning at the Coffee Shop
Reading: Every morning, Lucas visits a small cafe near his office. "Good morning! I would like a medium cappuccino, please," he says with a smile.
Traducao: Todas as manhãs, Lucas visita um pequeno café perto do escritório. "Bom dia! Eu gostaria de um cappuccino médio, por favor", diz ele sorrindo.
Listening: Barista: Good morning! What can I get for you today? Lucas: Hi! I would like a medium cappuccino, please.
Speaking:
I would like a coffee, please. | Eu gostaria de um café, por favor. | Pronuncie "would" como /wʊd/.
Can I pay by card? | Posso pagar com cartão? | Suba a entonação no final da frase.
Writing: Escreva um pequeno diálogo pedindo sua bebida favorita em inglês.
ModeloEscrita: Good morning! I would like a medium cappuccino to go, please.
Grammar: Polite Requests with Would Like
Formula: Subject + would like + noun / to + verb
Explicacao: Usamos "would like" para pedidos educados em cafeterias, restaurantes e lojas.
Vocabulary:
beverage | bebida | /ˈbev.ər.ɪdʒ/ | noun | Would you like a hot beverage?
receipt | recibo | /rɪˈsiːt/ | noun | Here is your receipt.
to go | para viagem | /tuː ɡoʊ/ | expression | I will take my coffee to go.
Exercises:
Qual forma é mais educada para pedir café? | I want coffee ; I would like a coffee, please ; Give me coffee | I would like a coffee, please | "Would like" é o padrão de cortesia.
HTML: <h3>Dica Prática</h3><p>Combine sempre com <strong>please</strong> e <strong>thank you</strong>.</p>
Ordem: video, reading, listening, speaking, writing, grammar, vocabulary, exercises
---
[B1 | Business]
Titulo: Leading International Stand-Up Meetings
Modulo: 1
Tema: Reuniões Executivas
Grammar: Present Perfect for Status Updates
Formula: Subject + have/has + past participle
Explicacao: Em reuniões diárias, usamos Present Perfect para relatar tarefas recém-concluídas.
Reading: Good morning everyone. Since yesterday, our team has finished the landing page design and has tested the checkout flow.
Traducao: Bom dia a todos. Desde ontem, nossa equipe finalizou o design da página inicial e testou o fluxo de pagamento.
Listening: Manager: Thanks for joining! What have you completed since yesterday? Ana: We have deployed the new payment update.
Speaking:
We have completed the sprint goals. | Nós concluímos as metas da sprint. | Dê ênfase em "completed".
Today I will focus on testing. | Hoje vou focar nos testes. | Mantenha ritmo firme e claro.
Writing: Escreva uma atualização curta de 3 frases para sua equipe em inglês (ontem, hoje e bloqueios).
Vocabulary:
milestone | marco do projeto | /ˈmaɪl.stoʊn/ | noun | We reached an important milestone today.
blocker | impedimento | /ˈblɒk.ər/ | noun | Do you have any blockers right now?
Exercises:
Qual frase relata uma conquista recente em uma reunião? | We have finished the report ; We finishing the report ; We did finishes | We have finished the report | Use have/has + particípio passado.
`;

export const BULK_SAMPLE_JSON = JSON.stringify(
  [
    {
      category: 'main_journey',
      cefr: 'A1',
      moduleNumber: 1,
      title: 'Introducing Yourself with Confidence',
      theme: 'Apresentações',
      customObjectives: [
        'Falar nome, profissão e cidade em inglês',
        'Fazer perguntas simples para iniciar conversas',
      ],
      readingHeadline: 'First Day in London',
      readingText:
        'Hello! My name is Clara. I am from Brazil and I am a graphic designer. Nice to meet you!',
      readingPt:
        'Olá! Meu nome é Clara. Eu sou do Brasil e sou designer gráfica. Prazer em conhecer você!',
      listeningDialogue:
        'Mark: Hi! I am Mark. Where are you from? Clara: Nice to meet you, Mark! I am from Brazil.',
      customSpeaking: {
        phrases: [
          { en: 'Nice to meet you!', pt: 'Prazer em conhecer você!', tipPt: 'Conecte "meet you" com fluidez.' },
          { en: 'I work as a designer.', pt: 'Eu trabalho como designer.', tipPt: 'Use "a/an" antes de profissões.' },
        ],
        scenarioPt: 'Você está em um evento internacional se apresentando pela primeira vez.',
        partnerLineEn: 'Hi there! What is your name and where are you from?',
        suggestedResponseEn: 'Hi! My name is Clara. I am from Brazil and I work as a designer.',
      },
      writingPromptPt: 'Escreva 4 frases apresentando seu nome, país, profissão e um hobby.',
      writingModelAnswer:
        'Hello! My name is Rafael. I am from Brazil and I work in marketing. In my free time, I love reading.',
      grammarTopic: 'Verb To Be (Present Simple)',
      grammarFormula: 'Subject + am / is / are + complement',
      grammarNotePt: 'Usamos "am" com I, "is" com he/she/it e "are" com you/we/they.',
      focusVocab: [
        ['hometown', 'cidade natal', '/ˈhoʊm.taʊn/', 'noun', 'My hometown is near the beach.'],
        ['profession', 'profissão', '/prəˈfeʃ.ən/', 'noun', 'What is your profession?'],
        ['pleasure', 'prazer', '/ˈpleʒ.ər/', 'noun', 'It is a pleasure to meet you.'],
      ],
      customQuiz: [
        {
          prompt: 'Complete corretamente: She ___ from São Paulo.',
          options: ['am', 'is', 'are', 'be'],
          correctAnswer: 'is',
          explanationPt: 'Para "she", usamos sempre "is".',
        },
      ],
      htmlContent: '<h3>Resumo Visual</h3><p><strong>I am</strong> • <strong>You are</strong> • <strong>He/She is</strong></p>',
      sectionOrder: ['video', 'reading', 'listening', 'speaking', 'writing', 'grammar', 'vocabulary', 'exercises'],
      hiddenSections: [],
    },
  ],
  null,
  2
);
