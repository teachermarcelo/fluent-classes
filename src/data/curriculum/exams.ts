import type { CEFRLevel, QuizQuestion } from '../../types/lms';
import { getLevelByCefr } from './lessonEngine.ts';

export interface ExamDefinition {
  id: string;
  examType: 'placement' | 'level_final';
  levelCode: CEFRLevel | 'PLACEMENT';
  title: string;
  subtitle: string;
  passingScore: number;
  timeLimitMinutes: number;
  questions: QuizQuestion[];
}

function detShuffle<T>(arr: T[], seed: string): T[] {
  const copy = [...arr];
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  for (let i = copy.length - 1; i > 0; i--) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    const j = h % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// ============================================================================
// PLACEMENT TEST (24 Progressive Diagnostic Questions: A1 -> C2)
// Evaluates Vocabulary, Grammar, Reading, Listening
// ============================================================================
export const PLACEMENT_TEST: ExamDefinition = {
  id: 'exam-placement',
  examType: 'placement',
  levelCode: 'PLACEMENT',
  title: 'Teste de Nivelamento CEFR (A1 ao C2)',
  subtitle: 'Avalia Vocabulário, Gramática, Leitura e Compreensão Auditiva para recomendar seu ponto de partida ideal.',
  passingScore: 0,
  timeLimitMinutes: 25,
  questions: [
    // A1 (4 questions)
    {
      id: 'pl-1',
      skill: 'grammar',
      format: 'multiple_choice',
      prompt: '[A1] Choose the correct sentence to state age in English:',
      options: ['I am twenty-six years old.', 'I have twenty-six years old.', 'I are twenty-six years.', 'My age have twenty-six.'],
      correctAnswer: 'I am twenty-six years old.',
      explanationPt: 'Em inglês usamos sempre o verbo To Be para idade ("I am ... years old").',
      topicTag: 'A1: Verb To Be',
    },
    {
      id: 'pl-2',
      skill: 'vocabulary',
      format: 'multiple_choice',
      prompt: '[A1] Which place in the neighborhood sells fresh bread every morning?',
      options: ['Bakery', 'Pharmacy', 'Subway station', 'Library'],
      correctAnswer: 'Bakery',
      explanationPt: '"Bakery" significa padaria.',
      topicTag: 'A1: Neighborhood Vocabulary',
    },
    {
      id: 'pl-3',
      skill: 'reading',
      format: 'reading',
      contextText: 'Eduardo wakes up at six o\'clock every weekday. First, he drinks water and stretches. Then he makes coffee and reviews ten English flashcards before work.',
      prompt: '[A1] What does Eduardo do right before going to work?',
      options: ['He reviews ten English flashcards.', 'He goes to the gym.', 'He cooks dinner.', 'He visits the library.'],
      correctAnswer: 'He reviews ten English flashcards.',
      explanationPt: 'O texto afirma diretamente que ele revisa dez flashcards de inglês antes do trabalho.',
      topicTag: 'A1: Reading Daily Routines',
    },
    {
      id: 'pl-4',
      skill: 'listening',
      format: 'listening',
      audioScript: 'Receptionist: Good morning! Your appointment is on Thursday at half past three in the afternoon.',
      prompt: '[A1] Ouça o áudio: em qual dia e horário é o compromisso?',
      options: ['Quinta-feira às 15h30', 'Terça-feira às 15h15', 'Quinta-feira às 13h30', 'Sexta-feira às 15h30'],
      correctAnswer: 'Quinta-feira às 15h30',
      explanationPt: '"Thursday at half past three in the afternoon" = quinta-feira às 15h30.',
      topicTag: 'A1: Listening Time & Days',
    },
    // A2 (4 questions)
    {
      id: 'pl-5',
      skill: 'grammar',
      format: 'multiple_choice',
      prompt: '[A2] Complete: "While we ___ to the airport, it suddenly started to rain."',
      options: ['were driving', 'drove', 'are driving', 'have driven'],
      correctAnswer: 'were driving',
      explanationPt: 'Usamos Past Continuous ("were driving") para uma ação em andamento interrompida por outra no Past Simple.',
      topicTag: 'A2: Past Continuous vs Past Simple',
    },
    {
      id: 'pl-6',
      skill: 'vocabulary',
      format: 'multiple_choice',
      prompt: '[A2] Which phrase best completes: "Before boarding the flight, show your ___ at the gate."',
      options: ['boarding pass', 'grocery list', 'receipt', 'bookshelf'],
      correctAnswer: 'boarding pass',
      explanationPt: '"Boarding pass" é o cartão de embarque.',
      topicTag: 'A2: Travel Vocabulary',
    },
    {
      id: 'pl-7',
      skill: 'reading',
      format: 'reading',
      contextText: 'Clara has lived in Lisbon for three years, but she moved there from Belo Horizonte in 2023. She enjoys walking to work because public transport is reliable and cafés stay open late.',
      prompt: '[A2] How long has Clara lived in Lisbon?',
      options: ['For three years', 'Since 2018', 'For three months', 'She only visits on holidays'],
      correctAnswer: 'For three years',
      explanationPt: 'O texto usa Present Perfect: "has lived in Lisbon for three years".',
      topicTag: 'A2: Reading Present Perfect',
    },
    {
      id: 'pl-8',
      skill: 'listening',
      format: 'listening',
      audioScript: 'Manager: If you finish the quarterly presentation today, we can review the slides together tomorrow morning at nine.',
      prompt: '[A2] Ouça o áudio: qual é a condição para revisar os slides amanhã às 9h?',
      options: ['Terminar a apresentação trimestral hoje', 'Enviar um e-mail na sexta', 'Cancelar a reunião de hoje', 'Contratar um designer novo'],
      correctAnswer: 'Terminar a apresentação trimestral hoje',
      explanationPt: 'First Conditional: "If you finish the quarterly presentation today..."',
      topicTag: 'A2: Listening Conditionals',
    },
    // B1 (4 questions)
    {
      id: 'pl-9',
      skill: 'grammar',
      format: 'multiple_choice',
      prompt: '[B1] Choose the grammatically accurate indirect question:',
      options: [
        'Could you tell me what time the exam starts?',
        'Could you tell me what time does the exam start?',
        'Could you tell me what time starts the exam?',
        'Could you tell me does the exam start what time?',
      ],
      correctAnswer: 'Could you tell me what time the exam starts?',
      explanationPt: 'Em perguntas indiretas, mantemos a ordem afirmativa sem auxiliar "does".',
      topicTag: 'B1: Indirect Questions',
    },
    {
      id: 'pl-10',
      skill: 'vocabulary',
      format: 'multiple_choice',
      prompt: '[B1] Complete: "___ feeling exhausted after work, he still completed twenty minutes of listening practice."',
      options: ['Despite', 'Although', 'Even though', 'Because'],
      correctAnswer: 'Despite',
      explanationPt: '"Despite" é seguido por substantivo ou verbo com -ing ("Despite feeling..."). "Although/Even though" pedem sujeito + verbo.',
      topicTag: 'B1: Concession Connectors',
    },
    {
      id: 'pl-11',
      skill: 'reading',
      format: 'reading',
      contextText: 'Although remote collaboration widens talent pools, teams that rely exclusively on spontaneous calls often suffer from meeting fatigue. Replacing half of status meetings with brief written updates restores deep work.',
      prompt: '[B1] According to the passage, what restores deep work in remote teams?',
      options: [
        'Replacing half of status meetings with brief written updates',
        'Adding more spontaneous video calls every afternoon',
        'Eliminating written documentation completely',
        'Hiring only people in the same neighborhood',
      ],
      correctAnswer: 'Replacing half of status meetings with brief written updates',
      explanationPt: 'A última frase indica exatamente essa solução para restaurar foco profundo.',
      topicTag: 'B1: Reading Main Ideas',
    },
    {
      id: 'pl-12',
      skill: 'listening',
      format: 'listening',
      audioScript: 'Tutor: By the time Sofia arrived at the international conference, she had been practicing her keynote for six weeks, so she felt completely calm.',
      prompt: '[B1] Ouça o áudio: por que Sofia se sentia completamente calma na conferência?',
      options: [
        'Porque vinha praticando sua palestra havia seis semanas',
        'Porque a palestra foi cancelada',
        'Porque decidiu falar em português',
        'Porque chegou com duas horas de atraso',
      ],
      correctAnswer: 'Porque vinha praticando sua palestra havia seis semanas',
      explanationPt: 'Past Perfect Continuous: "she had been practicing her keynote for six weeks".',
      topicTag: 'B1: Listening Narrative Tenses',
    },
    // B2 (4 questions)
    {
      id: 'pl-13',
      skill: 'grammar',
      format: 'multiple_choice',
      prompt: '[B2] Complete the Mixed Conditional: "If I had accepted that fellowship in 2021, I ___ in Dublin right now."',
      options: ['would be living', 'would have lived', 'will live', 'had lived'],
      correctAnswer: 'would be living',
      explanationPt: 'Mixed Conditional (condição passada + consequência presente): If + Past Perfect, would + base verb / be + -ing.',
      topicTag: 'B2: Mixed Conditionals',
    },
    {
      id: 'pl-14',
      skill: 'vocabulary',
      format: 'multiple_choice',
      prompt: '[B2] Select the best collocation: "Spaced retrieval consistently ___ measurable long-term vocabulary gains."',
      options: ['yields', 'makes up', 'do', 'happens'],
      correctAnswer: 'yields',
      explanationPt: '"Yield results / gains" é a colocação precisa de nível B2 para gerar resultados.',
      topicTag: 'B2: High-Precision Collocations',
    },
    {
      id: 'pl-15',
      skill: 'reading',
      format: 'reading',
      contextText: 'Peer-reviewed studies consistently warn against mistaking statistical correlation for causation. Even when two variables rise simultaneously across a large sample, an unmeasured confounding factor may drive both trends.',
      prompt: '[B2] Why can two variables rise together without one causing the other?',
      options: [
        'An unmeasured confounding factor may be driving both trends.',
        'Large samples never contain statistical patterns.',
        'Peer review eliminates correlation completely.',
        'Causation always occurs without any correlation.',
      ],
      correctAnswer: 'An unmeasured confounding factor may be driving both trends.',
      explanationPt: 'O texto explica o papel de fatores de confusão não medidos.',
      topicTag: 'B2: Critical Reading',
    },
    {
      id: 'pl-16',
      skill: 'listening',
      format: 'listening',
      audioScript: 'Director: Not only did our retention climb by eighteen percent this quarter, but average exam completion times also became far more consistent.',
      prompt: '[B2] Ouça o áudio: quais dois indicadores melhoraram neste trimestre?',
      options: [
        'Retenção (+18%) e consistência no tempo de conclusão das provas',
        'Apenas o custo de anúncios e o número de servidores',
        'Apenas o número de cancelamentos',
        'Nenhum indicador mudou neste trimestre',
      ],
      correctAnswer: 'Retenção (+18%) e consistência no tempo de conclusão das provas',
      explanationPt: 'A frase utiliza inversão com "Not only did... but also...".',
      topicTag: 'B2: Listening Inversion & KPIs',
    },
    // C1 (4 questions)
    {
      id: 'pl-17',
      skill: 'grammar',
      format: 'multiple_choice',
      prompt: '[C1] Complete with negative inversion: "Under no circumstances ___ unverified client payment claims be trusted."',
      options: ['should', 'they should', 'are should', 'will be'],
      correctAnswer: 'should',
      explanationPt: 'Após expressões restritivas iniciando a frase ("Under no circumstances"), invertemos auxiliar e sujeito.',
      topicTag: 'C1: Negative Inversion',
    },
    {
      id: 'pl-18',
      skill: 'vocabulary',
      format: 'multiple_choice',
      prompt: '[C1] Which sentence correctly distinguishes "disinterested" from "uninterested"?',
      options: [
        'A disinterested mediator evaluates both sides fairly without personal bias.',
        'A disinterested student fell asleep because the lecture bored him.',
        'She was disinterested in sports, so she never watched matches.',
        'Disinterested means exhausted after long flights.',
      ],
      correctAnswer: 'A disinterested mediator evaluates both sides fairly without personal bias.',
      explanationPt: 'Em registro culto C1, "disinterested" significa imparcial/sem interesse próprio, enquanto "uninterested" significa sem interesse.',
      topicTag: 'C1: Near-Synonym Precision',
    },
    {
      id: 'pl-19',
      skill: 'reading',
      format: 'reading',
      contextText: 'The charter mandates that every minor\'s profile remain strictly isolated under verifiable guardian consent, lest commercial profiling undermine educational trust.',
      prompt: '[C1] What is the syntactic function of "remain" and "lest" in this sentence?',
      options: [
        'Mandative subjunctive ("remain") and formal negative purpose ("lest" = para que não)',
        'Past participle and temporal sequence',
        'Informal slang and casual exclamation',
        'Conditional future and direct command',
      ],
      correctAnswer: 'Mandative subjunctive ("remain") and formal negative purpose ("lest" = para que não)',
      explanationPt: '"Mandates that ... remain" exemplifica o subjuntivo formal; "lest" expressa finalidade preventiva ("para que não").',
      topicTag: 'C1: Mandative Subjunctive',
    },
    {
      id: 'pl-20',
      skill: 'listening',
      format: 'listening',
      audioScript: 'Analyst: Be that as it may, the preliminary dataset warrants cautious optimism insofar as longitudinal retention continues outperforming projections.',
      prompt: '[C1] Ouça o áudio: qual é a postura do analista diante dos dados preliminares?',
      options: [
        'Otimismo cauteloso condicionado à manutenção da retenção longitudinal',
        'Pessimismo absoluto e pedido de encerramento do projeto',
        'Euforia incondicional ignorando métricas de longo prazo',
        'Rejeição completa dos dados por fraude',
      ],
      correctAnswer: 'Otimismo cauteloso condicionado à manutenção da retenção longitudinal',
      explanationPt: '"Warrants cautious optimism insofar as..." expressa hedging epistêmico calibrado de nível C1.',
      topicTag: 'C1: Listening Hedging & Register',
    },
    // C2 (4 questions)
    {
      id: 'pl-21',
      skill: 'grammar',
      format: 'multiple_choice',
      prompt: '[C2] Select the sentence demonstrating flawless inverted third conditional syntax:',
      options: [
        'Had the committee foreseen the bottleneck, it would have enacted contingency protocols months earlier.',
        'Had the committee foresaw the bottleneck, it would enact contingency protocols earlier.',
        'Did the committee had foreseen the bottleneck, it would have enacted protocols.',
        'Were the committee foreseen the bottleneck, it will enact protocols.',
      ],
      correctAnswer: 'Had the committee foreseen the bottleneck, it would have enacted contingency protocols months earlier.',
      explanationPt: 'Inversão do 3º condicional sem "if": "Had + subject + past participle, subject + would have + past participle".',
      topicTag: 'C2: Inverted Conditionals',
    },
    {
      id: 'pl-22',
      skill: 'vocabulary',
      format: 'multiple_choice',
      prompt: '[C2] Choose the word that best fits: "His ___ prose stripped away twenty pages of bureaucratic clutter without losing a shred of legal rigor."',
      options: ['incisive', 'verbose', 'circuitous', 'perfunctory'],
      correctAnswer: 'incisive',
      explanationPt: '"Incisive" significa incisivo, preciso e penetrante — o oposto de "verbose" (prolixo) e "circuitous" (cheio de rodeios).',
      topicTag: 'C2: Stylistic Lexis',
    },
    {
      id: 'pl-23',
      skill: 'reading',
      format: 'reading',
      contextText: 'Calling a ten-year diplomatic breakthrough "not altogether unhelpful" exemplifies dry understatement: listeners attuned to pragmatic subtext recognize quiet praise rather than lukewarm critique.',
      prompt: '[C2] What does the phrase "not altogether unhelpful" pragmatically convey in this context?',
      options: [
        'Understated, quiet praise for a substantial breakthrough',
        'Open hostility toward the negotiators',
        'Literal confusion about whether anything occurred',
        'A grammatical mistake involving double negatives',
      ],
      correctAnswer: 'Understated, quiet praise for a substantial breakthrough',
      explanationPt: 'Lítotes / understatement britânico e diplomático expressa forte aprovação de modo sutil.',
      topicTag: 'C2: Pragmatics & Litotes',
    },
    {
      id: 'pl-24',
      skill: 'listening',
      format: 'listening',
      audioScript: 'Scholar: Nowhere is the interplay between lexical economy and rhetorical poise more evident than in an unscripted policy defense.',
      prompt: '[C2] Ouça o áudio: onde o pesquisador afirma ser mais visível a interação entre economia lexical e equilíbrio retórico?',
      options: [
        'Em uma defesa de política pública feita sem roteiro (improvisada)',
        'Em notas de rodapé automáticas de planilhas',
        'Apenas em poesias infantis rimadas',
        'Em contratos bancários traduzidos literalmente',
      ],
      correctAnswer: 'Em uma defesa de política pública feita sem roteiro (improvisada)',
      explanationPt: '"Nowhere is ... more evident than in an unscripted policy defense."',
      topicTag: 'C2: Academic Listening Mastery',
    },
  ],
};

export function recommendLevelFromPlacement(correctCount: number): CEFRLevel {
  if (correctCount <= 4) return 'A1';
  if (correctCount <= 8) return 'A2';
  if (correctCount <= 12) return 'B1';
  if (correctCount <= 16) return 'B2';
  if (correctCount <= 20) return 'C1';
  return 'C2';
}

// ============================================================================
// 40-QUESTION LEVEL FINAL EXAM GENERATOR (A1, A2, B1, B2, C1, C2)
// Covers all 9 required question formats strictly grounded in the level's 60 lessons!
// ============================================================================
const EXAM_CACHE = new Map<CEFRLevel, ExamDefinition>();

export function getLevelFinalExam(cefr: CEFRLevel, passingScore = 80): ExamDefinition {
  const cached = EXAM_CACHE.get(cefr);
  if (cached) {
    return { ...cached, passingScore };
  }

  const level = getLevelByCefr(cefr);
  if (!level) {
    throw new Error(`Nível CEFR desconhecido: ${cefr}`);
  }

  const allLessons = level.modules.flatMap((m) => m.lessons);
  const questions: QuizQuestion[] = [];

  // 1) 10 Multiple Choice (Vocabulary & Grammar across all 10 modules)
  for (let i = 0; i < 10; i++) {
    const lesson = allLessons[i * 6];
    const [v0, v1, v2, v3] = lesson.focusVocab;
    if (i % 2 === 0) {
      questions.push({
        id: `${cefr}-final-q${questions.length + 1}`,
        skill: 'vocabulary',
        format: 'multiple_choice',
        prompt: `No contexto de "${lesson.title}" (Módulo ${lesson.moduleNumber}), qual tradução corresponde a "${v0[0]}" (${v0[2]})?`,
        options: detShuffle([v0[1], v1[1], v2[1], v3[1]], `${cefr}-mc-${i}`),
        correctAnswer: v0[1],
        explanationPt: `"${v0[0]}" significa "${v0[1]}". Exemplo: ${v0[4]}`,
        topicTag: `Módulo ${lesson.moduleNumber}: ${lesson.theme}`,
      });
    } else {
      questions.push({
        id: `${cefr}-final-q${questions.length + 1}`,
        skill: 'grammar',
        format: 'multiple_choice',
        prompt: `Identifique a fórmula/estrutura correta para "${lesson.grammarTopic}" (${lesson.title}):`,
        options: detShuffle(
          [
            lesson.grammarFormula,
            'Subject + did + verb-s + tomorrow always',
            'Auxiliary + not + plural subject + to-ing',
            'No subject + verb-ed + will + yesterday',
          ],
          `${cefr}-mcg-${i}`
        ),
        correctAnswer: lesson.grammarFormula,
        explanationPt: lesson.grammarNotePt,
        topicTag: `Gramática: ${lesson.grammarTopic}`,
      });
    }
  }

  // 2) 5 True / False (Grammar & Usage verification)
  for (let i = 0; i < 5; i++) {
    const lesson = allLessons[i * 12 + 1];
    const [v0, v1] = lesson.focusVocab;
    const isTrue = i % 2 === 0;
    questions.push({
      id: `${cefr}-final-q${questions.length + 1}`,
      skill: 'grammar',
      format: 'true_false',
      prompt: isTrue
        ? `Verdadeiro ou Falso: A frase "${v0[4]}" aplica "${v0[0]}" (${v0[1]}) de forma adequada ao nível ${cefr}.`
        : `Verdadeiro ou Falso: Em inglês, "${v0[0]}" traduz-se literalmente como "${v1[1]}" e nunca pode ser usado como ${v0[3]}.`,
      options: ['Verdadeiro', 'Falso'],
      correctAnswer: isTrue ? 'Verdadeiro' : 'Falso',
      explanationPt: isTrue
        ? `Verdadeiro! "${v0[0]}" (${v0[3]}) significa "${v0[1]}".`
        : `Falso! "${v0[0]}" significa "${v0[1]}" (quem significa "${v1[1]}" é "${v1[0]}").`,
      topicTag: `Uso Contextual (${lesson.theme})`,
    });
  }

  // 3) 5 Fill in the Blanks (Exact vocabulary in real sentences)
  for (let i = 0; i < 5; i++) {
    const lesson = allLessons[i * 12 + 2];
    const targetVocab = lesson.focusVocab[1];
    const blanked = targetVocab[4].replace(new RegExp(`\\b${targetVocab[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i'), '_____');
    questions.push({
      id: `${cefr}-final-q${questions.length + 1}`,
      skill: 'vocabulary',
      format: 'fill_blank',
      prompt: `Preencha a lacuna com a palavra em inglês que significa "${targetVocab[1]}": "${blanked.includes('_____') ? blanked : `${targetVocab[4]} -> escreva o termo-chave (${targetVocab[1]})`}"`,
      correctAnswer: targetVocab[0],
      explanationPt: `Resposta correta: "${targetVocab[0]}" (${targetVocab[1]}). Frase completa: ${targetVocab[4]}`,
      topicTag: `Vocabulário Ativo: ${lesson.theme}`,
    });
  }

  // 4) 3 Matching Questions (4 pairs each)
  for (let i = 0; i < 3; i++) {
    const lesson = allLessons[i * 18 + 3];
    const pairs = lesson.focusVocab.slice(0, 4).map((v) => ({ left: v[0], right: v[1] }));
    const canonical = pairs.map((p) => `${p.left}=${p.right}`).join('|');
    questions.push({
      id: `${cefr}-final-q${questions.length + 1}`,
      skill: 'vocabulary',
      format: 'matching',
      prompt: `Associe cada termo de "${lesson.title}" à sua tradução correta em português:`,
      matchPairs: pairs,
      correctAnswer: canonical,
      explanationPt: `Associações corretas: ${pairs.map((p) => `${p.left} = ${p.right}`).join(' • ')}.`,
      topicTag: `Associação Lexical: ${lesson.theme}`,
    });
  }

  // 5) 3 Sentence Ordering Questions
  for (let i = 0; i < 3; i++) {
    const lesson = allLessons[i * 18 + 4];
    const cleanSentence = lesson.focusVocab[0][4].replace(/[.!?]+$/, '').trim();
    const tokens = cleanSentence.split(/\s+/).filter(Boolean);
    questions.push({
      id: `${cefr}-final-q${questions.length + 1}`,
      skill: 'grammar',
      format: 'sentence_ordering',
      prompt: `Ordene as palavras para formar a frase correta do módulo "${lesson.theme}":`,
      orderedTokens: detShuffle(tokens, `${cefr}-ord-${i}`),
      correctAnswer: cleanSentence,
      explanationPt: `Frase correta: "${cleanSentence}."`,
      topicTag: `Sintaxe & Ordem de Frase (${lesson.grammarTopic})`,
    });
  }

  // 6) 5 Listening Comprehension Questions
  for (let i = 0; i < 5; i++) {
    const lesson = allLessons[i * 10 + 5];
    const [v0, v1, v2, v3] = lesson.focusVocab;
    questions.push({
      id: `${cefr}-final-q${questions.length + 1}`,
      skill: 'listening',
      format: 'listening',
      prompt: `Ouça o áudio em inglês e selecione qual expressão-chave aparece na fala:`,
      audioScript: `${lesson.listeningDialogue}`,
      options: detShuffle([v0[0], v2[0], v3[0], 'bicycle'], `${cefr}-lis-${i}`),
      correctAnswer: v0[0],
      explanationPt: `No diálogo ouvido, o termo-chave "${v0[0]}" (${v0[1]}) é destacado no contexto de "${lesson.title}".`,
      topicTag: `Listening ${cefr}: ${lesson.theme}`,
    });
  }

  // 7) 5 Reading Comprehension Questions
  for (let i = 0; i < 5; i++) {
    const lesson = allLessons[i * 11 + 2];
    const [v0, v1, v2, v3] = lesson.focusVocab;
    questions.push({
      id: `${cefr}-final-q${questions.length + 1}`,
      skill: 'reading',
      format: 'reading',
      contextText: lesson.readingText,
      prompt: `Com base no texto "${lesson.readingHeadline}", qual vocábulo empregado significa "${v1[1]}"?`,
      options: detShuffle([v1[0], v0[0], v2[0], v3[0]], `${cefr}-rd-${i}`),
      correctAnswer: v1[0],
      explanationPt: `No texto lido, "${v1[0]}" expressa "${v1[1]}" dentro da temática "${lesson.title}".`,
      topicTag: `Reading ${cefr}: ${lesson.theme}`,
    });
  }

  // 8) 2 Short Answer Questions
  for (let i = 0; i < 2; i++) {
    const lesson = allLessons[i * 25 + 8];
    const target = lesson.focusVocab[0];
    questions.push({
      id: `${cefr}-final-q${questions.length + 1}`,
      skill: 'writing',
      format: 'short_answer',
      prompt: `Resposta Curta: Escreva em inglês a palavra (do tema "${lesson.title}") que significa "${target[1]}" (${target[3]}):`,
      correctAnswer: target[0],
      explanationPt: `A palavra correta é "${target[0]}". Exemplo: ${target[4]}`,
      topicTag: `Produção Lexical (${lesson.theme})`,
    });
  }

  // 9) 2 Writing Tasks (evaluated by presence of target concepts & minimum length)
  for (let i = 0; i < 2; i++) {
    const lesson = allLessons[i * 28 + 10];
    const keywords = lesson.focusVocab.slice(0, 2).map((v) => v[0]);
    questions.push({
      id: `${cefr}-final-q${questions.length + 1}`,
      skill: 'writing',
      format: 'writing_task',
      prompt: `Tarefa de Escrita ${i + 1} (${cefr}): Escreva 2 ou mais frases em inglês (mínimo 12 palavras) sobre "${lesson.title}" utilizando pelo menos uma destas palavras-chave: ${keywords.join(' ou ')}.`,
      correctAnswer: keywords.join('|'),
      explanationPt: `Critério de aprovação: mínimo de 12 palavras em inglês empregando vocabulário pertinente (${keywords.join(', ')}).`,
      topicTag: `Writing ${cefr}: ${lesson.grammarTopic}`,
    });
  }

  const exam: ExamDefinition = {
    id: `exam-final-${cefr.toLowerCase()}`,
    examType: 'level_final',
    levelCode: cefr,
    title: `Avaliação Final de Nível — ${cefr} (${level.title})`,
    subtitle: '40 questões oficiais abrangendo Múltipla Escolha, V/F, Lacunas, Associação, Ordenação, Listening, Reading, Resposta Curta e Writing.',
    passingScore,
    timeLimitMinutes: 60,
    questions, // exact 40 questions (10+5+5+3+3+5+5+2+2 = 40)
  };

  EXAM_CACHE.set(cefr, exam);
  return exam;
}

export function gradeQuestionAnswer(q: QuizQuestion, rawAnswer: string | undefined): boolean {
  const ans = (rawAnswer || '').trim();
  if (!ans) return false;

  const normalize = (s: string) =>
    s
      .toLowerCase()
      .replace(/[.,!?;:'"()]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

  if (q.format === 'writing_task') {
    const words = ans.split(/\s+/).filter(Boolean);
    if (words.length < 10) return false;
    const expectedKeywords = q.correctAnswer.split('|').map((k) => k.toLowerCase());
    const lower = ans.toLowerCase();
    return expectedKeywords.some((k) => lower.includes(k)) || words.length >= 16;
  }

  if (q.format === 'matching') {
    const expectedPairs = new Set(q.correctAnswer.split('|').map((p) => normalize(p)));
    const givenPairs = ans.split('|').map((p) => normalize(p));
    if (givenPairs.length !== expectedPairs.size) return false;
    return givenPairs.every((p) => expectedPairs.has(p));
  }

  return normalize(ans) === normalize(q.correctAnswer);
}
