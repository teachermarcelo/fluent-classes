import type { CourseModule, LessonSeed } from '../types/lms';

/**
 * Normaliza a sequência exata dos módulos pelo moduleNumber e aplica
 * qualquer ordem personalizada salva pelo Administrador em `moduleOrders[levelKey]`.
 */
export function applyModuleOrder(
  modules: CourseModule[],
  moduleOrders: Record<string, string[]> | undefined,
  levelKey: string
): CourseModule[] {
  const baseSorted = [...modules].sort((a, b) => a.moduleNumber - b.moduleNumber);
  const customOrder = moduleOrders?.[levelKey];
  if (!Array.isArray(customOrder) || customOrder.length === 0) {
    return baseSorted;
  }

  const byId = new Map(baseSorted.map((m) => [m.id, m]));
  const ordered: CourseModule[] = [];
  const used = new Set<string>();

  for (const id of customOrder) {
    const found = byId.get(id);
    if (found && !used.has(found.id)) {
      ordered.push(found);
      used.add(found.id);
    }
  }
  for (const mod of baseSorted) {
    if (!used.has(mod.id)) {
      ordered.push(mod);
    }
  }
  return ordered;
}

/**
 * Coloca aulas gratuitas sempre primeiro no topo, preservando a sequência exata
 * dentro do grupo gratuito e dentro do grupo assinante.
 */
export function sortLessonsFreeFirst<T extends LessonSeed>(
  lessons: T[],
  isFreeFn: (lesson: T) => boolean
): T[] {
  const free: T[] = [];
  const paid: T[] = [];
  for (const lesson of lessons) {
    if (isFreeFn(lesson)) {
      free.push(lesson);
    } else {
      paid.push(lesson);
    }
  }
  return [...free, ...paid];
}

export interface SubjectStripPalette {
  name: string;
  stripBg: string;
  cardBorder: string;
  badgeBg: string;
  headerBg: string;
  dotBg: string;
  textAccent: string;
}

const SUBJECT_STRIP_PALETTES: SubjectStripPalette[] = [
  {
    name: 'emerald',
    stripBg: 'from-emerald-500 via-teal-500 to-green-500',
    cardBorder: 'border-l-emerald-500',
    badgeBg: 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-400/40',
    headerBg: 'bg-emerald-50/80 dark:bg-emerald-500/10',
    dotBg: 'bg-emerald-500',
    textAccent: 'text-emerald-700 dark:text-emerald-300',
  },
  {
    name: 'sky',
    stripBg: 'from-sky-500 via-cyan-500 to-blue-500',
    cardBorder: 'border-l-sky-500',
    badgeBg: 'bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-200 border-sky-300 dark:border-sky-400/40',
    headerBg: 'bg-sky-50/80 dark:bg-sky-500/10',
    dotBg: 'bg-sky-500',
    textAccent: 'text-sky-700 dark:text-sky-300',
  },
  {
    name: 'violet',
    stripBg: 'from-violet-500 via-purple-500 to-indigo-500',
    cardBorder: 'border-l-violet-500',
    badgeBg: 'bg-violet-100 dark:bg-violet-500/20 text-violet-800 dark:text-violet-200 border-violet-300 dark:border-violet-400/40',
    headerBg: 'bg-violet-50/80 dark:bg-violet-500/10',
    dotBg: 'bg-violet-500',
    textAccent: 'text-violet-700 dark:text-violet-300',
  },
  {
    name: 'amber',
    stripBg: 'from-amber-400 via-orange-500 to-yellow-500',
    cardBorder: 'border-l-amber-500',
    badgeBg: 'bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-400/40',
    headerBg: 'bg-amber-50/80 dark:bg-amber-500/10',
    dotBg: 'bg-amber-500',
    textAccent: 'text-amber-700 dark:text-amber-300',
  },
  {
    name: 'fuchsia',
    stripBg: 'from-fuchsia-500 via-pink-500 to-purple-500',
    cardBorder: 'border-l-fuchsia-500',
    badgeBg: 'bg-fuchsia-100 dark:bg-fuchsia-500/20 text-fuchsia-800 dark:text-fuchsia-200 border-fuchsia-300 dark:border-fuchsia-400/40',
    headerBg: 'bg-fuchsia-50/80 dark:bg-fuchsia-500/10',
    dotBg: 'bg-fuchsia-500',
    textAccent: 'text-fuchsia-700 dark:text-fuchsia-300',
  },
  {
    name: 'rose',
    stripBg: 'from-rose-500 via-red-500 to-pink-500',
    cardBorder: 'border-l-rose-500',
    badgeBg: 'bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-200 border-rose-300 dark:border-rose-400/40',
    headerBg: 'bg-rose-50/80 dark:bg-rose-500/10',
    dotBg: 'bg-rose-500',
    textAccent: 'text-rose-700 dark:text-rose-300',
  },
  {
    name: 'indigo',
    stripBg: 'from-indigo-500 via-blue-600 to-violet-600',
    cardBorder: 'border-l-indigo-500',
    badgeBg: 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-200 border-indigo-300 dark:border-indigo-400/40',
    headerBg: 'bg-indigo-50/80 dark:bg-indigo-500/10',
    dotBg: 'bg-indigo-500',
    textAccent: 'text-indigo-700 dark:text-indigo-300',
  },
  {
    name: 'orange',
    stripBg: 'from-orange-500 via-amber-500 to-red-500',
    cardBorder: 'border-l-orange-500',
    badgeBg: 'bg-orange-100 dark:bg-orange-500/20 text-orange-800 dark:text-orange-200 border-orange-300 dark:border-orange-400/40',
    headerBg: 'bg-orange-50/80 dark:bg-orange-500/10',
    dotBg: 'bg-orange-500',
    textAccent: 'text-orange-700 dark:text-orange-300',
  },
];

