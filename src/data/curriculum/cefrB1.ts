import type { CourseLevel, CourseModule, LessonSeed } from '../../types/lms';

export type VocabTuple = [string, string, string, string, string];
export type CompactLesson = [string, string, string, string, VocabTuple[]];
export interface CompactModule {
  title: string;
  theme: string;
  description: string;
  lessons: CompactLesson[];
}

export function buildLevelFromCompact(
  levelId: string,
  courseId: string,
  cefr: 'B1' | 'B2' | 'C1' | 'C2' | 'SPEC' | 'KIDS',
  title: string,
  subtitle: string,
  description: string,
  modules: CompactModule[],
  workloadHours = 60
): CourseLevel {
  let lessonCounter = 0;
  const builtModules: CourseModule[] = modules.map((mod, mIdx) => {
    const moduleNumber = mIdx + 1;
    const moduleId = `${levelId}-m${moduleNumber}`;
    const lessons: LessonSeed[] = mod.lessons.map(([lTitle, grammarTopic, grammarFormula, grammarNotePt, vocab]) => {
      lessonCounter += 1;
      const [v0, v1, v2, v3, v4] = vocab;
      const readingText =
        cefr === 'C1' || cefr === 'C2'
          ? `Mastery of "${lTitle}" demands stylistic control, lexical subtlety, and precision in ${grammarTopic}. Observe how advanced discourse deploys "${v0[0]}" (${v0[3]}) and "${v1[0]}" with calibrated register: ${v0[4]} Moreover, ${v1[4]} Integrating "${grammarFormula}" alongside terms such as "${v2[0]}" and "${v3[0]}" distinguishes proficient argumentation: ${v2[4]} Ultimately, ${v4[4]}`
          : `In this ${cefr} lesson on "${lTitle}", you practice combining ${grammarTopic} with natural high-value vocabulary including "${v0[0]}" and "${v1[0]}". Consider real usage: ${v0[4]} In addition, ${v1[4]} When you apply "${grammarFormula}" accurately, ${v2[4]} Remember also: ${v3[4]} ${v4[4]}`;
      const readingPt = `Nesta aula (${cefr}) sobre "${lTitle}", você trabalha "${grammarTopic}" integrado a vocabulário essencial como "${v0[0]}" (${v0[1]}), "${v1[0]}" (${v1[1]}), "${v2[0]}" (${v2[1]}) e "${v3[0]}" (${v3[1]}). Leia o texto observando a estrutura "${grammarFormula}".`;
      const listeningDialogue = `Host: Welcome to our session on "${lTitle}". Let's examine how "${v0[0]}" works in real English. ${v0[4]} Guest: Great example! I also notice how often "${v1[0]}" appears. ${v1[4]} Host: And what should learners keep in mind about "${v2[0]}"? Guest: ${v2[4]} Above all, ${v4[4]}`;
      const writingPromptPt =
        cefr === 'C1' || cefr === 'C2'
          ? `Redija um texto analítico ou parecer executivo (160–220 palavras) em inglês sobre "${lTitle}", aplicando "${grammarTopic}" e utilizando os termos ${vocab.map((v) => v[0]).join(', ')}.`
          : `Escreva um parágrafo estruturado (90–140 palavras) em inglês sobre "${lTitle}", praticando "${grammarTopic}" e aplicando pelo menos 3 palavras do Vocabulary Lab (${v0[0]}, ${v1[0]}, ${v2[0]}).`;

      return {
        id: `${levelId}-l${lessonCounter}`,
        courseId,
        levelId,
        moduleId,
        moduleNumber,
        lessonNumber: lessonCounter,
        title: lTitle,
        cefr,
        theme: mod.theme,
        grammarTopic,
        focusVocab: vocab,
        readingHeadline: `${cefr} Focus: ${lTitle}`,
        readingText,
        readingPt,
        listeningDialogue,
        grammarFormula,
        grammarNotePt,
        writingPromptPt,
      };
    });
    return {
      id: moduleId,
      levelId,
      moduleNumber,
      title: mod.title,
      theme: mod.theme,
      description: mod.description,
      lessons,
    };
  });

  return {
    id: levelId,
    courseId,
    cefr,
    title,
    subtitle,
    description,
    totalLessons: lessonCounter,
    workloadHours,
    minPassScore: 80,
    modules: builtModules,
  };
}

