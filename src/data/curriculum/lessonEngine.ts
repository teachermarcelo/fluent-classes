import type {
  CEFRLevel,
  CourseCatalogItem,
  CourseLevel,
  FullLesson,
  LessonSeed,
  QuizQuestion,
  VocabularyItem,
} from '../../types/lms';
import { LEVEL_A1, LEVEL_A2 } from './cefrA1A2.ts';
import { LEVEL_B1 } from './cefrB1.ts';
import { LEVEL_B2 } from './cefrB2.ts';
import { LEVEL_C1, LEVEL_C2 } from './cefrC1C2.ts';
import { BIBLICAL_LEVEL, BUSINESS_LEVEL, KIDS_LEVEL } from './specializations.ts';

/**
 * Guarantee exact pedagogical structure:
 * Every CEFR level (A1–C2) has strictly 10 modules × 6 lessons = 60 lessons (360 total).
 */
function normalizeCEFRLevel(raw: CourseLevel, cefr: CEFRLevel): CourseLevel {
  const trimmedModules = raw.modules.slice(0, 10).map((mod, mIdx) => {
    const moduleNumber = mIdx + 1;
    const lessons = mod.lessons.slice(0, 6).map((l, lIdx) => {
      const lessonNumber = mIdx * 6 + lIdx + 1;
      return {
        ...l,
        id: `${raw.id}-l${lessonNumber}`,
        moduleId: `${raw.id}-m${moduleNumber}`,
        moduleNumber,
        lessonNumber,
        cefr,
        isFreePreview: cefr === 'A1' && lessonNumber <= 3,
      };
    });
    return {
      ...mod,
      id: `${raw.id}-m${moduleNumber}`,
      moduleNumber,
      lessons,
    };
  });

  return {
    ...raw,
    cefr,
    totalLessons: 60,
    workloadHours: 60,
    minPassScore: 60,
    modules: trimmedModules,
  };
}

export const FREE_TRIAL_A1_LESSON_IDS = new Set([
  'level-a1-l1',
  'level-a1-l2',
  'level-a1-l3',
]);

export function isLessonFreeTrial(lesson: {
  id: string;
  cefr?: string;
  lessonNumber?: number;
  isFreePreview?: boolean;
}): boolean {
  if (FREE_TRIAL_A1_LESSON_IDS.has(lesson.id)) return true;
  if (lesson.isFreePreview) return true;
  return lesson.cefr === 'A1' && typeof lesson.lessonNumber === 'number' && lesson.lessonNumber <= 3 && !lesson.id.startsWith('custom-');
}

export const NORMALIZED_CEFR_LEVELS: CourseLevel[] = [
  normalizeCEFRLevel(LEVEL_A1, 'A1'),
  normalizeCEFRLevel(LEVEL_A2, 'A2'),
  normalizeCEFRLevel(LEVEL_B1, 'B1'),
  normalizeCEFRLevel(LEVEL_B2, 'B2'),
  normalizeCEFRLevel(LEVEL_C1, 'C1'),
  normalizeCEFRLevel(LEVEL_C2, 'C2'),
];

export const COURSE_CATALOG: CourseCatalogItem[] = [
  {
    id: 'english-master-journey',
    slug: 'english-master-journey',
    title: 'English Master Journey (A1 ao C2)',
    subtitle: '360 Aulas Estruturadas • 6 Níveis CEFR • 60 Aulas por Nível',
    description:
      'Trilha completa de inglês autodidata seguindo rigorosamente o Quadro Comum Europeu (CEFR): 10 módulos e 60 aulas em cada nível, com exames finais de 40 questões e certificado digital verificável.',
    category: 'main_journey',
    totalLessons: 360,
    levels: NORMALIZED_CEFR_LEVELS,
  },
  {
    id: 'business-english',
    slug: 'business-english',
    title: 'Business English',
    subtitle: '30 Aulas • Carreira Global, Reuniões, Negociação & Liderança',
    description:
      'Domine entrevistas internacionais (método STAR), reuniões em inglês, apresentações executivas, negociações ganha-ganha, e-mails corporativos, vendas consultivas e finanças SaaS.',
    category: 'business',
    totalLessons: 30,
    levels: [BUSINESS_LEVEL],
  },
  {
    id: 'biblical-english',
    slug: 'biblical-english',
    title: 'Biblical English',
    subtitle: '30 Aulas • Escrituras (WEB / KJV em Domínio Público) & Ministério',
    description:
      'Aprenda inglês estudando narrativas do Antigo e Novo Testamento, vocabulário bíblico, oração, louvor, compreensão de sermões, estudo bíblico indutivo e liderança servidora.',
    category: 'biblical',
    totalLessons: 30,
    levels: [BIBLICAL_LEVEL],
  },
  {
    id: 'kids-english',
    slug: 'kids-english',
    title: 'Kids English',
    subtitle: '30 Aulas Lúdicas • Ambiente Seguro LGPD com Controle dos Pais',
    description:
      'Ambiente colorido, seguro, sem anúncios e sem chat público para crianças de 4 a 11 anos aprenderem alfabeto, cores, números, animais, família, frutas, escola, clima e expressões diárias.',
    category: 'kids',
    totalLessons: 30,
    levels: [KIDS_LEVEL],
  },
];