/**
 * Gera uma paleta visual distinta por assunto/tema/módulo para destacar
 * faixas de assunto automaticamente nas aulas e módulos.
 */
export function getSubjectStripPalette(subjectSeed: string, fallbackIndex = 0): SubjectStripPalette {
  const clean = (subjectSeed || '').trim().toLowerCase();
  if (!clean) {
    return SUBJECT_STRIP_PALETTES[Math.abs(fallbackIndex) % SUBJECT_STRIP_PALETTES.length];
  }
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  return SUBJECT_STRIP_PALETTES[(hash + fallbackIndex) % SUBJECT_STRIP_PALETTES.length];
}

export interface FlashcardColorTheme {
  categoryLabel: string;
  topStrip: string;
  frontCard: string;
  flippedCard: string;
  badge: string;
  wordColor: string;
  translationColor: string;
  listenBtn: string;
}

const FLASHCARD_THEMES: Record<string, FlashcardColorTheme> = {
  verb: {
    categoryLabel: 'Verbo (Ação)',
    topStrip: 'from-emerald-500 to-teal-500',
    frontCard: 'bg-gradient-to-br from-emerald-50 via-white to-teal-50 dark:from-[#0C2625] dark:via-[#0F1B3D] dark:to-[#0C2536] border-emerald-300 dark:border-emerald-400/45 hover:border-emerald-500',
    flippedCard: 'bg-gradient-to-br from-emerald-100 via-teal-50 to-white dark:from-emerald-950/80 dark:via-[#0F2438] dark:to-[#0B1733] border-emerald-500 dark:border-emerald-400',
    badge: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border-emerald-400/40',
    wordColor: 'text-emerald-950 dark:text-emerald-100',
    translationColor: 'text-emerald-700 dark:text-emerald-300',
    listenBtn: 'bg-emerald-600 hover:bg-emerald-500 text-white',
  },
  noun: {
    categoryLabel: 'Substantivo',
    topStrip: 'from-sky-500 to-blue-600',
    frontCard: 'bg-gradient-to-br from-sky-50 via-white to-indigo-50 dark:from-[#0C1D3A] dark:via-[#10173D] dark:to-[#0D1A3B] border-sky-300 dark:border-sky-400/45 hover:border-sky-500',
    flippedCard: 'bg-gradient-to-br from-sky-100 via-blue-50 to-white dark:from-sky-950/80 dark:via-[#111E46] dark:to-[#0B1433] border-sky-500 dark:border-sky-400',
    badge: 'bg-sky-500/15 text-sky-800 dark:text-sky-200 border-sky-400/40',
    wordColor: 'text-sky-950 dark:text-sky-100',
    translationColor: 'text-sky-700 dark:text-cyan-300',
    listenBtn: 'bg-sky-600 hover:bg-sky-500 text-white',
  },
  adjective: {
    categoryLabel: 'Adjetivo',
    topStrip: 'from-amber-400 to-orange-500',
    frontCard: 'bg-gradient-to-br from-amber-50 via-white to-orange-50 dark:from-[#261A10] dark:via-[#1B1538] dark:to-[#241621] border-amber-300 dark:border-amber-400/45 hover:border-amber-500',
    flippedCard: 'bg-gradient-to-br from-amber-100 via-orange-50 to-white dark:from-amber-950/75 dark:via-[#21193F] dark:to-[#181233] border-amber-500 dark:border-amber-400',
    badge: 'bg-amber-500/15 text-amber-900 dark:text-amber-200 border-amber-400/45',
    wordColor: 'text-amber-950 dark:text-amber-100',
    translationColor: 'text-amber-700 dark:text-amber-300',
    listenBtn: 'bg-amber-500 hover:bg-amber-400 text-[#140D33]',
  },
  adverb: {
    categoryLabel: 'Advérbio',
    topStrip: 'from-fuchsia-500 to-purple-600',
    frontCard: 'bg-gradient-to-br from-fuchsia-50 via-white to-purple-50 dark:from-[#24123B] dark:via-[#17133D] dark:to-[#1E1038] border-fuchsia-300 dark:border-fuchsia-400/45 hover:border-fuchsia-500',
    flippedCard: 'bg-gradient-to-br from-fuchsia-100 via-purple-50 to-white dark:from-fuchsia-950/80 dark:via-[#211447] dark:to-[#151033] border-fuchsia-500 dark:border-fuchsia-400',
    badge: 'bg-fuchsia-500/15 text-fuchsia-800 dark:text-fuchsia-200 border-fuchsia-400/40',
    wordColor: 'text-fuchsia-950 dark:text-fuchsia-100',
    translationColor: 'text-fuchsia-700 dark:text-fuchsia-300',
    listenBtn: 'bg-fuchsia-600 hover:bg-fuchsia-500 text-white',
  },
  expression: {
    categoryLabel: 'Expressão / Frase',
    topStrip: 'from-violet-500 to-indigo-600',
    frontCard: 'bg-gradient-to-br from-violet-50 via-white to-purple-50 dark:from-[#1A1344] dark:via-[#141744] dark:to-[#1E1448] border-violet-300 dark:border-violet-400/45 hover:border-violet-500',
    flippedCard: 'bg-gradient-to-br from-violet-100 via-indigo-50 to-white dark:from-violet-950/85 dark:via-[#1B1C54] dark:to-[#111338] border-violet-500 dark:border-violet-400',
    badge: 'bg-violet-500/15 text-violet-800 dark:text-violet-200 border-violet-400/40',
    wordColor: 'text-violet-950 dark:text-violet-100',
    translationColor: 'text-violet-700 dark:text-violet-300',
    listenBtn: 'bg-violet-600 hover:bg-violet-500 text-white',
  },
  connector: {
    categoryLabel: 'Conector / Prep.',
    topStrip: 'from-rose-500 to-pink-600',
    frontCard: 'bg-gradient-to-br from-rose-50 via-white to-pink-50 dark:from-[#29112B] dark:via-[#19133B] dark:to-[#27122D] border-rose-300 dark:border-rose-400/45 hover:border-rose-500',
    flippedCard: 'bg-gradient-to-br from-rose-100 via-pink-50 to-white dark:from-rose-950/80 dark:via-[#24153E] dark:to-[#171133] border-rose-500 dark:border-rose-400',
    badge: 'bg-rose-500/15 text-rose-800 dark:text-rose-200 border-rose-400/40',
    wordColor: 'text-rose-950 dark:text-rose-100',
    translationColor: 'text-rose-700 dark:text-rose-300',
    listenBtn: 'bg-rose-600 hover:bg-rose-500 text-white',
  },
};