const B1_MODULES: CompactModule[] = [
  {
    title: 'Present Perfect Continuous & Personal Growth',
    theme: 'Ongoing Habits & Reflections',
    description: 'Descreva ações contínuas desde o passado até agora e fale sobre evolução pessoal.',
    lessons: [
      ['What Have You Been Working On?', 'Present Perfect Continuous', 'have/has + been + verb-ing', 'Enfatiza a duração de uma ação iniciada no passado que continua relevante no presente.', [
        ['consistently', 'consistentemente', '/kənˈsɪs.tənt.li/', 'adverb', 'She has been practicing speaking consistently since April.'],
        ['dedication', 'dedicação', '/ˌded.ɪˈkeɪ.ʃən/', 'noun', 'Real dedication turns modest daily steps into fluency.'],
        ['recently', 'ultimamente', '/ˈriː.sənt.li/', 'adverb', 'I have been reading short science essays recently.'],
        ['breakthrough', 'avanço decisivo', '/ˈbreɪk.θruː/', 'noun', 'After months of listening, he experienced a sudden breakthrough.'],
        ['stamina', 'resistência mental', '/ˈstæm.ɪ.nə/', 'noun', 'Reading longer chapters builds real stamina in English.'],
      ]],
      ['Present Perfect Simple vs Continuous', 'Result vs Duration Focus', 'have read 3 books (result) vs have been reading all afternoon (duration)', 'Use Simple para quantidade concluída e Continuous para tempo dedicado ao processo.', [
        ['accomplish', 'realizar / cumprir', '/əˈkɒm.plɪʃ/', 'verb', 'We have accomplished four major milestones this quarter.'],
        ['overtime', 'hora extra', '/ˈoʊ.vər.taɪm/', 'noun', 'The team has been working overtime to polish the release.'],
        ['outcome', 'desfecho', '/ˈaʊt.kʌm/', 'noun', 'Focus on steady habits rather than only the final outcome.'],
        ['exhausting', 'exaustivo', '/ɪɡˈzɔː.stɪŋ/', 'adjective', 'Although the sprint was exhausting, everyone learned quickly.'],
        ['steady', 'constante / firme', '/ˈsted.i/', 'adjective', 'Steady daily study has produced measurable progress.'],
      ]],
      ['Overcoming Learning Plateaus', 'Used to vs Be/Get Used To', 'be/get used to + noun / verb-ing', '"Used to + verbo" indica hábito passado; "be/get used to + -ing" indica estar ou ficar acostumado.', [
        ['plateau', 'platô / estagnação', '/plæˈtoʊ/', 'noun', 'Every intermediate learner eventually navigates a temporary plateau.'],
        ['accustomed', 'acostumado', '/əˈkʌs.təmd/', 'adjective', 'You quickly get used to hearing natural native speed.'],
        ['immersion', 'imersão', '/ɪˈmɜːr.ʒən/', 'noun', 'Daily audio immersion trains comprehension effortlessly.'],
        ['adapt', 'adaptar-se', '/əˈdæpt/', 'verb', 'Learners adapt faster when they welcome honest feedback.'],
        ['persevere', 'perseverar', '/ˌpɜːr.səˈvɪr/', 'verb', 'Those who persevere through B1 gain genuine independence.'],
      ]],
      ['Past Perfect: Sequencing Earlier Events', 'Past Perfect Simple (had + V3)', 'By the time + Past Simple, Subject + had + past participle', 'Indica a ação concluída ANTES de outro ponto de referência no passado.', [
        ['prior to', 'antes de', '/ˈpraɪ.ər tuː/', 'preposition', 'Prior to moving abroad, he had already completed B1.'],
        ['realize', 'dar-se conta', '/ˈrɪə.laɪz/', 'verb', 'When she reached the gate, she realized she had left her adapter.'],
        ['arrange', 'providenciar', '/əˈreɪndʒ/', 'verb', 'They had arranged airport pickup before the flight landed.'],
        ['confirm', 'confirmar', '/kənˈfɜːrm/', 'verb', 'By the time we called, the hotel had already confirmed the room.'],
        ['relief', 'alívio', '/rɪˈliːf/', 'noun', 'It was a huge relief to discover we had saved a backup.'],
      ]],
      ['Narrative Fluency With Three Past Tenses', 'Past Simple + Continuous + Perfect', 'Background (-ing) + Earlier (had V3) + Main Event (Past Simple)', 'Combine os três tempos passados para criar histórias envolventes e claras.', [
        ['unfold', 'desenrolar-se', '/ʌnˈfoʊld/', 'verb', 'The afternoon unfolded very differently from what we had planned.'],
        ['coincidence', 'coincidência', '/koʊˈɪn.sɪ.dəns/', 'noun', 'By coincidence, we were staying at the exact same guesthouse.'],
        ['glance', 'olhar rápido', '/ɡlæns/', 'verb', 'I glanced across the café and recognized my former professor.'],
        ['memorable', 'memorável', '/ˈmem.ər.ə.bəl/', 'adjective', 'Unexpected detours often create the most memorable stories.'],
        ['vividly', 'vividamente', '/ˈvɪv.ɪd.li/', 'adverb', 'She still recalls that crisp autumn evening vividly.'],
      ]],
      ['Gerunds vs Infinitives With Meaning Shift', 'Stop / Remember / Forget / Try (+ -ing vs + to)', 'remember to call (duty) vs remember calling (memory)', 'Verbos como stop, remember, forget e try mudam completamente de sentido conforme o complemento.', [
        ['regret', 'lamentar / arrepender-se', '/rɪˈɡret/', 'verb', 'I never regret investing twenty minutes a day in reading.'],
        ['meaningful', 'significativo', '/ˈmiː.nɪŋ.fəl/', 'adjective', 'Remember to make time for meaningful conversations.'],
        ['distracted', 'distraído', '/dɪˈstræk.tɪd/', 'adjective', 'Try muting notifications whenever you feel distracted.'],
        ['intentional', 'intencional', '/ɪnˈten.ʃən.əl/', 'adjective', 'Intentional daily choices shape who we become.'],
        ['fulfilling', 'gratificante', '/fʊlˈfɪl.ɪŋ/', 'adjective', 'Mastering English is one of life\'s most fulfilling achievements.'],
      ]],
    ],
  },
  {
    title: 'Hypotheticals, Dreams & Second Conditional',
    theme: 'Imagining Alternatives & Wishes',
    description: 'Fale sobre cenários imaginários, desejos atuais e dilemas de carreira.',
    lessons: [
      ['What Would You Do If...?', 'Second Conditional', 'If + Past Simple, Subject + would/could + base verb', 'Use Second Conditional para hipóteses imaginárias ou improváveis no presente ou futuro.', [
        ['hypothetical', 'hipotético', '/ˌhaɪ.pəˈθet.ɪ.kəl/', 'adjective', 'Consider this hypothetical career choice for a moment.'],
        ['relocate', 'mudar de país/cidade', '/ˌriːˈloʊ.keɪt/', 'verb', 'If you received a remote offer, would you relocate abroad?'],
        ['sabbatical', 'ano sabático', '/səˈbæt.ɪ.kəl/', 'noun', 'If I took a sabbatical, I would write a travel memoir.'],
        ['fund', 'financiar', '/fʌnd/', 'verb', 'She would fund a community coding workshop for youth.'],
        ['freedom', 'liberdade', '/ˈfriː.dəm/', 'noun', 'Time freedom would allow deeper focus on creative work.'],
      ]],
      ['Expressing Wishes & Desires', 'I Wish / If Only + Past Simple & Would', 'I wish I spoke... (present wish) | I wish it would stop...', 'Após "I wish" sobre o presente, usamos o passado simples ("I wish I had more time").', [
        ['wish', 'desejar / quem dera', '/wɪʃ/', 'verb', 'I wish I lived within walking distance of the beach.'],
        ['fluent', 'fluente', '/ˈfluː.ənt/', 'adjective', 'Travelers wish they understood local idioms effortlessly.'],
        ['commute', 'trajeto diário', '/kəˈmjuːt/', 'noun', 'If only the evening commute were twenty minutes shorter!'],
        ['quiet', 'silencioso', '/ˈkwaɪ.ət/', 'adjective', 'I wish the street noise would calm down during calls.'],
        ['realistic', 'realista', '/ˌrɪəˈlɪs.tɪk/', 'adjective', 'Turning wishes into realistic milestones creates real growth.'],
      ]],
      ['Weighing Career Trade-Offs', 'Would Rather / Had Better', 'I\'d rather + base verb + than... | You\'d better + base verb', '"Would rather" expressa preferência direta; "had better" expressa alerta ou forte recomendação.', [
        ['trade-off', 'troca / concessão', '/ˈtreɪd.ɒf/', 'noun', 'Every job offer brings a trade-off between pay and flexibility.'],
        ['autonomy', 'autonomia', '/ɔːˈtɒn.ə.mi/', 'noun', 'I would rather have high autonomy than a fancy title.'],
        ['stability', 'estabilidade', '/stəˈbɪl.ə.ti/', 'noun', 'Many families value financial stability over startup volatility.'],
        ['negotiate', 'negociar', '/nɪˈɡoʊ.ʃi.eɪt/', 'verb', 'You\'d better review the contract terms before signing.'],
        ['alignment', 'alinhamento', '/əˈlaɪn.mənt/', 'noun', 'True alignment with company purpose sustains energy.'],
      ]],
      ['Creative Problem-Solving & Design Thinking', 'Hypothetical Modals (could / might / would be able to)', 'What if we simplified...? It could double completion rates.', 'Modais hipotéticos mantêm o brainstorming aberto e construtivo.', [
        ['brainstorm', 'gerar ideias', '/ˈbreɪn.stɔːrm/', 'verb', 'Let\'s brainstorm five ways to streamline student onboarding.'],
        ['constraint', 'restrição', '/kənˈstreɪnt/', 'noun', 'Clear constraints often spark the smartest product ideas.'],
        ['prototype', 'protótipo', '/ˈproʊ.tə.taɪp/', 'noun', 'Testing a quick prototype could prevent costly rework.'],
        ['iterate', 'iterar / melhorar', '/ˈɪt.ər.eɪt/', 'verb', 'Strong product teams iterate weekly using real feedback.'],
        ['empathy', 'empatia', '/ˈem.pə.θi/', 'noun', 'Great design always starts with deep user empathy.'],
      ]],
      ['Smart Cities & Future Transit', 'Future Continuous (will be + verb-ing)', 'By 2035, commuters will be riding electric rapid transit.', 'Descreve atividades que estarão em pleno andamento em determinado momento futuro.', [
        ['autonomous', 'autônomo', '/ɔːˈtɒn.ə.məs/', 'adjective', 'Autonomous shuttles will be linking suburban train stations.'],
        ['infrastructure', 'infraestrutura', '/ˈɪn.frə.strʌk.tʃər/', 'noun', 'Green infrastructure absorbs heavy storm rain naturally.'],
        ['walkable', 'caminhável', '/ˈwɔː.kə.bəl/', 'adjective', 'Walkable plazas encourage lively neighborhood life.'],
        ['emission', 'emissão', '/ɪˈmɪʃ.ən/', 'noun', 'Clean buses slash urban carbon emissions rapidly.'],
        ['livable', 'agradável de viver', '/ˈlɪv.ə.bəl/', 'adjective', 'Urban trees make growing cities cooler and more livable.'],
      ]],
      ['Everyday Ethics & Integrity', 'First vs Second Conditional Contrast', 'If I find a mistake (likely) vs If I led a bank (imaginary)', 'Escolha 1º condicional para situações reais prováveis e 2º para hipóteses imaginárias.', [
        ['integrity', 'integridade', '/ɪnˈteɡ.rə.ti/', 'noun', 'Integrity means keeping your word even when inconvenient.'],
        ['dilemma', 'dilema', '/dɪˈlem.ə/', 'noun', 'How would you approach an ethical dilemma at work?'],
        ['transparent', 'transparente', '/trænsˈpær.ə.nt/', 'adjective', 'Transparent billing earns lasting member trust.'],
        ['accountable', 'responsável', '/əˈkaʊn.tə.bəl/', 'adjective', 'Mature leaders hold themselves accountable first.'],
        ['fairness', 'justiça / equidade', '/ˈfer.nəs/', 'noun', 'Fairness creates loyalty across teams and students.'],
      ]],
    ],
  },
  {
    title: 'Relative Clauses & Process Descriptions',
    theme: 'Defining Details & Passive Systems',
    description: 'Conecte ideias com pronomes relativos e descreva processos complexos na voz passiva.',
    lessons: [
      ['People & Places That Inspire', 'Defining Relative Clauses (who, which, that, where, whose)', 'The mentor who guided me... | The author whose book...', 'Use "whose" para posse e "where" para lugares sem repetir substantivos.', [
        ['pioneer', 'pioneiro(a)', '/ˌpaɪ.əˈnɪr/', 'noun', 'Ada Lovelace was a pioneer whose notes inspired computing.'],
        ['craftsmanship', 'esmero artesanal', '/ˈkræfts.mən.ʃɪp/', 'noun', 'We visited a workshop where traditional craftsmanship thrives.'],
        ['resilience', 'resiliência', '/rɪˈzɪl.jəns/', 'noun', 'Stories of quiet resilience inspire learners worldwide.'],
        ['legacy', 'legado', '/ˈleɡ.ə.si/', 'noun', 'Dedicated teachers leave a legacy that lasts decades.'],
        ['remarkable', 'notável', '/rɪˈmɑːr.kə.bəl/', 'adjective', 'She made remarkable progress in a single semester.'],
      ]],
      ['Adding Context With Non-Defining Clauses', 'Non-Defining Relative Clauses (Commas + which/who)', 'Curitiba, which is famous for its parks, pioneered BRT.', 'Orações explicativas entre vírgulas NUNCA usam "that" — use sempre "which" ou "who".', [
        ['renowned', 'renomado', '/rɪˈnaʊnd/', 'adjective', 'Ouro Preto, which is renowned for baroque art, charms visitors.'],
        ['architecture', 'arquitetura', '/ˈɑːr.kɪ.tek.tʃər/', 'noun', 'Modern Brazilian architecture harmonizes light and nature.'],
        ['heritage', 'patrimônio', '/ˈher.ɪ.tɪdʒ/', 'noun', 'Regional museums safeguard culinary and artistic heritage.'],
        ['landmark', 'marco', '/ˈlænd.mɑːrk/', 'noun', 'The historic theater, which opened in 1909, hosts weekly concerts.'],
        ['preserve', 'preservar', '/prɪˈzɜːrv/', 'verb', 'Restoring old libraries preserves shared civic memory.'],
      ]],
      ['Explaining Processes in Passive Voice', 'Passive Voice Across Tenses', 'is roasted / was built / will be verified / must be audited', 'Muda o foco para o processo ou objeto — essencial em ciência, indústria e software.', [
        ['roast', 'torrar', '/roʊst/', 'verb', 'Specialty coffee beans are roasted in small batches.'],
        ['harvest', 'colher', '/ˈhɑːr.vəst/', 'verb', 'Ripe cherries are harvested by hand in the highlands.'],
        ['distribute', 'distribuir', '/dɪˈstrɪb.juːt/', 'verb', 'Digital certificates are generated and verified automatically.'],
        ['inspect', 'inspecionar', '/ɪnˈspekt/', 'verb', 'Every aircraft turbine must be inspected prior to takeoff.'],
        ['manufacture', 'fabricar', '/ˌmæn.jəˈfæk.tʃər/', 'verb', 'Next-generation solar panels will be manufactured locally.'],
      ]],
      ['Critical Film & Book Reviews', 'Participle Clauses Introduction', 'Directed by a debut filmmaker, the documentary won acclaim.', 'Particípios no início da frase condensam descrições em resenhas e apresentações.', [
        ['cinematography', 'fotografia (cinema)', '/ˌsɪn.ə.məˈtɒɡ.rə.fi/', 'noun', 'Praised for its cinematography, the drama captivated festivals.'],
        ['compelling', 'envolvente', '/kəmˈpel.ɪŋ/', 'adjective', 'A compelling opening scene hooks readers immediately.'],
        ['soundtrack', 'trilha sonora', '/ˈsaʊnd.træk/', 'noun', 'Composed in Lisbon, the soundtrack deepens every scene.'],
        ['pacing', 'ritmo narrativo', '/ˈpeɪ.sɪŋ/', 'noun', 'Crisp pacing keeps a two-hour thriller absorbing.'],
        ['critique', 'crítica construtiva', '/krɪˈtiːk/', 'noun', 'A fair critique weighs both strengths and flaws honestly.'],
      ]],
      ['Explaining Digital Tools Clearly', 'Clauses of Purpose (in order to / so that)', 'in order to + verb | so that + subject + can/will', 'Explique a finalidade técnica de recursos e rotinas com clareza profissional.', [
        ['encrypt', 'criptografar', '/ɪnˈkrɪpt/', 'verb', 'Records are encrypted so that private accounts remain secure.'],
        ['backup', 'cópia de segurança', '/ˈbæk.ʌp/', 'noun', 'Schedule automatic backups in order to prevent data loss.'],
        ['interface', 'interface', '/ˈɪn.tər.feɪs/', 'noun', 'An intuitive interface reduces friction for new students.'],
        ['troubleshoot', 'diagnosticar erros', '/ˈtrʌb.əl.ʃuːt/', 'verb', 'Check these three steps in order to troubleshoot audio issues.'],
        ['streamline', 'agilizar / otimizar', '/ˈstriːm.laɪn/', 'verb', 'Clear workflows streamline daily classroom administration.'],
      ]],
      ['Sensory Storytelling & Adverb Precision', 'Intensifiers & Exact Adverbs', 'remarkably clear | barely audible | genuinely moving', 'Substitua o excesso de "very" por advérbios precisos que dão cor ao inglês B1.', [
        ['aroma', 'aroma', '/əˈroʊ.mə/', 'noun', 'The rich aroma of roasted coffee filled the café.'],
        ['whisper', 'sussurro', '/ˈwɪs.pər/', 'noun', 'His voice was barely louder than a calm whisper.'],
        ['crisp', 'fresco / nítido', '/krɪsp/', 'adjective', 'We stepped outside into the crisp morning air.'],
        ['shimmer', 'brilhar suavemente', '/ˈʃɪm.ər/', 'verb', 'Harbor lights shimmered across the quiet bay.'],
        ['vivid', 'vívido', '/ˈvɪv.ɪd/', 'adjective', 'Specific details paint a vivid scene for listeners.'],
      ]],
    ],
  },
  {
    title: 'Reported Speech & Indirect Questions',
    theme: 'Interviews, News & Diplomacy',
    description: 'Relate falas, entrevistas e faça perguntas indiretas com polidez internacional.',
    lessons: [
      ['Reporting Statements Accurately', 'Reported Speech (Tense Backshift)', 'Direct: "I am ready" -> She said she was ready.', 'Recue um tempo verbal ao relatar falas com verbo introdutório no passado.', [
        ['statement', 'declaração', '/ˈsteɪt.mənt/', 'noun', 'The director issued a brief statement after the summit.'],
        ['mention', 'mencionar', '/ˈmen.ʃən/', 'verb', 'He mentioned that the new lab would launch in July.'],
        ['emphasize', 'enfatizar', '/ˈem.fə.saɪz/', 'verb', 'She emphasized that daily listening shapes pronunciation.'],
        ['claim', 'afirmar', '/kleɪm/', 'verb', 'The survey claimed remote hiring rose by forty percent.'],
        ['spokesperson', 'porta-voz', '/ˈspoʊks.pɜːr.sən/', 'noun', 'The spokesperson confirmed flights were operating on time.'],
      ]],
      ['Reporting Questions Without Word-Order Errors', 'Reported Questions (if / whether)', 'He asked where I lived (statement order, no "did").', 'Em perguntas relatadas, nunca use "do/did" — mantenha a ordem afirmativa!', [
        ['inquire', 'perguntar formalmente', '/ɪnˈkwaɪər/', 'verb', 'The client inquired whether the draft was approved.'],
        ['whether', 'se (alternativa)', '/ˈweð.ər/', 'conjunction', 'She asked whether we preferred morning or evening cohorts.'],
        ['curious', 'curioso', '/ˈkjʊr.i.əs/', 'adjective', 'Analysts were curious how retention grew so steadily.'],
        ['clarify', 'esclarecer', '/ˈklær.ə.faɪ/', 'verb', 'He asked me to clarify the billing cycle date.'],
        ['interviewee', 'entrevistado(a)', '/ˌɪn.tər.vjuːˈiː/', 'noun', 'The interviewee answered follow-up questions effortlessly.'],
      ]],
      ['Polite Indirect Questions', 'Could you tell me...? / I was wondering if...', 'Could you tell me what time boarding begins?', 'Perguntas indiretas soam muito mais elegantes em hotéis, clínicas e reuniões.', [
        ['wonder', 'gostaria de saber', '/ˈwʌn.dər/', 'verb', 'I was wondering if you could review my writing sample.'],
        ['happen to', 'por acaso', '/ˈhæp.ən tuː/', 'phrase', 'Do you happen to know where the language lab is?'],
        ['courteous', 'cortês', '/ˈkɜːr.ti.əs/', 'adjective', 'Indirect questions establish a courteous professional tone.'],
        ['availability', 'disponibilidade', '/əˌveɪ.ləˈbɪl.ə.ti/', 'noun', 'Could you confirm your availability next Thursday?'],
        ['included', 'incluído', '/ɪnˈkluː.dɪd/', 'adjective', 'Do you know whether all specializations are included?'],
      ]],
      ['Reporting Verbs Beyond Say & Tell', 'Advise, Warn, Suggest, Promise, Admit, Deny', 'suggest + -ing | advise + someone + to | admit + -ing', 'Escolha verbos de relato exatos para capturar a intenção do falante original.', [
        ['suggest', 'sugerir', '/səˈdʒest/', 'verb', 'My tutor suggested recording two minutes of speech daily.'],
        ['warn', 'alertar', '/wɔːrn/', 'verb', 'The guide warned hikers not to wander off the path.'],
        ['admit', 'admitir', '/ədˈmɪt/', 'verb', 'He admitted forgetting to attach the PDF report.'],
        ['encourage', 'encorajar', '/ɪnˈkʌr.ɪdʒ/', 'verb', 'She encouraged every student to speak without fear.'],
        ['insist', 'insistir', '/ɪnˈsɪst/', 'verb', 'They insisted on verifying every figure twice.'],
      ]],
      ['Fact vs Opinion in Global News', 'Attribution & Neutral Journalism Language', 'According to data... vs Commentators argue that...', 'Diferencie fatos verificados de opiniões editoriais ao ler imprensa em inglês.', [
        ['objective', 'imparcial / objetivo', '/əbˈdʒek.tɪv/', 'adjective', 'Objective reporting distinguishes verified facts from commentary.'],
        ['bias', 'viés', '/ˈbaɪ.əs/', 'noun', 'Comparing two sources helps readers spot subtle bias.'],
        ['credible', 'confiável', '/ˈkred.ə.bəl/', 'adjective', 'Always cite credible primary sources in academic writing.'],
        ['editorial', 'editorial', '/ˌed.ɪˈtɔːr.i.əl/', 'noun', 'An editorial openly expresses an author\'s viewpoint.'],
        ['verify', 'verificar', '/ˈver.ɪ.faɪ/', 'verb', 'Editors verify direct quotes prior to publication.'],
      ]],
      ['Summarizing Interviews & Podcasts', 'Executive Summarizing Phrases', 'In brief, the guest outlined three practical trends...', 'Condense áudios e entrevistas longas em resumos claros e fiéis.', [
        ['insight', 'visão / descoberta', '/ˈɪn.saɪt/', 'noun', 'Her talk offered practical insights on remote collaboration.'],
        ['quote', 'citação', '/kwoʊt/', 'noun', 'Include one accurate direct quote to anchor your summary.'],
        ['takeaway', 'lição prática', '/ˈteɪk.ə.weɪ/', 'noun', 'The key takeaway was protecting daily study rhythm.'],
        ['highlight', 'destacar', '/ˈhaɪ.laɪt/', 'verb', 'The brief highlighted both opportunities and risks.'],
        ['concise', 'conciso', '/kənˈsaɪs/', 'adjective', 'Readers appreciate concise, well-organized summaries.'],
      ]],
    ],
  },
  {
    title: 'Deduction, Logic & Critical Thinking',
    theme: 'Modals of Deduction & Structured Debate',
    description: 'Faça deduções presentes e passadas, avalie argumentos e debata com respeito.',
    lessons: [
      ['Present Deductions With Modals', 'Must / Might / Could / Can\'t + Be', 'must be (certain true) | can\'t be (certain false)', 'O oposto lógico de "must be" é "can\'t be", jamais "mustn\'t be".', [
        ['clue', 'pista', '/kluː/', 'noun', 'Context clues help you unlock unfamiliar vocabulary quickly.'],
        ['obvious', 'óbvio', '/ˈɒb.vi.əs/', 'adjective', 'The studio lights are on — someone must be recording.'],
        ['impossible', 'impossível', '/ɪmˈpɒs.ə.bəl/', 'adjective', 'That can\'t be Marcos; he is lecturing in Salvador today.'],
        ['assume', 'supor', '/əˈsuːm/', 'verb', 'Check the facts rather than assuming too hastily.'],
        ['deduce', 'deduzir', '/dɪˈdjuːs/', 'verb', 'From the prefix alone, you can deduce the word\'s meaning.'],
      ]],
      ['Past Deductions & Solving Mysteries', 'Must Have / Might Have / Can\'t Have + V3', 'Subject + modal + have + past participle', 'Deduz o que provavelmente aconteceu no passado a partir de pistas atuais.', [
        ['misplace', 'perder / guardar fora do lugar', '/ˌmɪsˈpleɪs/', 'verb', 'I must have misplaced my glasses at the library.'],
        ['overlook', 'deixar passar', '/ˌoʊ.vərˈlʊk/', 'verb', 'The reviewer might have overlooked one minor typo.'],
        ['evidence', 'evidência', '/ˈev.ɪ.dəns/', 'noun', 'The footprints prove the hiker can\'t have gone far.'],
        ['explanation', 'explicação', '/ˌek.spləˈneɪ.ʃən/', 'noun', 'There must have been a logical reason for the delay.'],
        ['mystery', 'mistério', '/ˈmɪs.tər.i/', 'noun', 'The engineers solved the timeout mystery in ten minutes.'],
      ]],
      ['Constructive Reflection & Regrets', 'Should Have / Shouldn\'t Have + V3', 'I should have practiced earlier / We shouldn\'t have rushed', 'Expressa aprendizados e críticas construtivas sobre decisões passadas.', [
        ['hindsight', 'visão retrospectiva', '/ˈhaɪnd.saɪt/', 'noun', 'In hindsight, we should have tested mobile viewports first.'],
        ['hasty', 'precipitado', '/ˈheɪ.sti/', 'adjective', 'We shouldn\'t have made a hasty choice without data.'],
        ['lesson learned', 'lição aprendida', '/ˈles.ən lɜːrnd/', 'noun', 'Turn every slip into a practical lesson learned.'],
        ['prepare', 'preparar', '/prɪˈper/', 'verb', 'I should have reviewed the irregular verbs before the quiz.'],
        ['forgive', 'perdoar', '/fərˈɡɪv/', 'verb', 'Learn from past mistakes and move forward calmly.'],
      ]],
      ['Cause & Effect Connectors', 'Because / Since / Due to / Consequently', 'Due to + noun | Since + clause | Consequently, ...', 'Articule causas e consequências com fluidez em relatórios e conversas.', [
        ['consequently', 'consequentemente', '/ˈkɒn.sɪ.kwənt.li/', 'adverb', 'Practice grew daily; consequently, exam scores jumped.'],
        ['due to', 'devido a', '/djuː tuː/', 'preposition', 'The outdoor concert moved indoors due to strong wind.'],
        ['factor', 'fator', '/ˈfæk.tər/', 'noun', 'Consistent listening is a key factor in natural rhythm.'],
        ['trigger', 'desencadear', '/ˈtrɪɡ.ər/', 'verb', 'Visual reminders trigger dependable study routines.'],
        ['impact', 'impacto', '/ˈɪm.pækt/', 'noun', 'Small daily improvements create a massive yearly impact.'],
      ]],
      ['Concession & Counter-Arguments', 'Despite / In spite of / Even though / Although', 'Despite + noun/-ing | Even though + subject + verb', 'Nunca coloque "of" após "despite"! Use "Despite the difficulty" ou "In spite of the difficulty".', [
        ['despite', 'apesar de', '/dɪˈspaɪt/', 'preposition', 'Despite feeling tired, he completed his ten-minute review.'],
        ['assumption', 'premissa', '/əˈsʌmp.ʃən/', 'noun', 'Examine hidden assumptions before agreeing with a claim.'],
        ['counterargument', 'contra-argumento', '/ˈkaʊn.tərˌɑːr.ɡjʊ.mənt/', 'noun', 'Addressing a counterargument makes your essay stronger.'],
        ['evidence-based', 'baseado em evidências', '/ˈev.ɪ.dəns beɪst/', 'adjective', 'Educators rely on evidence-based memory techniques.'],
        ['persuasive', 'persuasivo', '/pərˈsweɪ.sɪv/', 'adjective', 'Concrete stories are far more persuasive than vague claims.'],
      ]],
      ['Structured Debate & Articulating Views', 'Organizing Spoken Arguments', 'Thesis -> Evidence -> Counterpoint -> Conclusion', 'Organize argumentos falados em 4 passos simples para debater com segurança.', [
        ['thesis', 'tese central', '/ˈθiː.sɪs/', 'noun', 'State your main thesis clearly in the first sentence.'],
        ['furthermore', 'além disso', '/ˌfɜːr.ðərˈmɔːr/', 'adverb', 'Furthermore, bilingual candidates access wider opportunities.'],
        ['perspective', 'perspectiva', '/pərˈspek.tɪv/', 'noun', 'Consider the issue from an international perspective.'],
        ['conclude', 'concluir', '/kənˈkluːd/', 'verb', 'To conclude, active daily practice outperforms cramming.'],
        ['articulate', 'articulado', '/ɑːrˈtɪk.jə.lət/', 'adjective', 'Clear structure helps you sound calm and articulate.'],
      ]],
    ],
  },
  {
    title: 'Workplace Fluency & Global Teams',
    theme: 'Meetings, Presentations & Collaboration',
    description: 'Atue com autonomia em reuniões, apresentações, e-mails e atendimento internacional.',
    lessons: [
      ['Participating Smoothly in Meetings', 'Polite Turn-Taking & Clarifications', 'May I jump in quickly? / Building on Clara\'s point...', 'Entre em discussões em inglês com naturalidade e diplomacia.', [
        ['agenda', 'pauta', '/əˈdʒen.də/', 'noun', 'Let\'s move smoothly to item two on today\'s agenda.'],
        ['consensus', 'consenso', '/kənˈsen.səs/', 'noun', 'The committee reached broad consensus on the roadmap.'],
        ['action item', 'ação definida', '/ˈæk.ʃən ˈaɪ.təm/', 'noun', 'Every action item needs a clear owner and due date.'],
        ['align', 'alinhar', '/əˈlaɪn/', 'verb', 'We sync on Mondays to align on sprint priorities.'],
        ['wrap up', 'encerrar', '/ræp ʌp/', 'phrasal verb', 'To wrap up, I will share the summary email by noon.'],
      ]],
      ['Delivering Clear 5-Minute Presentations', 'Signposting Transitions', 'First, I\'ll outline... / Turning now to... / As this chart shows...', 'Marcadores de transição guiam a plateia de um slide ao próximo sem esforço.', [
        ['overview', 'visão geral', '/ˈoʊ.vər.vjuː/', 'noun', 'Here is a two-minute overview of our annual progress.'],
        ['chart', 'gráfico', '/tʃɑːrt/', 'noun', 'As the chart illustrates, completion grew by twenty percent.'],
        ['highlight', 'destacar', '/ˈhaɪ.laɪt/', 'verb', 'I\'d like to highlight three practical student insights.'],
        ['takeaway', 'mensagem-chave', '/ˈteɪk.ə.weɪ/', 'noun', 'If you remember one takeaway, remember daily consistency.'],
        ['audience', 'público', '/ˈɔː.di.əns/', 'noun', 'Pausing briefly keeps an international audience engaged.'],
      ]],
      ['Diplomatic Proposals & Professional Emails', 'Softening Modals (could, would, might)', 'Could we explore...? / Would it be possible to...?', 'Suavize pedidos escritos para manter colaboração positiva em equipes globais.', [
        ['proposal', 'proposta', '/prəˈpoʊ.zəl/', 'noun', 'Please find our updated training proposal attached.'],
        ['timeline', 'cronograma', '/ˈtaɪm.laɪn/', 'noun', 'Could we double-check the delivery timeline together?'],
        ['scope', 'escopo', '/skoʊp/', 'noun', 'Clarifying project scope prevents late surprises.'],
        ['stakeholder', 'parte interessada', '/ˈsteɪkˌhoʊl.dər/', 'noun', 'Keep key stakeholders informed with concise updates.'],
        ['deliverable', 'entregável', '/dɪˈlɪv.ər.ə.bəl/', 'noun', 'All agreed deliverables passed quality review.'],
      ]],
      ['Navigating Challenging Client Calls', 'Empathy + Action Framework', 'I completely understand your concern; here is how we will fix it.', 'Acolha a preocupação primeiro e apresente o plano de solução em seguida.', [
        ['empathize', 'demonstrar empatia', '/ˈem.pə.θaɪz/', 'verb', 'Skilled support specialists empathize before explaining policy.'],
        ['inconvenience', 'transtorno', '/ˌɪn.kənˈviːn.jəns/', 'noun', 'We apologize sincerely for any inconvenience caused.'],
        ['escalate', 'escalar (suporte)', '/ˈes.kə.leɪt/', 'verb', 'I am escalating this billing ticket to senior support now.'],
        ['reassure', 'tranquilizar', '/ˌriː.əˈʃʊr/', 'verb', 'Honest timelines reassure anxious customers immediately.'],
        ['resolution', 'solução', '/ˌrez.əˈluː.ʃən/', 'noun', 'We aim for a complete resolution within one business day.'],
      ]],
      ['Cross-Cultural Workplace Styles', 'Direct vs Indirect Feedback', 'Recognizing high-context vs low-context styles', 'Adapte sua comunicação trabalhando com colegas da Europa, América do Norte e Ásia.', [
        ['diplomatic', 'diplomático', '/ˌdɪp.ləˈmæt.ɪk/', 'adjective', 'British feedback is often phrased in diplomatic understatement.'],
        ['direct', 'direto', '/dəˈrekt/', 'adjective', 'Northern European teams appreciate concise, direct clarity.'],
        ['nuance', 'nuance', '/ˈnjuː.ɑːns/', 'noun', 'Spotting cultural nuance prevents unintended friction.'],
        ['collaborative', 'colaborativo', '/kəˈlæb.ə.rə.tɪv/', 'adjective', 'Multicultural groups shine in collaborative climates.'],
        ['respect', 'respeito', '/rɪˈspekt/', 'noun', 'Mutual curiosity and respect bridge every cultural gap.'],
      ]],
      ['Performance Reviews & Career Growth', 'Present Perfect + Future Goals', 'Over the past year I have led... Next semester I plan to...', 'Apresente conquistas mensuráveis com confiança em reuniões de avaliação.', [
        ['milestone', 'conquista', '/ˈmaɪl.stoʊn/', 'noun', 'Track concrete milestones throughout the year.'],
        ['initiative', 'iniciativa', '/ɪˈnɪʃ.ə.tɪv/', 'noun', 'She took the initiative to streamline student analytics.'],
        ['mentorship', 'mentoria', '/ˈmen.tɔːr.ʃɪp/', 'noun', 'Peer mentorship accelerates growth for the whole team.'],
        ['competency', 'competência', '/ˈkɒm.pɪ.tən.si/', 'noun', 'English communication is a high-leverage global competency.'],
        ['roadmap', 'plano de carreira', '/ˈroʊd.mæp/', 'noun', 'We drafted a clear twelve-month learning roadmap.'],
      ]],
    ],
  },
  {
    title: 'Global Culture, Idioms & Storytelling',
    theme: 'Travel Depth, Gastronomy & Idioms',
    description: 'Explore viagens imersivas, gastronomia, cinema e expressões idiomáticas naturais.',
    lessons: [
      ['Slow Travel & Local Immersion', 'Enable / Allow / Encourage + Object + To', 'Slow travel allows visitors to appreciate daily rhythms.', 'Verbos de facilitação pedem objeto + infinitivo com "to".', [
        ['authentic', 'autêntico', '/ɔːˈθen.tɪk/', 'adjective', 'Neighborhood cafés offer authentic local conversations.'],
        ['wander', 'passear sem pressa', '/ˈwɒn.dər/', 'verb', 'We love wandering through historic bookshops on foot.'],
        ['immerse', 'imergir', '/ɪˈmɜːrs/', 'verb', 'Staying a full week lets you immerse in local speech.'],
        ['off the beaten path', 'fora do roteiro turístico', '/ɒf ðə ˈbiː.tən pæθ/', 'idiom', 'The friendliest bakeries are often off the beaten path.'],
        ['hospitality', 'hospitalidade', '/ˌhɒs.pɪˈtæl.ə.ti/', 'noun', 'Travelers never forget sincere hospitality.'],
      ]],
      ['World Gastronomy & Culinary Traditions', 'Compound Adjectives With Hyphens', 'slow-cooked, locally-sourced, home-baked, plant-based', 'Adjetivos compostos trazem riqueza descritiva imediata.', [
        ['locally-sourced', 'de origem local', '/ˈloʊ.kə.li sɔːrst/', 'adjective', 'The restaurant prepares fresh, locally-sourced menus daily.'],
        ['savory', 'salgado / saboroso', '/ˈseɪ.vər.i/', 'adjective', 'Street markets feature both sweet and savory specialties.'],
        ['recipe', 'receita', '/ˈres.ə.pi/', 'noun', 'This sourdough recipe has been cherished for generations.'],
        ['delicacy', 'iguaria', '/ˈdel.ɪ.kə.si/', 'noun', 'Sampling a regional delicacy connects you to history.'],
        ['aroma', 'aroma', '/əˈroʊ.mə/', 'noun', 'Warm spices give autumn stews an inviting aroma.'],
      ]],
      ['High-Frequency Idioms in Real English', 'Everyday Conversational Idioms', 'break the ice | on the same page | in the long run | get the hang of', 'Reconheça e utilize expressões idiomáticas frequentes com naturalidade.', [
        ['break the ice', 'quebrar o gelo', '/breɪk ði aɪs/', 'idiom', 'A warm smile helps break the ice at networking events.'],
        ['on the same page', 'na mesma sintonia', '/ɒn ðə seɪm peɪdʒ/', 'idiom', 'Let\'s recap quickly so everyone is on the same page.'],
        ['in the long run', 'a longo prazo', '/ɪn ðə lɒŋ rʌn/', 'idiom', 'Steady twenty-minute lessons win in the long run.'],
        ['once in a blue moon', 'rarissimamente', '/wʌns ɪn ə bluː muːn/', 'idiom', 'Frost appears in that coastal valley once in a blue moon.'],
        ['get the hang of', 'pegar o jeito', '/ɡet ðə hæŋ əv/', 'idiom', 'After two modules, you really get the hang of listening!'],
      ]],
      ['Independent Reading: Skimming & Inferring', 'Active Reading Techniques', 'Skim for gist -> Scan for facts -> Infer from context', 'Abandone o hábito de traduzir cada palavra isoladamente ao ler textos longos.', [
        ['gist', 'ideia central', '/dʒɪst/', 'noun', 'Read once quickly just to grasp the overall gist.'],
        ['infer', 'inferir / deduzir', '/ɪnˈfɜːr/', 'verb', 'Skilled readers infer new vocabulary from surrounding clues.'],
        ['theme', 'tema', '/θiːm/', 'noun', 'Belonging and curiosity are central themes in the novel.'],
        ['dialogue', 'diálogo', '/ˈdaɪ.ə.lɒɡ/', 'noun', 'Natural dialogue reveals character motivations subtly.'],
        ['engrossing', 'cativante', '/ɪnˈɡroʊ.sɪŋ/', 'adjective', 'The biography was so engrossing I read late into the night.'],
      ]],
      ['Music, Cinema & Artistic Expression', 'Emphatic What-Clauses', 'What inspires me most about cinema is visual storytelling.', 'Estruturas "What + sujeito + verbo + is..." destacam o foco da frase com elegância.', [
        ['improvisation', 'improvisação', '/ˌɪm.prə.vaɪˈzeɪ.ʃən/', 'noun', 'What makes live jazz thrilling is fearless improvisation.'],
        ['masterpiece', 'obra-prima', '/ˈmæs.tər.piːs/', 'noun', 'Critics praised the restored film as a timeless masterpiece.'],
        ['resonate', 'ressoar / emocionar', '/ˈrez.ə.neɪt/', 'verb', 'Sincere lyrics resonate across borders and generations.'],
        ['rhythm', 'ritmo', '/ˈrɪð.əm/', 'noun', 'Shadowing audio builds natural English rhythm effortlessly.'],
        ['inspire', 'inspirar', '/ɪnˈspaɪər/', 'verb', 'Great stories inspire us to look closely at daily life.'],
      ]],
      ['Sharing Brazilian Culture in English', 'Explaining Local Traditions Clearly', 'It is a traditional dish made from... / It is similar to...', 'Explique música, culinária e hospitalidade brasileira a visitantes estrangeiros.', [
        ['vibrant', 'vibrante', '/ˈvaɪ.brənt/', 'adjective', 'Brazilian cities pulse with vibrant street music and art.'],
        ['custom', 'tradição / costume', '/ˈkʌs.təm/', 'noun', 'Let me share the story behind this June festival custom.'],
        ['scenic', 'panorâmico', '/ˈsiː.nɪk/', 'adjective', 'Ride the scenic coastal train down through the mountains.'],
        ['flavorful', 'saboroso', '/ˈfleɪ.vər.fəl/', 'adjective', 'Moqueca is a flavorful coastal stew cooked with coconut milk.'],
        ['welcome', 'acolhimento', '/ˈwel.kəm/', 'noun', 'International guests always praise a warm Brazilian welcome.'],
      ]],
    ],
  },
  {
    title: 'Innovation, AI & Digital Citizenship',
    theme: 'Technology, Privacy & Future Work',
    description: 'Discuta inteligência artificial, proteção de dados (LGPD) e economia digital.',
    lessons: [
      ['AI as a Language Learning Partner', 'Impersonal Passive (It is widely recognized that...)', 'AI is viewed as a tutor that complements consistent effort.', 'Voz passiva impessoal eleva a objetividade de textos sobre tecnologia.', [
        ['assistant', 'assistente', '/əˈsɪs.tənt/', 'noun', 'An AI assistant clarifies grammar doubts on demand.'],
        ['automate', 'automatizar', '/ˈɔː.tə.meɪt/', 'verb', 'Software automates flashcards while you focus on speaking.'],
        ['critical thinking', 'pensamento crítico', '/ˈkrɪt.ɪ.kəl ˈθɪŋ.kɪŋ/', 'noun', 'Critical thinking remains irreplaceable in the AI era.'],
        ['personalized', 'personalizado', '/ˈpɜːr.sən.ə.laɪzd/', 'adjective', 'Personalized explanations adapt to your exact CEFR level.'],
        ['verify', 'verificar', '/ˈver.ɪ.faɪ/', 'verb', 'Always verify important facts from trusted references.'],
      ]],
      ['Privacy, Security & LGPD Compliance', 'Modal Passive (must be protected, should be verified)', 'Minors\' data must be protected under guardian consent.', 'Use modais na voz passiva para explicar regras de segurança e privacidade.', [
        ['consent', 'consentimento', '/kənˈsent/', 'noun', 'Verified guardian consent protects children under LGPD.'],
        ['safeguard', 'proteger / salvaguardar', '/ˈseɪf.ɡɑːrd/', 'verb', 'Row-level security safeguards every student\'s private progress.'],
        ['breach', 'vazamento / violação', '/briːtʃ/', 'noun', 'Strong authentication prevents unauthorized account breaches.'],
        ['compliance', 'conformidade', '/kəmˈplaɪ.ə.ns/', 'noun', 'Privacy compliance builds long-term student confidence.'],
        ['transparent', 'transparente', '/trænsˈpær.ə.nt/', 'adjective', 'Users deserve transparent control over personal records.'],
      ]],
      ['The Subscription Economy & Digital Schools', 'Present Perfect Continuous in Market Trends', 'Online academies have been expanding access across Brazil.', 'Discuta modelos SaaS acessíveis e educação digital contínua.', [
        ['subscription', 'assinatura', '/səbˈskrɪp.ʃən/', 'noun', 'One affordable monthly subscription unlocks every course.'],
        ['scalable', 'escalável', '/ˈskeɪ.lə.bəl/', 'adjective', 'Cloud databases make digital academies reliably scalable.'],
        ['retention', 'retenção', '/rɪˈten.ʃən/', 'noun', 'Real learning progress drives organic retention.'],
        ['accessible', 'acessível', '/əkˈses.ə.bəl/', 'adjective', 'Fair pricing makes fluency accessible to millions.'],
        ['sustainable', 'sustentável', '/səˈsteɪ.nə.bəl/', 'adjective', 'Honest value creates sustainable member relationships.'],
      ]],
      ['Digital Minimalism & Deep Focus', 'Imperative Conditionals for Productivity', 'If you want deeper retention, silence alerts for twenty-five minutes.', 'Proteja sua concentração em um ambiente cheio de distrações digitais.', [
        ['deep work', 'foco profundo', '/diːp wɜːrk/', 'noun', 'Thirty minutes of deep work beats two distracted hours.'],
        ['algorithm', 'algoritmo', '/ˈæl.ɡə.rɪ.ðəm/', 'noun', 'Social apps use algorithms designed to capture attention.'],
        ['intentional', 'intencional', '/ɪnˈten.ʃən.əl/', 'adjective', 'Choose intentional practice over endless scrolling.'],
        ['cognitive', 'cognitivo', '/ˈkɒɡ.nə.tɪv/', 'adjective', 'Frequent switching carries a steep cognitive cost.'],
        ['clarity', 'clareza', '/ˈklær.ə.ti/', 'noun', 'Quiet mornings bring remarkable mental clarity.'],
      ]],
      ['Remote Teamwork Across Borders', 'Essential Remote-Work Phrasal Verbs', 'iron out | hand over | follow up | catch up', 'Phrasal verbs indispensáveis para colaborar com equipes distribuídas.', [
        ['asynchronous', 'assíncrono', '/eɪˈsɪŋ.krə.nəs/', 'adjective', 'Asynchronous updates respect global time zones cleanly.'],
        ['iron out', 'ajustar detalhes', '/ˈaɪ.ərn aʊt/', 'phrasal verb', 'Let\'s meet briefly to iron out the final details.'],
        ['hand over', 'repassar / transferir', '/hænd ˈoʊ.vər/', 'phrasal verb', 'She handed over clean notes before taking vacation.'],
        ['onboarding', 'integração', '/ˈɒn.bɔːr.dɪŋ/', 'noun', 'Clear onboarding helps new teammates contribute fast.'],
        ['milestone', 'marco', '/ˈmaɪl.stoʊn/', 'noun', 'Shared milestones unite distributed engineering teams.'],
      ]],
      ['Human-Centered Technology', 'Future Perfect Intro (will have + V3)', 'By next year, thousands will have earned their B1 certificate.', 'Projete marcos já concluídos em um ponto futuro usando Future Perfect.', [
        ['inclusive', 'inclusivo', '/ɪnˈkluː.sɪv/', 'adjective', 'Inclusive platforms work smoothly on phones and desktops.'],
        ['empower', 'capacitar', '/ɪmˈpaʊər/', 'verb', 'Thoughtful educational apps empower self-taught learners.'],
        ['human-centered', 'centrado nas pessoas', '/ˈhjuː.mən ˈsen.tərd/', 'adjective', 'Human-centered design removes unnecessary complexity.'],
        ['impact', 'impacto', '/ˈɪm.pækt/', 'noun', 'Judge educational tools by measurable learning impact.'],
        ['horizon', 'horizonte', '/həˈraɪ.zən/', 'noun', 'Every mastered level widens your global horizon.'],
      ]],
    ],
  },
  {
    title: 'Society, Environment & Civic Impact',
    theme: 'Sustainability, Health & Education',
    description: 'Debata sustentabilidade, saúde preventiva, educação e impacto comunitário.',
    lessons: [
      ['Circular Economy & Smart Reuse', 'Passive Infinitives & Gerunds', 'designed to be repaired | avoids being discarded', 'Fale sobre reuso e consumo consciente com precisão gramatical.', [
        ['circular', 'circular', '/ˈsɜːr.kjə.lər/', 'adjective', 'A circular economy keeps materials in use longer.'],
        ['compost', 'compostagem', '/ˈkɒm.pɒst/', 'noun', 'Kitchen scraps become fertile garden compost naturally.'],
        ['durable', 'durável', '/ˈdjʊr.ə.bəl/', 'adjective', 'Durable electronics lower both costs and landfill waste.'],
        ['refurbish', 'recondicionar', '/ˌriːˈfɜːr.bɪʃ/', 'verb', 'Refurbished laptops expand school lab access affordably.'],
        ['footprint', 'pegada ecológica', '/ˈfʊt.prɪnt/', 'noun', 'Cycling to work cuts your daily carbon footprint.'],
      ]],
      ['Protecting Forests & Water Security', 'Third Conditional Introduction', 'If cities had protected wetlands earlier, floods would have been milder.', 'Reflita sobre causas passadas e resultados alternativos com o 3º condicional.', [
        ['watershed', 'bacia hidrográfica', '/ˈwɔː.tər.ʃed/', 'noun', 'Native forests safeguard urban drinking watersheds.'],
        ['reforest', 'reflorestar', '/ˌriːˈfɒr.ɪst/', 'verb', 'Community volunteers reforested twenty hectares last autumn.'],
        ['conserve', 'conservar', '/kənˈsɜːrv/', 'verb', 'Smart irrigation helps farms conserve precious freshwater.'],
        ['vital', 'vital', '/ˈvaɪ.təl/', 'adjective', 'Healthy rivers are vital to biodiversity and cities alike.'],
        ['stewardship', 'cuidado responsável', '/ˈstjuː.ərd.ʃɪp/', 'noun', 'Environmental stewardship connects every generation.'],
      ]],
      ['Preventive Health & Longevity', 'Proportional Comparatives (The more..., the more...)', 'The earlier you adopt healthy habits, the stronger you feel.', 'Construções proporcionais resumem relações de causa e efeito com elegância.', [
        ['preventive', 'preventivo', '/prɪˈven.tɪv/', 'adjective', 'The more nations invest in preventive care, the healthier citizens stay.'],
        ['sanitation', 'saneamento', '/ˌsæn.ɪˈteɪ.ʃən/', 'noun', 'Clean water and sanitation transform public health.'],
        ['nutrition', 'nutrição', '/njuːˈtrɪʃ.ən/', 'noun', 'Balanced nutrition sustains afternoon study energy.'],
        ['immunity', 'imunidade', '/ɪˈmjuː.nə.ti/', 'noun', 'Restorative sleep reinforces natural immunity.'],
        ['wellness', 'bem-estar', '/ˈwel.nəs/', 'noun', 'True wellness balances body, mind, and community.'],
      ]],
      ['Education & Self-Directed Learning', 'Emphatic Clefts (It is... that...)', 'It is consistent daily practice that unlocks real fluency.', 'Destaque ideias centrais usando orações clivadas.', [
        ['literacy', 'letramento', '/ˈlɪt.ər.ə.si/', 'noun', 'Digital literacy opens doors across modern industries.'],
        ['scholarship', 'bolsa de estudo', '/ˈskɒl.ər.ʃɪp/', 'noun', 'Strong English scores qualify students for global scholarships.'],
        ['equal', 'igualitário', '/ˈiː.kwəl/', 'adjective', 'Affordable education builds more equal opportunities.'],
        ['self-directed', 'autodirigido', '/self dɪˈrek.tɪd/', 'adjective', 'Self-directed learners take full ownership of progress.'],
        ['transformative', 'transformador', '/trænsˈfɔːr.mə.tɪv/', 'adjective', 'Becoming bilingual is a truly transformative milestone.'],
      ]],
      ['Volunteering & Community Leadership', 'Make / Let / Help + Object + Base Verb', 'Mentoring lets experienced professionals give back meaningfully.', 'Lembre-se: "make" e "let" usam o verbo na forma base SEM "to".', [
        ['mentor', 'orientar / mentorar', '/ˈmen.tɔːr/', 'verb', 'Engineers mentor high-school students on Saturday mornings.'],
        ['grassroots', 'comunitário / de base', '/ˈɡræs.ruːts/', 'adjective', 'Grassroots reading clubs inspire young readers everywhere.'],
        ['solidarity', 'solidariedade', '/ˌsɒl.ɪˈdær.ə.ti/', 'noun', 'Local solidarity lifts neighborhoods through tough seasons.'],
        ['empowerment', 'fortalecimento', '/ɪmˈpaʊ.ər.mənt/', 'noun', 'Practical skills fuel lasting economic empowerment.'],
        ['contribute', 'contribuir', '/kənˈtrɪb.juːt/', 'verb', 'Every citizen can contribute knowledge to their community.'],
      ]],
      ['B1 Capstone: Independent Speaker Readiness', 'Comprehensive B1 Integration', 'Narrative + Conditionals + Passives + Reported Speech', 'Revise o conjunto completo do B1 antes de encarar a avaliação final de 40 questões.', [
        ['independent', 'independente', '/ˌɪn.dɪˈpen.dənt/', 'adjective', 'At B1, you handle real travel, study, and work independently.'],
        ['articulate', 'expressar claramente', '/ɑːrˈtɪk.jə.leɪt/', 'verb', 'You can now articulate plans, stories, and nuanced views.'],
        ['certification', 'certificação', '/ˌsɜːr.tɪ.fɪˈkeɪ.ʃən/', 'noun', 'Score 80% or higher to receive your verified B1 certificate.'],
        ['perseverance', 'perseverança', '/ˌpɜːr.səˈvɪr.ə.ns/', 'noun', 'Your perseverance carried you through 180 structured lessons!'],
        ['readiness', 'prontidão', '/ˈred.i.nəs/', 'noun', 'You are ready to advance confidently toward Level B2.'],
      ]],
    ],
  },
  {
    title: 'Persuasive Writing & Spoken Fluency Lab',
    theme: 'Essays, Connected Speech & B1 Mastery',
    description: 'Consolide redação estruturada, pronúncia conectada e fluência oral espontânea.',
    lessons: [
      ['Structuring a Cohesive 4-Paragraph Essay', 'Topic Sentences & Supporting Evidence', 'Intro -> Body 1 -> Body 2 -> Conclusion', 'Abra cada parágrafo com uma frase-tópico clara sustentada por exemplos concretos.', [
        ['coherence', 'coerência', '/koʊˈhɪr.əns/', 'noun', 'Logical paragraph order gives your essay natural coherence.'],
        ['topic sentence', 'frase-tópico', '/ˈtɒp.ɪk ˈsen.təns/', 'noun', 'A clear topic sentence previews the paragraph\'s core point.'],
        ['elaborate', 'detalhar / aprofundar', '/ɪˈlæb.ə.reɪt/', 'verb', 'Elaborate on your main argument with a specific example.'],
        ['draft', 'rascunho', '/dræft/', 'noun', 'Write your first draft freely before editing grammar.'],
        ['proofread', 'revisar texto', '/ˈpruːf.riːd/', 'verb', 'Always proofread verb tenses and spelling before submitting.'],
      ]],
      ['Linking Words That Elevate Prose', 'Moreover, Nevertheless, Whereas, Therefore', 'Clause A; moreover, Clause B | Clause A, whereas Clause B', 'Conectivos B1 criam transições elegantes em redações e e-mails.', [
        ['moreover', 'além disso', '/mɔːrˈoʊ.vər/', 'adverb', 'Self-study saves commute time; moreover, it adapts to your pace.'],
        ['nevertheless', 'contudo / ainda assim', '/ˌnev.ər.ðəˈles/', 'adverb', 'Listening felt rapid at first; nevertheless, she persisted daily.'],
        ['whereas', 'enquanto / ao passo que', '/werˈæz/', 'conjunction', 'Some prefer morning drills, whereas others thrive at night.'],
        ['therefore', 'portanto', '/ˈðer.fɔːr/', 'adverb', 'Spaced review cements memory; therefore, review flashcards daily.'],
        ['in addition', 'além disso', '/ɪn əˈdɪʃ.ən/', 'phrase', 'In addition to reading, record yourself speaking aloud.'],
      ]],
      ['Thinking Directly in English Chunks', 'Collocations & Lexical Chunks', 'Memorize phrases ("take into account") instead of isolated words', 'Falar em blocos lexicais prontos reduz hesitações e acelera o raciocínio em inglês.', [
        ['collocation', 'combinação natural', '/ˌkɒl.əˈkeɪ.ʃən/', 'noun', 'Natural collocations make your English flow effortlessly.'],
        ['chunk', 'bloco lexical', '/tʃʌŋk/', 'noun', 'Learning expressions in chunks accelerates spoken fluency.'],
        ['hesitation', 'hesitação', '/ˌhez.ɪˈteɪ.ʃən/', 'noun', 'Daily shadowing steadily removes mid-sentence hesitation.'],
        ['paraphrase', 'parafrasear', '/ˈpær.ə.freɪz/', 'verb', 'When you forget a term, calmly paraphrase the idea.'],
        ['spontaneous', 'espontâneo', '/spɒnˈteɪ.ni.əs/', 'adjective', 'Spontaneous conversation grows out of steady daily listening.'],
      ]],
      ['Connected Speech, Stress & Intonation', 'Linking Sounds & The Schwa (/ə/)', 'pick_it_up | an_email | natural stress timing', 'Perceber ligações sonoras entre palavras transforma sua compreensão auditiva.', [
        ['intonation', 'entonação', '/ˌɪn.təˈneɪ.ʃən/', 'noun', 'Warm intonation communicates friendliness instantly.'],
        ['syllable', 'sílaba', '/ˈsɪl.ə.bəl/', 'noun', 'Stress the right syllable so multisyllabic words sound clear.'],
        ['linking', 'ligação fonética', '/ˈlɪŋ.kɪŋ/', 'noun', 'Natural linking connects final consonants to following vowels.'],
        ['clarity', 'clareza', '/ˈklær.ə.ti/', 'noun', 'Clear pronunciation matters far more than sounding native.'],
        ['shadowing', 'repetição simultânea', '/ˈʃæd.oʊ.ɪŋ/', 'noun', 'Five minutes of audio shadowing sharpens rhythm daily.'],
      ]],
      ['Handling Spontaneous Questions Smoothly', 'Natural Thinking-Time Fillers', 'That\'s a thoughtful question... / Let me put it this way...', 'Ganhe segundos preciosos para estruturar respostas em entrevistas sem perder naturalidade.', [
        ['compose', 'organizar (ideias)', '/kəmˈpoʊz/', 'verb', 'Pause briefly to compose your answer calmly.'],
        ['rephrase', 'reformular', '/ˌriːˈfreɪz/', 'verb', 'Let me rephrase that point to make it even clearer.'],
        ['angle', 'ângulo / ponto', '/ˈæŋ.ɡəl/', 'noun', 'That\'s a fresh angle worth exploring further.'],
        ['summarize', 'resumir', '/ˈsʌm.ə.raɪz/', 'verb', 'To summarize, three habits drive rapid fluency.'],
        ['poise', 'serenidade / postura', '/pɔɪz/', 'noun', 'A calm pace projects confidence and poise.'],
      ]],
      ['B1 Mock Diagnostic & Final Exam Launch', '5-Skill Diagnostic Check', 'Vocabulary + Grammar + Reading + Listening + Writing', 'Finalize sua preparação B1 e avance com segurança para a avaliação de certificação!', [
        ['diagnostic', 'diagnóstico', '/ˌdaɪ.əɡˈnɒs.tɪk/', 'adjective', 'Diagnostic results show exactly which topics to review.'],
        ['proficiency', 'proficiência', '/prəˈfɪʃ.ən.si/', 'noun', 'Balanced proficiency unites reading, listening, speaking, and writing.'],
        ['benchmark', 'referência', '/ˈbentʃ.mɑːrk/', 'noun', 'An 80% score verifies solid mastery of CEFR B1 benchmarks.'],
        ['refine', 'aperfeiçoar', '/rɪˈfaɪn/', 'verb', 'Review explanations carefully to refine accuracy.'],
        ['unlock', 'desbloquear', '/ʌnˈlɒk/', 'verb', 'Passing the B1 final exam unlocks Upper-Intermediate B2!'],
      ]],
    ],
  },
];

export const LEVEL_B1: CourseLevel = buildLevelFromCompact(
  'level-b1',
  'english-master-journey',
  'B1',
  'B1 — Intermediate',
  'Independência Comunicativa e Fluência Real',
  'Supere o nível elementar com narrativas completas, condicionais, voz passiva, discurso indireto e fluência para trabalho e viagens.',
  B1_MODULES
);