export const ALL_LESSONS_MAP = new Map<string, LessonSeed>();
export const ALL_LESSONS_LIST: LessonSeed[] = [];

for (const course of COURSE_CATALOG) {
  for (const level of course.levels) {
    for (const mod of level.modules) {
      for (const lesson of mod.lessons) {
        ALL_LESSONS_MAP.set(lesson.id, lesson);
        ALL_LESSONS_LIST.push(lesson);
      }
    }
  }
}

export function getCourseBySlug(slug: string): CourseCatalogItem | undefined {
  return COURSE_CATALOG.find((c) => c.slug === slug || c.id === slug);
}

export function getLevelByCefr(cefr: string): CourseLevel | undefined {
  return NORMALIZED_CEFR_LEVELS.find((l) => l.cefr === cefr);
}

export function getAllVocabulary(filterCefr?: string): (VocabularyItem & { lessonId: string; lessonTitle: string })[] {
  const result: (VocabularyItem & { lessonId: string; lessonTitle: string })[] = [];
  for (const lesson of ALL_LESSONS_LIST) {
    if (filterCefr && filterCefr !== 'ALL' && lesson.cefr !== filterCefr) continue;
    lesson.focusVocab.forEach(([word, translationPt, ipa, partOfSpeech, exampleEn], idx) => {
      result.push({
        id: `${lesson.id}-v${idx + 1}`,
        word,
        translationPt,
        ipa,
        partOfSpeech,
        exampleEn,
        examplePt: `Uso contextual da palavra "${word}" (${translationPt}) no tema ${lesson.title}.`,
        cefr: lesson.cefr,
        lessonId: lesson.id,
        lessonTitle: lesson.title,
      });
    });
  }
  return result;
}

function deterministicShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    hash = (hash * 1664525 + 1013904223) >>> 0;
    const j = hash % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const DEFAULT_FALLBACK_VOCAB_TUPLES: [string, string, string, string, string][] = [
  ['practice', 'praticar', '/ˈpræk.tɪs/', 'verb', 'Daily practice builds real fluency.'],
  ['confidence', 'confiança', '/ˈkɒn.fɪ.dəns/', 'noun', 'Speaking aloud grows confidence fast.'],
  ['fluency', 'fluência', '/ˈfluː.ən.si/', 'noun', 'Fluency comes from steady contact.'],
  ['clarity', 'clareza', '/ˈklær.ə.ti/', 'noun', 'Focus on clarity in every sentence.'],
  ['progress', 'progresso', '/ˈprɒɡ.res/', 'noun', 'Celebrate measurable weekly progress.'],
];

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function uniqueOptions(items: string[]): string[] {
  return Array.from(new Set(items.filter((s) => Boolean(s && s.trim()))));
}

/**
 * Hydrates any LessonSeed into a full, pedagogically rich interactive lesson.
 */