const FLASHCARD_FALLBACK_KEYS: readonly string[] = ['noun', 'verb', 'adjective', 'expression', 'adverb', 'connector'];

/**
 * Seleciona cores distintas e ricas para cada flashcard conforme classe gramatical
 * (e alternância pelo índice quando múltiplas cartas têm a mesma classe).
 */
export function getFlashcardColorTheme(partOfSpeech: string, index = 0): FlashcardColorTheme {
  const pos = (partOfSpeech || '').toLowerCase();
  let key: string | null = null;
  if (/verb/.test(pos)) key = 'verb';
  else if (/adj/.test(pos)) key = 'adjective';
  else if (/adv/.test(pos)) key = 'adverb';
  else if (/phrase|expr|idiom|colloc|greet/.test(pos)) key = 'expression';
  else if (/prep|conj|pron|det|art/.test(pos)) key = 'connector';
  else if (/noun|subst/.test(pos)) key = 'noun';

  // Rotate slightly if same category repeats on adjacent cards in a grid
  if (!key) {
    key = FLASHCARD_FALLBACK_KEYS[Math.abs(index) % FLASHCARD_FALLBACK_KEYS.length];
  } else if (index > 0 && index % 4 === 3) {
    const idx = (FLASHCARD_FALLBACK_KEYS.indexOf(key) + (index % 3)) % FLASHCARD_FALLBACK_KEYS.length;
    const alt = FLASHCARD_THEMES[FLASHCARD_FALLBACK_KEYS[idx]];
    return { ...alt, categoryLabel: partOfSpeech || FLASHCARD_THEMES[key].categoryLabel };
  }

  return FLASHCARD_THEMES[key];
}