export function getFullLesson(lessonId: string, customOverride?: Partial<LessonSeed>): FullLesson | null {
  const baseSeed = ALL_LESSONS_MAP.get(lessonId);
  const seed: LessonSeed | null = baseSeed
    ? { ...baseSeed, ...customOverride }
    : customOverride && customOverride.title
      ? {
          id: lessonId,
          courseId: customOverride.courseId || 'english-master-journey',
          levelId: customOverride.levelId || 'level-a1',
          moduleId: customOverride.moduleId || 'level-a1-m1',
          moduleNumber: customOverride.moduleNumber || 1,
          lessonNumber: customOverride.lessonNumber || 1,
          title: customOverride.title,
          cefr: customOverride.cefr || 'A1',
          theme: customOverride.theme || 'Custom Lesson',
          grammarTopic: customOverride.grammarTopic || 'Core Structure',
          focusVocab:
            Array.isArray(customOverride.focusVocab) && customOverride.focusVocab.length > 0
              ? customOverride.focusVocab
              : DEFAULT_FALLBACK_VOCAB_TUPLES,
          readingHeadline: customOverride.readingHeadline || customOverride.title,
          readingText:
            customOverride.readingText ||
            `Welcome to "${customOverride.title}". Read carefully and observe how the target vocabulary and grammar work together in natural English.`,
          readingPt:
            customOverride.readingPt ||
            `Bem-vindo à aula "${customOverride.title}". Leia com atenção observando o vocabulário e a estrutura gramatical.`,
          listeningDialogue:
            customOverride.listeningDialogue ||
            `Teacher: Today we focus on ${customOverride.title}. Listen closely and repeat each expression aloud.`,
          grammarFormula: customOverride.grammarFormula || 'Subject + Verb + Complement',
          grammarNotePt:
            customOverride.grammarNotePt || 'Observe a ordem natural das palavras em inglês e pratique em voz alta.',
          writingPromptPt:
            customOverride.writingPromptPt || `Escreva um pequeno parágrafo em inglês sobre "${customOverride.title}".`,
          writingModelAnswer: customOverride.writingModelAnswer,
          isFreePreview: Boolean(customOverride.isFreePreview),
          category: customOverride.category,
          videoUrl: customOverride.videoUrl,
          youtubeUrl: customOverride.youtubeUrl,
          audioUrl: customOverride.audioUrl,
          transcription: customOverride.transcription,
          htmlContent: customOverride.htmlContent,
          materials: customOverride.materials,
          customObjectives: customOverride.customObjectives,
          sectionOrder: customOverride.sectionOrder,
          hiddenSections: customOverride.hiddenSections,
          customSpeaking: customOverride.customSpeaking,
          customQuiz: customOverride.customQuiz,
          sectionHtml: customOverride.sectionHtml,
          ttsAudios: customOverride.ttsAudios,
        }
      : null;

  if (!seed) return null;

  const rawVocabTuples =
    Array.isArray(seed.focusVocab) && seed.focusVocab.length > 0
      ? seed.focusVocab
      : DEFAULT_FALLBACK_VOCAB_TUPLES;

  const vocabulary: VocabularyItem[] = rawVocabTuples.map((tuple, idx) => {
    const word = String(tuple?.[0] || DEFAULT_FALLBACK_VOCAB_TUPLES[idx % 5][0]).trim();
    const translationPt = String(tuple?.[1] || word).trim();
    const ipa = String(tuple?.[2] || '').trim();
    const partOfSpeech = String(tuple?.[3] || 'expression').trim();
    const exampleEn = String(tuple?.[4] || `We use "${word}" in natural English conversation.`).trim();
    return {
      id: `${seed.id}-v${idx + 1}`,
      word,
      translationPt,
      ipa,
      partOfSpeech,
      exampleEn,
      examplePt: `Exemplo com "${word}" (${translationPt}).`,
      cefr: seed.cefr,
    };
  });

  // Safe 5-item pool for auto-generated distractors/exercises even when a custom lesson has 1–3 words
  const safePool: VocabularyItem[] = [...vocabulary];
  for (let i = 0; safePool.length < 5 && i < DEFAULT_FALLBACK_VOCAB_TUPLES.length; i++) {
    const [word, translationPt, ipa, partOfSpeech, exampleEn] = DEFAULT_FALLBACK_VOCAB_TUPLES[i];
    if (!safePool.some((v) => v.word.toLowerCase() === word.toLowerCase())) {
      safePool.push({
        id: `${seed.id}-fb${i + 1}`,
        word,
        translationPt,
        ipa,
        partOfSpeech,
        exampleEn,
        examplePt: `Exemplo com "${word}" (${translationPt}).`,
        cefr: seed.cefr,
      });
    }
  }
  while (safePool.length < 5) {
    safePool.push(safePool[safePool.length % vocabulary.length]);
  }

  const [v0, v1, v2, v3, v4] = safePool;
  const targetSentence = (v0.exampleEn || `Practice ${v0.word} every day`).replace(/[.!?]+$/, '');
  const tokens = targetSentence.split(/\s+/).filter(Boolean);
  const scrambled = deterministicShuffle(tokens, `${seed.id}-order`);

  const distractorPool = uniqueOptions([v0.translationPt, v1.translationPt, v2.translationPt, v3.translationPt]);
  const warmUpOptions = deterministicShuffle(distractorPool, `${seed.id}-warm`);

  const grammarExercises = [
    {
      id: `${seed.id}-g1`,
      prompt: `Qual estrutura corresponde ao tópico gramatical "${seed.grammarTopic}" trabalhado nesta aula?`,
      options: deterministicShuffle(
        [
          seed.grammarFormula,
          'Subject + did + verb-ing + always (estrutura incorreta)',
          'Verb + Subject + not + yesterday (ordem inválida)',
          'To + Subject + auxiliary + plural verb',
        ],
        `${seed.id}-g1`
      ),
      correctAnswer: seed.grammarFormula,
      feedbackPt: `Correto! A estrutura central desta aula é: ${seed.grammarFormula}. ${seed.grammarNotePt}`,
    },
    {
      id: `${seed.id}-g2`,
      prompt: `Escolha a frase que aplica "${v1.word}" corretamente no contexto de "${seed.title}":`,
      options: deterministicShuffle(
        [
          v1.exampleEn,
          `Yesterday I ${v1.word} tomorrow always very.`,
          `No ${v1.word} are never goes there.`,
          `She don't ${v1.word}ing to the schedule.`,
        ],
        `${seed.id}-g2`
      ),
      correctAnswer: v1.exampleEn,
      feedbackPt: `Excelente! "${v1.exampleEn}" demonstra o uso natural e gramaticalmente correto de "${v1.word}" (${v1.translationPt}).`,
    },
    {
      id: `${seed.id}-g3`,
      prompt: `No contexto desta aula (${seed.cefr}), qual tradução representa melhor "${v2.word}" (${v2.partOfSpeech})?`,
      options: deterministicShuffle(
        uniqueOptions([v2.translationPt, v0.translationPt, v3.translationPt, v4 ? v4.translationPt : 'nenhuma das anteriores']),
        `${seed.id}-g3`
      ),
      correctAnswer: v2.translationPt,
      feedbackPt: `Perfeito! "${v2.word}" significa "${v2.translationPt}" (${v2.ipa}). Exemplo: ${v2.exampleEn}`,
    },
  ];

  const quiz: QuizQuestion[] = [
    {
      id: `${seed.id}-q1`,
      skill: 'vocabulary',
      format: 'multiple_choice',
      prompt: `Qual é o significado em português de "${v0.word}" (${v0.ipa})?`,
      options: deterministicShuffle(uniqueOptions([v0.translationPt, v1.translationPt, v2.translationPt, v3.translationPt]), `${seed.id}-q1`),
      correctAnswer: v0.translationPt,
      explanationPt: `"${v0.word}" traduz-se como "${v0.translationPt}". Exemplo: ${v0.exampleEn}`,
      topicTag: `${seed.cefr} Vocabulary: ${seed.theme}`,
    },
    {
      id: `${seed.id}-q2`,
      skill: 'grammar',
      format: 'multiple_choice',
      prompt: `Qual opção reflete corretamente o foco gramatical "${seed.grammarTopic}"?`,
      options: deterministicShuffle(
        [
          seed.grammarFormula,
          'Subject + is + base-verb-ed + tomorrow',
          'Do + he/she + verb-s + complement?',
          'Had + verb-ing + without subject',
        ],
        `${seed.id}-q2`
      ),
      correctAnswer: seed.grammarFormula,
      explanationPt: seed.grammarNotePt,
      topicTag: `${seed.cefr} Grammar: ${seed.grammarTopic}`,
    },
    {
      id: `${seed.id}-q3`,
      skill: 'reading',
      format: 'true_false',
      prompt: `Verdadeiro ou Falso: A frase "${v3.exampleEn}" emprega "${v3.word}" no sentido de "${v3.translationPt}".`,
      options: ['Verdadeiro', 'Falso'],
      correctAnswer: 'Verdadeiro',
      explanationPt: `Verdadeiro! "${v3.word}" (${v3.partOfSpeech}) significa "${v3.translationPt}".`,
      topicTag: `${seed.cefr} Reading Comprehension`,
    },
    {
      id: `${seed.id}-q4`,
      skill: 'listening',
      format: 'listening',
      prompt: `Ouça o trecho e identifique qual palavra-chave desta aula aparece no exemplo falado:`,
      audioScript: v4 ? v4.exampleEn : v1.exampleEn,
      options: deterministicShuffle(
        uniqueOptions([v4 ? v4.word : v1.word, v0.word, v2.word, v3.word]),
        `${seed.id}-q4`
      ),
      correctAnswer: v4 ? v4.word : v1.word,
      explanationPt: `O áudio reproduziu: "${v4 ? v4.exampleEn : v1.exampleEn}".`,
      topicTag: `${seed.cefr} Listening Practice`,
    },
    {
      id: `${seed.id}-q5`,
      skill: 'vocabulary',
      format: 'fill_blank',
      prompt: `Complete com a palavra em inglês que significa "${v1.translationPt}": "${v1.exampleEn.replace(new RegExp(escapeRegExp(v1.word), 'i'), '_____')}"`,
      correctAnswer: v1.word,
      explanationPt: `A palavra exata é "${v1.word}" (${v1.translationPt}).`,
      topicTag: `${seed.cefr} Contextual Usage`,
    },
  ];

  const minWords = seed.cefr === 'KIDS' ? 12 : seed.cefr === 'A1' ? 25 : seed.cefr === 'A2' ? 45 : seed.cefr === 'B1' ? 75 : 110;

  // Helper: convert an affirmative English sentence into a natural negative & interrogative example
  const toNaturalNegative = (sentence: string, fallbackWord: string): string => {
    const raw = (sentence || '').trim();
    if (!raw || raw.includes('?') || raw.includes('!')) {
      return `I don't usually forget to use "${fallbackWord}" in real conversations.`;
    }
    const s = raw.replace(/[.]+$/, '');
    if (/^(I|You|We|They|He|She|It|This|That|There)\s+(am|is|are|was|were)\b/i.test(s) && !/\bnot\b/i.test(s)) {
      return `${s.replace(/\b(am|is|are|was|were)\b/i, '$1 not')}.`;
    }
    if (/^(I|You|We|They|He|She|It)\s+(can|will|should|would|could|must)\b/i.test(s) && !/\bnot\b/i.test(s)) {
      return `${s.replace(/\b(can|will|should|would|could|must)\b/i, '$1 not')}.`;
    }
    if (/^(He|She|It)\s+([a-z]+)s\b/.test(s)) {
      return `${s.replace(/^(He|She|It)\s+([a-z]+)s\b/, "$1 doesn't $2")}.`;
    }
    if (/^(I|You|We|They)\s+([a-z]+)\b/.test(s)) {
      return `${s.replace(/^(I|You|We|They)\s+([a-z]+)\b/, "$1 don't $2")}.`;
    }
    return `I don't usually forget to use "${fallbackWord}" in real conversations.`;
  };

  const toNaturalQuestion = (sentence: string, fallbackWord: string): string => {
    const raw = (sentence || '').trim();
    if (raw.endsWith('?') && raw.length >= 8) {
      return raw;
    }
    const s = raw.replace(/[.!?]+$/, '');
    const beMatch = s.match(/^(I|You|We|They|He|She|It)\s+(am|is|are|was|were|can|will|should|would)\s+(.+)$/i);
    if (beMatch) {
      const subj = beMatch[1].toLowerCase() === 'i' ? 'you' : beMatch[1].toLowerCase();
      const aux =
        beMatch[2].toLowerCase() === 'am'
          ? 'Are'
          : beMatch[2].charAt(0).toUpperCase() + beMatch[2].slice(1).toLowerCase();
      return `${aux} ${subj} ${beMatch[3]}?`;
    }
    const thirdMatch = s.match(/^(He|She|It)\s+([a-z]+)s\s+(.+)$/i);
    if (thirdMatch) {
      return `Does ${thirdMatch[1].toLowerCase()} ${thirdMatch[2]} ${thirdMatch[3]}?`;
    }
    const baseMatch = s.match(/^(I|You|We|They)\s+([a-z]+)\s+(.+)$/i);
    if (baseMatch) {
      const subj = baseMatch[1].toLowerCase() === 'i' ? 'you' : baseMatch[1].toLowerCase();
      return `Do ${subj} ${baseMatch[2]} ${baseMatch[3]}?`;
    }
    return `Do you often use "${fallbackWord}" in everyday conversation?`;
  };

  // Build 3 Sentence Builder challenges from real lesson examples
  const sentenceBuilderPool = safePool.slice(0, 3);
  const sentenceBuilders = sentenceBuilderPool.map((item, idx) => {
    const cleanTarget = (item.exampleEn || `I practice ${item.word} every day`).trim().replace(/[.!?]+$/, '');
    const words = cleanTarget.split(/\s+/).filter(Boolean);
    const shuffled = deterministicShuffle(words, `${seed.id}-sb-${idx}`);
    // Ensure scrambled order differs from target whenever possible
    if (shuffled.length > 1 && shuffled.join(' ') === words.join(' ')) {
      const tmp = shuffled[0];
      shuffled[0] = shuffled[shuffled.length - 1];
      shuffled[shuffled.length - 1] = tmp;
    }
    return {
      id: `${seed.id}-sb-${idx + 1}`,
      translationPt: `Monte a frase usando "${item.word}" (${item.translationPt})`,
      targetSentence: cleanTarget,
      scrambledWords: shuffled,
    };
  });

  // Build Matching Pairs (4 to 5 unique vocabulary pairs)
  const matchingPairs = safePool.slice(0, Math.min(5, safePool.length)).map((item, idx) => ({
    id: `${seed.id}-mp-${idx + 1}`,
    leftEn: item.word,
    rightPt: item.translationPt,
    ipa: item.ipa,
  }));

  // Build Word-Bank Cloze (3 contextual fill-in-the-blank items)
  const clozePool = safePool.slice(0, 3);
  const wordBankClozeItems = clozePool.map((item, idx) => {
    const full = item.exampleEn || `We use ${item.word} in this situation.`;
    const regex = new RegExp(`\\b${escapeRegExp(item.word)}\\b`, 'i');
    const match = full.match(regex);
    if (match && match.index !== undefined) {
      return {
        id: `${seed.id}-clz-${idx + 1}`,
        beforeBlank: full.slice(0, match.index),
        afterBlank: full.slice(match.index + match[0].length),
        correctWord: match[0],
        hintPt: item.translationPt,
        fullSentence: full,
      };
    }
    return {
      id: `${seed.id}-clz-${idx + 1}`,
      beforeBlank: `In English, "${item.translationPt}" is expressed as `,
      afterBlank: '.',
      correctWord: item.word,
      hintPt: item.translationPt,
      fullSentence: `In English, "${item.translationPt}" is expressed as ${item.word}.`,
    };
  });
  const clozeWordBank = deterministicShuffle(
    uniqueOptions([...wordBankClozeItems.map((c) => c.correctWord), v3.word, v4.word]),
    `${seed.id}-clz-bank`
  );

  // Build Listening Cloze Challenge (extract lines from listening dialogue or examples)
  const dialogueLines = (seed.listeningDialogue || '')
    .split(/\r?\n/)
    .map((l) => l.replace(/^[A-Za-zÀ-ÿ0-9\s]{1,22}:\s*/, '').trim())
    .filter((l) => l.length >= 16);

  const listeningClozeItems = safePool.slice(0, 3).map((item, idx) => {
    const matchingLine = dialogueLines.find((line) =>
      new RegExp(`\\b${escapeRegExp(item.word)}\\b`, 'i').test(line)
    );
    const sourceSentence = matchingLine || item.exampleEn;
    const regex = new RegExp(`\\b${escapeRegExp(item.word)}\\b`, 'i');
    const found = sourceSentence.match(regex);
    if (found && found.index !== undefined) {
      return {
        id: `${seed.id}-lclz-${idx + 1}`,
        beforeBlank: sourceSentence.slice(0, found.index),
        afterBlank: sourceSentence.slice(found.index + found[0].length),
        answer: found[0],
        fullSentence: sourceSentence,
      };
    }
    const words = sourceSentence.replace(/[.!?]+$/, '').split(/\s+/);
    const pickIdx = Math.max(1, Math.min(words.length - 1, Math.floor(words.length / 2)));
    const pickedWord = words[pickIdx] || item.word;
    return {
      id: `${seed.id}-lclz-${idx + 1}`,
      beforeBlank: `${words.slice(0, pickIdx).join(' ')} `,
      afterBlank: ` ${words.slice(pickIdx + 1).join(' ')}.`,
      answer: pickedWord,
      fullSentence: sourceSentence,
    };
  });
  const listeningWordBank = deterministicShuffle(
    uniqueOptions([...listeningClozeItems.map((c) => c.answer), v3.word]),
    `${seed.id}-lclz-bank`
  );

  // Build Dictation Challenge (2 real audio sentences)
  const dictationItems = [
    {
      id: `${seed.id}-dic-1`,
      audioText: v0.exampleEn,
      hintPt: `Dica: envolve "${v0.translationPt}" (${v0.word})`,
    },
    {
      id: `${seed.id}-dic-2`,
      audioText: v1.exampleEn,
      hintPt: `Dica: envolve "${v1.translationPt}" (${v1.word})`,
    },
  ];

  // Build realistic Brazilian EFL Common Mistake contrast card tailored to this lesson
  const buildCommonMistake = (): { wrongEn: string; rightEn: string; tipPt: string } => {
    const rightEn = v0.exampleEn;
    if (/\bhow are you\b/i.test(rightEn)) {
      return {
        wrongEn: 'Good morning! How you are today?',
        rightEn,
        tipPt: 'Em perguntas com o verbo "to be", o verbo vem ANTES do sujeito ("How are you?", e não "How you are?").',
      };
    }
    if (/\b(don't|doesn't|didn't)\b/i.test(rightEn)) {
      return {
        wrongEn: rightEn.replace(/\b(don't|doesn't|didn't)\b/i, 'no'),
        rightEn,
        tipPt: 'Em inglês, não usamos "no" antes de verbos; use o auxiliar correto (don\'t / doesn\'t / didn\'t).',
      };
    }
    if (/\b(am|is|are)\b/i.test(rightEn)) {
      return {
        wrongEn: rightEn.replace(/\b(am|is|are)\b/i, '').replace(/\s{2,}/g, ' ').trim(),
        rightEn,
        tipPt: `Não omita o verbo "to be" nem traduza ao pé da letra. Siga a estrutura "${seed.grammarFormula}".`,
      };
    }
    return {
      wrongEn: `Is very important to know "${v0.word}" without subject.`,
      rightEn: `It is very important to use "${v0.word}" naturally: ${rightEn}`,
      tipPt: `Em inglês toda frase precisa de sujeito (ex.: "It is...") e da ordem correta da estrutura "${seed.grammarFormula}".`,
    };
  };
  const commonMistake = buildCommonMistake();

  // Free Speaking Production prompts (real communicative output!)
  const freeProductionPrompts = [
    {
      id: `${seed.id}-fp-1`,
      questionEn: `How do you use "${v0.word}" in your daily routine or work?`,
      questionPt: `Responda em inglês falando sobre sua rotina usando "${v0.word}" (${v0.translationPt}).`,
      starterEn: `In my daily life, I usually use ${v0.word} when...`,
      targetWords: [v0.word, v1.word],
    },
    {
      id: `${seed.id}-fp-2`,
      questionEn: `Can you give a real example about "${seed.title}" using "${v2.word}"?`,
      questionPt: `Crie uma frase pessoal em voz alta conectando o tema da aula com "${v2.word}" (${v2.translationPt}).`,
      starterEn: `For me, ${v2.word} is important because...`,
      targetWords: [v2.word, v3.word],
    },
  ];

  // Clickable Writing Sentence Starters
  const sentenceStarters = [
    `In my daily life, ${v0.word} is very important because...`,
    `When I talk about ${seed.title.toLowerCase()}, I usually...`,
    `Another useful example is "${v1.word}", for instance...`,
    `In conclusion, practicing ${v2.word} helps me...`,
  ];

  return {
    id: seed.id,
    courseId: seed.courseId,
    category: seed.category,
    levelId: seed.levelId,
    moduleId: seed.moduleId,
    moduleNumber: seed.moduleNumber,
    lessonNumber: seed.lessonNumber,
    title: seed.title,
    cefr: seed.cefr,
    theme: seed.theme,
    estimatedMinutes: seed.cefr === 'KIDS' ? 15 : 25,
    isFreePreview: isLessonFreeTrial(seed),
    introductionPt: `Bem-vindo à Aula ${seed.lessonNumber} (${seed.cefr}): "${seed.title}". Inserida no tema "${seed.theme}", esta lição segue o ciclo completo Ativação → Apresentação → Atividades Práticas → Produção Real com foco em "${seed.grammarTopic}".`,
    objectivesPt:
      seed.customObjectives && seed.customObjectives.length > 0
        ? seed.customObjectives
        : [
            `Dominar ${vocabulary.length} termos essenciais de "${seed.title}" com pronúncia IPA e uso real.`,
            `Aplicar a estrutura "${seed.grammarTopic}" (${seed.grammarFormula}) em frases afirmativas, negativas e interrogativas.`,
            `Compreender textos e diálogos autênticos de nível ${seed.cefr} sem depender de tradução literal.`,
            `Produzir frases faladas (Role-Play + fala livre com %) e um texto escrito estruturado sobre o tema.`,
          ],
    warmUp: {
      activationHookPt: `Pense na sua rotina antes de começar "${seed.title}": como você já se sente ao falar sobre "${seed.theme}" em inglês?`,
      activationChoicesPt: [
        'Ainda travo e quero aprender as frases essenciais do zero',
        'Entendo algumas palavras, mas preciso destravar na fala',
        'Já consigo me virar e quero soar mais natural e fluente',
      ],
      questionPt: `Aquecimento Rápido: ouça a frase abaixo e escolha o significado exato de "${v0.word}" no contexto:`,
      promptEn: v0.exampleEn,
      options: warmUpOptions,
      correctAnswer: v0.translationPt,
      feedbackPt: `Excelente ativação! "${v0.word}" significa "${v0.translationPt}" (${v0.ipa}). Agora seu cérebro já está pronto para a apresentação!`,
    },
    vocabulary,
    reading: {
      title: seed.readingHeadline,
      passageEn: seed.readingText,
      translationPt: seed.readingPt,
      keyWords: vocabulary.map((v) => v.word),
      questions: [
        {
          id: `${seed.id}-r1`,
          question: `Qual é o foco central do texto "${seed.readingHeadline}"?`,
          options: deterministicShuffle(
            [
              `Aplicar vocabulário de "${seed.title}" e a estrutura ${seed.grammarTopic}.`,
              'Apenas listar datas históricas sem relação com comunicação.',
              'Substituir o inglês por símbolos matemáticos abstratos.',
              'Ignorar contexto ao ler expressões em inglês.',
            ],
            `${seed.id}-r1`
          ),
          correctAnswer: `Aplicar vocabulário de "${seed.title}" e a estrutura ${seed.grammarTopic}.`,
          explanationPt: 'O texto contextualiza o vocabulário e a gramática da aula em uma situação comunicativa real.',
        },
        {
          id: `${seed.id}-r2`,
          question: `Qual palavra do texto tem o significado de "${v0.translationPt}"?`,
          options: deterministicShuffle([v0.word, v1.word, v2.word, v3.word], `${seed.id}-r2`),
          correctAnswer: v0.word,
          explanationPt: `"${v0.word}" aparece no contexto com o sentido de "${v0.translationPt}".`,
        },
        {
          id: `${seed.id}-r3`,
          question: `Qual destas expressões do vocabulário da aula representa "${v1.translationPt}"?`,
          options: deterministicShuffle(uniqueOptions([v1.word, v0.word, v2.word, v3.word]), `${seed.id}-r3`),
          correctAnswer: v1.word,
          explanationPt: `"${v1.word}" (${v1.ipa}) significa "${v1.translationPt}". Exemplo: ${v1.exampleEn}`,
        },
      ],
    },
    listening: {
      title: `Listening Practice: ${seed.title}`,
      contextPt: `Ouça atentamente o diálogo em inglês (ajuste a velocidade entre 0.75x, 1.0x e 1.25x), complete as lacunas ouvindo e depois responda às questões.`,
      scriptEn: seed.listeningDialogue,
      clozeChallenge: {
        wordBank: listeningWordBank,
        items: listeningClozeItems,
      },
      questions: [
        {
          id: `${seed.id}-l1`,
          question: 'Sobre qual tema principal os falantes conversam no áudio?',
          options: deterministicShuffle(
            [
              `${seed.title} (${seed.theme})`,
              'Previsão de marés no Oceano Ártico',
              'Manutenção de motores a vapor do século XIX',
              'Regras de xadrez competitivo',
            ],
            `${seed.id}-l1`
          ),
          correctAnswer: `${seed.title} (${seed.theme})`,
          explanationPt: `O áudio trabalha expressões autênticas ligadas a "${seed.title}".`,
        },
        {
          id: `${seed.id}-l2`,
          question: `Qual termo desta aula é claramente empregado para significar "${v0.translationPt}"?`,
          options: deterministicShuffle([v0.word, v2.word, v3.word, 'umbrella'], `${seed.id}-l2`),
          correctAnswer: v0.word,
          explanationPt: `Você ouviu "${v0.word}" (${v0.translationPt}) contextualizado no diálogo.`,
        },
      ],
    },
    grammar: {
      title: seed.grammarTopic,
      explanationPt: seed.grammarNotePt,
      structure: seed.grammarFormula,
      affirmative: [v0.exampleEn, v1.exampleEn],
      negative: [toNaturalNegative(v0.exampleEn, v0.word), toNaturalNegative(v1.exampleEn, v1.word)],
      interrogative: [toNaturalQuestion(v0.exampleEn, v0.word), toNaturalQuestion(v1.exampleEn, v1.word)],
      commonMistake,
      exercises: grammarExercises,
    },
    speaking: {
      phrases:
        seed.customSpeaking?.phrases && seed.customSpeaking.phrases.length > 0
          ? seed.customSpeaking.phrases.map((p, idx) => ({
              id: `${seed.id}-sp${idx + 1}`,
              en: p.en,
              pt: p.pt || p.en,
              tipPt: p.tipPt || 'Ouça o modelo, repita em voz alta e avalie sua pronúncia em %.',
            }))
          : vocabulary.slice(0, 4).map((item, idx) => ({
              id: `${seed.id}-sp${idx + 1}`,
              en: item.exampleEn,
              pt: `Foco em "${item.word}" (${item.translationPt})`,
              tipPt: `Pronuncie "${item.word}" (${item.ipa}) com clareza e clique em Avaliar Fala (%).`,
            })),
      dialoguePrompt: {
        scenarioPt:
          seed.customSpeaking?.scenarioPt?.trim() ||
          `Simulação de Diálogo (Role-Play ${seed.cefr}) sobre "${seed.title}": ouça a fala do parceiro, responda em voz alta e veja sua precisão em %.`,
        partnerLineEn:
          seed.customSpeaking?.partnerLineEn?.trim() ||
          `Hi! Let's talk about ${seed.title.toLowerCase()}. How do you use "${v0.word}" in your day?`,
        suggestedResponseEn:
          seed.customSpeaking?.suggestedResponseEn?.trim() ||
          `${v0.exampleEn} Also, ${v1.exampleEn}`,
      },
      freeProductionPrompts,
    },
    writing: {
      taskType: seed.cefr === 'C1' || seed.cefr === 'C2' ? 'Ensaio Analítico / Memorando' : seed.cefr === 'KIDS' ? 'Frases Divertidas' : 'Parágrafo Contextualizado',
      promptPt: seed.writingPromptPt,
      promptEn: `Write in English about "${seed.title}" using ${seed.grammarTopic} and at least 3 vocabulary words (${v0.word}, ${v1.word}, ${v2.word}).`,
      minWords,
      rubricCriteriaPt: [
        `Usar corretamente a estrutura "${seed.grammarTopic}".`,
        `Empregar pelo menos 3 palavras do Vocabulary Lab (${v0.word}, ${v1.word}, ${v2.word}).`,
        `Manter coerência, pontuação adequada e atingir ao menos ${minWords} palavras.`,
      ],
      modelAnswerEn:
        seed.writingModelAnswer?.trim() || `${v0.exampleEn} ${v1.exampleEn} ${v2.exampleEn} ${v3.exampleEn}`,
      sentenceStarters,
      targetWords: vocabulary.slice(0, 5).map((v) => v.word),
    },
    interactive: {
      type: seed.lessonNumber % 2 === 1 ? 'sentence_ordering' : 'matching',
      instructionPt:
        seed.lessonNumber % 2 === 1
          ? 'Clique nas palavras na ordem correta para reconstruir a frase em inglês:'
          : 'Associe cada palavra em inglês à sua tradução exata em português:',
      sentenceTarget: targetSentence,
      scrambledWords: scrambled,
      pairs: vocabulary.slice(0, 4).map((v) => ({ left: v.word, right: v.translationPt })),
    },
    activitiesPack: {
      sentenceBuilders,
      matchingPairs,
      wordBankCloze: {
        wordBank: clozeWordBank,
        items: wordBankClozeItems,
      },
      dictationItems,
    },
    quiz:
      Array.isArray(seed.customQuiz) && seed.customQuiz.length > 0
        ? seed.customQuiz.map((q, idx) => ({
            ...q,
            id: q.id || `${seed.id}-cq${idx + 1}`,
            skill: q.skill || 'vocabulary',
            format: q.format || 'multiple_choice',
            topicTag: q.topicTag || seed.grammarTopic,
            explanationPt: q.explanationPt || 'Revise o conteúdo da aula para consolidar esta resposta.',
          }))
        : quiz,
    summaryPt: [
      `Vocabulário fixado: ${vocabulary.map((v) => `${v.word} (${v.translationPt})`).join(', ')}.`,
      `Estrutura gramatical aplicada: ${seed.grammarTopic} — ${seed.grammarFormula}.`,
      `Próximo passo recomendado: revise seus flashcards em 24h e pratique no Speaking Lab.`,
    ],
    kidsSongLyric: seed.kidsSongLyric,
    videoUrl: seed.videoUrl,
    youtubeUrl: seed.youtubeUrl,
    audioUrl: seed.audioUrl,
    transcription: seed.transcription || seed.listeningDialogue,
    htmlContent: seed.htmlContent,
    materials: seed.materials,
    sectionOrder: seed.sectionOrder,
    hiddenSections: seed.hiddenSections,
    sectionHtml: seed.sectionHtml,
    ttsAudios: seed.ttsAudios,
  };
}

/**
 * SM-2 Spaced Repetition calculation helper
 * quality: 0 (Again), 3 (Hard), 4 (Good), 5 (Easy/Mastered)
 */
export function calculateNextSM2(
  prevEase: number,
  prevInterval: number,
  prevReps: number,
  quality: number
): { easeFactor: number; intervalDays: number; repetitions: number; status: 'learning' | 'mastered'; nextReviewAt: string } {
  let ease = prevEase || 2.5;
  let reps = prevReps || 0;
  let interval = prevInterval || 1;

  if (quality < 3) {
    reps = 0;
    interval = 1;
  } else {
    if (reps === 0) interval = 1;
    else if (reps === 1) interval = 6;
    else interval = Math.round(interval * ease);
    reps += 1;
  }

  ease = Math.max(1.3, Number((ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))).toFixed(2)));
  const status: 'learning' | 'mastered' = reps >= 3 || quality === 5 ? 'mastered' : 'learning';
  const nextDate = new Date(Date.now() + interval * 24 * 60 * 60 * 1000).toISOString();

  return {
    easeFactor: ease,
    intervalDays: interval,
    repetitions: reps,
    status,
    nextReviewAt: nextDate,
  };
}
