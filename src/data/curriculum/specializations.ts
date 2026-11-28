import type { CourseLevel } from '../../types/lms';
import { buildLevelFromCompact, type CompactModule } from './cefrB1.ts';

function makeMod(
  specs: [string, string, string, [string, string, string, string, [string, string, string, string, string][]][]][]
): CompactModule[] {
  return specs.map(([title, theme, description, lessons]) => ({ title, theme, description, lessons }));
}

// ============================================================================
// BUSINESS ENGLISH — 5 Modules × 6 Lessons = 30 Lessons
// ============================================================================
const BUSINESS_MODULES = makeMod([
  ['Business Foundations, Introductions & Interviews', 'Corporate Vocabulary & Hiring', 'Domine vocabulário executivo, entrevistas globais e networking de alto impacto.', [
    ['Core Business Vocabulary & Corporate Structure', 'Executive Terminology & Collocations', 'Report to / Oversee / Spearhead / Stakeholder', 'Domine os termos essenciais para navegar estruturas empresariais internacionais.', [
      ['stakeholder', 'parte interessada', '/ˈsteɪkˌhoʊl.dər/', 'noun', 'Every key stakeholder approved the Q3 expansion roadmap.'],
      ['headquarters', 'matriz / sede', '/ˌhedˈkwɔːr.tərz/', 'noun', 'Our regional headquarters is located in São Paulo.'],
      ['subsidiary', 'subsidiária', '/səbˈsɪd.i.er.i/', 'noun', 'She manages finance for our European subsidiary.'],
      ['oversee', 'supervisionar', '/ˌoʊ.vərˈsiː/', 'verb', 'He oversees an international team of twenty engineers.'],
      ['benchmark', 'referência de mercado', '/ˈbentʃ.mɑːrk/', 'noun', 'Customer satisfaction exceeded every industry benchmark.'],
    ]],
    ['High-Impact Networking & Elevator Pitches', 'Concise Self-Introductions (Present Simple + Perfect)', 'I lead... where we have helped clients reduce...', 'Apresente sua proposta profissional em 30 segundos com clareza e confiança.', [
      ['elevator pitch', 'apresentação rápida', '/ˈel.ɪ.veɪ.tər pɪtʃ/', 'noun', 'Keep your elevator pitch focused on measurable value.'],
      ['referral', 'indicação profissional', '/rɪˈfɜːr.əl/', 'noun', 'Warm referrals open doors much faster than cold messages.'],
      ['follow up', 'dar retorno / acompanhar', '/ˈfɒl.oʊ ʌp/', 'phrasal verb', 'Always follow up within twenty-four hours after networking.'],
      ['value-add', 'valor agregado', '/ˈvæl.juː æd/', 'noun', 'Highlight your distinct value-add right at the start.'],
      ['rapport', 'conexão / sintonia', '/ræˈpɔːr/', 'noun', 'Genuine curiosity builds instant professional rapport.'],
    ]],
    ['Acing International Job Interviews (STAR)', 'Past Simple + Quantified Action Verbs', 'Situation -> Task -> Action -> Result (%)', 'Estruture respostas comportamentais em entrevistas em inglês sem travar.', [
      ['accomplishment', 'realização', '/əˈkɒm.plɪʃ.mənt/', 'noun', 'Share one concrete accomplishment backed by numbers.'],
      ['shortlist', 'lista de finalistas', '/ˈʃɔːrt.lɪst/', 'verb', 'Her bilingual portfolio got her shortlisted immediately.'],
      ['track record', 'histórico comprovado', '/træk ˈrek.ərd/', 'noun', 'He brings a strong track record in SaaS operations.'],
      ['adaptable', 'adaptável', '/əˈdæp.tə.bəl/', 'adjective', 'Global recruiters prize calm, adaptable problem solvers.'],
      ['compensation', 'remuneração total', '/ˌkɒm.penˈseɪ.ʃən/', 'noun', 'Research market compensation before salary talks.'],
    ]],
    ['Crafting Global Resumes & LinkedIn Profiles', 'Resume Action Verbs & Parallel Bullet Lists', 'Led / Architected / Optimized + Outcome', 'Adapte seu currículo e perfil profissional aos padrões de recrutadores internacionais.', [
      ['summary', 'resumo executivo', '/ˈsʌm.ər.i/', 'noun', 'Your top summary should state your niche in three lines.'],
      ['streamline', 'otimizar processos', '/ˈstriːm.laɪn/', 'verb', 'Streamlined onboarding workflows, cutting wait times by 35%.'],
      ['cross-functional', 'multidisciplinar', '/ˌkrɒsˈfʌŋk.ʃən.əl/', 'adjective', 'Partnered with cross-functional teams across four time zones.'],
      ['proficiency', 'proficiência', '/prəˈfɪʃ.ən.si/', 'noun', 'List your verified CEFR English proficiency clearly.'],
      ['endorsement', 'recomendação', '/ɪnˈdɔːrs.mənt/', 'noun', 'Client endorsements strengthen LinkedIn credibility quickly.'],
    ]],
    ['Onboarding & Cross-Cultural Office Etiquette', 'Polite Modals & Indirect Requests', 'Would you mind walking me through...? / Could we sync...?', 'Comunique-se com naturalidade nos primeiros 90 dias em empresas multinacionais.', [
      ['onboarding', 'integração', '/ˈɒn.bɔːr.dɪŋ/', 'noun', 'Ask thoughtful questions throughout your onboarding month.'],
      ['etiquette', 'etiqueta profissional', '/ˈet.ɪ.ket/', 'noun', 'Video-call etiquette includes muting when not speaking.'],
      ['time zone', 'fuso horário', '/taɪm zoʊn/', 'noun', 'Always include time zones in global calendar invites.'],
      ['align', 'alinhar expectativas', '/əˈlaɪn/', 'verb', 'Let\'s align on deliverables during our Monday stand-up.'],
      ['clarify', 'esclarecer', '/ˈklær.ə.faɪ/', 'verb', 'Clarifying priorities early prevents rework later.'],
    ]],
    ['Salary & Promotion Conversations', 'Evidence-Based Persuasion Language', 'Based on my Q1–Q4 outcomes, I\'d like to discuss...', 'Conduza conversas sobre promoção e revisão salarial com dados e serenidade.', [
      ['scope', 'escopo de atuação', '/skoʊp/', 'noun', 'My role\'s scope has expanded significantly this year.'],
      ['contribution', 'contribuição', '/ˌkɒn.trɪˈbjuː.ʃən/', 'noun', 'Document key contributions quarterly before review season.'],
      ['leverage', 'alavanca', '/ˈlev.ər.ɪdʒ/', 'noun', 'Quantified impact gives calm leverage in salary talks.'],
      ['package', 'pacote de benefícios', '/ˈpæk.ɪdʒ/', 'noun', 'Evaluate equity, bonuses, and leave in the total package.'],
      ['advancement', 'progressão de carreira', '/ədˈvæns.mənt/', 'noun', 'Clear goals turn ambition into steady career advancement.'],
    ]],
  ]],
  ['Meetings, Presentations & Public Speaking', 'Leading Global Calls', 'Conduza reuniões produtivas, apresentações executivas e sessões de Q&A em inglês.', [
    ['Opening & Chairing Effective Meetings', 'Meeting Facilitation Phrases', 'Let\'s kick off... / Staying on schedule, let\'s move to...', 'Assuma a liderança de reuniões internacionais com pauta clara e objetividade.', [
      ['agenda', 'pauta da reunião', '/əˈdʒen.də/', 'noun', 'Circulate the agenda twenty-four hours before the call.'],
      ['kick off', 'iniciar', '/kɪk ɒf/', 'phrasal verb', 'Let\'s kick off with a two-minute revenue snapshot.'],
      ['minutes', 'ata da reunião', '/ˈmɪn.ɪts/', 'noun', 'Who is capturing action items in today\'s minutes?'],
      ['stay on track', 'manter o foco', '/steɪ ɒn træk/', 'phrase', 'Let\'s park that topic to stay on track with time.'],
      ['adjourn', 'encerrar sessão', '/əˈdʒɜːrn/', 'verb', 'With all owners assigned, let\'s adjourn five minutes early.'],
    ]],
    ['Interrupting Politely & Building Consensus', 'Diplomatic Turn-Taking Language', 'May I add one quick point? / Building on what Ana said...', 'Participe ativamente de reuniões rápidas em inglês sem parecer brusco.', [
      ['jump in', 'intervir brevemente', '/dʒʌmp ɪn/', 'phrasal verb', 'Sorry to jump in — could we verify that timeline?'],
      ['consensus', 'consenso', '/kənˈsen.səs/', 'noun', 'We reached consensus after weighing both risk scenarios.'],
      ['chime in', 'contribuir na fala', '/tʃaɪm ɪn/', 'phrasal verb', 'Feel free to chime in whenever you spot a gap.'],
      ['echo', 'corroborar / reforçar', '/ˈek.oʊ/', 'verb', 'I want to echo Carlos\'s point on customer retention.'],
      ['compromise', 'acordo mútuo', '/ˈkɒm.prə.maɪz/', 'noun', 'A phased rollout offered a practical compromise.'],
    ]],
    ['Structuring Compelling Executive Presentations', 'Signposting & Transitions', 'First, I\'ll walk you through... / Turning to our metrics...', 'Estruture apresentações de alto impacto do gancho inicial ao fechamento.', [
      ['signpost', 'sinalizar transição', '/ˈsaɪn.poʊst/', 'verb', 'Clear signposting helps global listeners follow effortlessly.'],
      ['deck', 'apresentação de slides', '/dek/', 'noun', 'Keep every slide in the executive deck uncluttered.'],
      ['takeaway', 'ponto principal', '/ˈteɪk.ə.weɪ/', 'noun', 'Each slide should communicate one unmistakable takeaway.'],
      ['narrative', 'fio condutor', '/ˈnær.ə.tɪv/', 'noun', 'Wrap financial charts inside a clear strategic narrative.'],
      ['call to action', 'chamada para ação', '/kɔːl tuː ˈæk.ʃən/', 'noun', 'Close your presentation with a specific call to action.'],
    ]],
    ['Presenting Charts, KPIs & Financial Metrics', 'Verbs & Prepositions of Change', 'Rose by 18% / Peaked at / Leveled off / Outperformed', 'Explique gráficos, MRR, crescimento e projeções sem hesitar nos números.', [
      ['quarter', 'trimestre', '/ˈkwɔːr.tər/', 'noun', 'Recurring revenue grew steadily throughout the second quarter.'],
      ['margin', 'margem', '/ˈmɑːr.dʒɪn/', 'noun', 'Operating margin improved after automating manual reports.'],
      ['forecast', 'previsão', '/ˈfɔːr.kæst/', 'noun', 'Our conservative forecast projects 25% annual growth.'],
      ['spike', 'pico repentino', '/spaɪk/', 'noun', 'We observed a seasonal spike in sign-ups during January.'],
      ['baseline', 'linha de base', '/ˈbeɪs.laɪn/', 'noun', 'Measure every campaign against last quarter\'s baseline.'],
    ]],
    ['Handling Tough Q&A Sessions With Poise', 'Bridging & Buying Thinking Time', 'That\'s an important question. Let me address the core point first...', 'Responda perguntas difíceis de clientes e diretores mantendo total controle.', [
      ['clarification', 'esclarecimento', '/ˌklær.ə.fɪˈkeɪ.ʃən/', 'noun', 'Thank you for asking for clarification on pricing terms.'],
      ['offline', 'em conversa separada', '/ˌɒfˈlaɪn/', 'adverb', 'Let\'s take that granular technical issue offline after the call.'],
      ['composure', 'serenidade', '/kəmˈpoʊ.ʒər/', 'noun', 'Pause for two seconds to answer with calm composure.'],
      ['circle back', 'retornar com resposta', '/ˈsɜːr.kəl bæk/', 'phrasal verb', 'I\'ll verify that figure with legal and circle back by Friday.'],
      ['transparent', 'transparente', '/trænsˈpær.ə.nt/', 'adjective', 'Admitting when you need to double-check builds trust.'],
    ]],
    ['Virtual Meetings & Asynchronous Video Updates', 'Concise Audio-First Communication', 'Context -> Update -> Blocker -> Next Step', 'Brilhe em reuniões remotas e gravações assíncronas para equipes globais.', [
      ['blocker', 'impedimento', '/ˈblɒk.ər/', 'noun', 'Flag project blockers early so peers can assist quickly.'],
      ['recap', 'resumo final', '/ˈriː.kæp/', 'noun', 'Post a three-bullet written recap right after every call.'],
      ['bandwidth', 'disponibilidade / capacidade', '/ˈbænd.wɪdθ/', 'noun', 'Do you have bandwidth to review the contract today?'],
      ['asynchronous', 'assíncrono', '/eɪˈsɪŋ.krə.nəs/', 'adjective', 'Short asynchronous videos replace unnecessary status calls.'],
      ['deliverable', 'entregável', '/dɪˈlɪv.ər.ə.bəl/', 'noun', 'Every deliverable is linked directly inside the workspace.'],
    ]],
  ]],
  ['Business Emails, Reports & Written Clarity', 'Professional Writing', 'Escreva e-mails executivos, relatórios, propostas comerciais e pareceres impecáveis.', [
    ['High-Clarity Business Emails & Subject Lines', 'Bottom-Line-Up-Front (BLUF) Structure', 'Action Required: [Topic] — Due [Date]', 'Escreva e-mails objetivos que recebem respostas rápidas de clientes estrangeiros.', [
      ['subject line', 'linha de assunto', '/ˈsʌb.dʒekt laɪn/', 'noun', 'A crisp subject line doubles email open rates.'],
      ['attachment', 'anexo', '/əˈtætʃ.mənt/', 'noun', 'Please find the signed invoice in the attachment.'],
      ['recipient', 'destinatário', '/rɪˈsɪp.i.ənt/', 'noun', 'Confirm every recipient before clicking Reply All.'],
      ['prompt', 'ágil / pronto', '/prɒmpt/', 'adjective', 'Thank you for your prompt reply this morning.'],
      ['regards', 'atenciosamente', '/rɪˈɡɑːrdz/', 'noun', 'Close semi-formal business emails with "Best regards".'],
    ]],
    ['Polite Follow-Ups & Gentle Reminders', 'Softening Modals & Diplomatic Tone', 'Just checking in on... / Whenever you have a moment...', 'Cobre aprovações e prazos em inglês sem soar impaciente ou passivo-agressivo.', [
      ['reminder', 'lembrete', '/rɪˈmaɪn.dər/', 'noun', 'Sending a gentle reminder regarding Thursday\'s proposal.'],
      ['touch base', 'fazer contato rápido', '/tʌtʃ beɪs/', 'phrase', 'Wanted to touch base before next week\'s milestone.'],
      ['pending', 'pendente', '/ˈpen.dɪŋ/', 'adjective', 'Two signatures remain pending on the supplier agreement.'],
      ['nudge', 'lembrete sutil', '/nʌdʒ/', 'noun', 'A courteous nudge keeps shared projects moving smoothly.'],
      ['appreciate', 'agradecer / valorizar', '/əˈpriː.ʃi.eɪt/', 'verb', 'I truly appreciate your help finalizing this today.'],
    ]],
    ['Writing Persuasive Commercial Proposals', 'Problem -> Solution -> ROI -> Timeline', 'To address [pain], we propose [solution], yielding [ROI].', 'Redija propostas comerciais convincentes em inglês para clientes globais.', [
      ['proposal', 'proposta comercial', '/prəˈpoʊ.zəl/', 'noun', 'Tailor every proposal directly to the client\'s stated goals.'],
      ['scope of work', 'escopo do trabalho', '/skoʊp əv wɜːrk/', 'noun', 'A clear scope of work prevents billing misunderstandings.'],
      ['deliverable', 'entrega acordada', '/dɪˈlɪv.ər.ə.bəl/', 'noun', 'Map each milestone deliverable to a calendar date.'],
      ['investment', 'investimento', '/ɪnˈvest.mənt/', 'noun', 'Frame pricing transparently as a measurable investment.'],
      ['sign-off', 'aprovação final', '/ˈsaɪn.ɒf/', 'noun', 'Implementation begins immediately upon written sign-off.'],
    ]],
    ['Executive Summaries & Analytical Reports', 'Formal Passive & Nominal Conciseness', 'Key Findings -> Root Cause -> Recommended Actions', 'Transforme dados operacionais em relatórios executivos claros e persuasivos.', [
      ['executive summary', 'sumário executivo', '/ɪɡˈzek.jə.tɪv ˈsʌm.ər.i/', 'noun', 'Senior directors read the executive summary before appendices.'],
      ['finding', 'achado / conclusão', '/ˈfaɪn.dɪŋ/', 'noun', 'Highlight the three highest-impact audit findings first.'],
      ['variance', 'desvio / variação', '/ˈver.i.əns/', 'noun', 'Explain any budget variance exceeding five percent.'],
      ['bottleneck', 'gargalo operacional', '/ˈbɒt.əl.nek/', 'noun', 'Automating QA removed our primary release bottleneck.'],
      ['recommendation', 'recomendação', '/ˌrek.ə.menˈdeɪ.ʃən/', 'noun', 'Rank recommendations by impact and implementation speed.'],
    ]],
    ['Delivering Difficult News & Apologies in Writing', 'Acknowledge -> Explain -> Resolve -> Prevent', 'We take full ownership of... Here is our immediate remedy.', 'Comunique atrasos ou incidentes por escrito preservando a confiança do cliente.', [
      ['ownership', 'responsabilidade plena', '/ˈoʊ.nər.ʃɪp/', 'noun', 'Taking clear ownership calms frustrated accounts immediately.'],
      ['remedy', 'solução corretiva', '/ˈrem.ə.di/', 'noun', 'Offer a concrete remedy rather than vague excuses.'],
      ['inconvenience', 'transtorno', '/ˌɪn.kənˈviːn.jəns/', 'noun', 'We sincerely apologize for the billing inconvenience.'],
      ['safeguard', 'medida preventiva', '/ˈseɪf.ɡɑːrd/', 'noun', 'New automated checks act as a permanent safeguard.'],
      ['trust', 'confiança', '/trʌst/', 'noun', 'Transparent recovery often deepens long-term customer trust.'],
    ]],
    ['Contracts, SLAs & Commercial Terms Basics', 'Precision Legal-Business Vocabulary', 'Renewal, termination, confidentiality, liability, SLA', 'Leia termos comerciais, NDAs e contratos de prestação de serviços com clareza.', [
      ['confidentiality', 'confidencialidade', '/ˌkɒn.fɪˌden.ʃiˈæl.ə.ti/', 'noun', 'Both parties signed a mutual confidentiality agreement.'],
      ['renewal', 'renovação', '/rɪˈnjuː.əl/', 'noun', 'Subscriptions feature transparent monthly auto-renewal.'],
      ['termination', 'rescisão', '/ˌtɜːr.mɪˈneɪ.ʃən/', 'noun', 'Confirm notice periods in the termination clause carefully.'],
      ['warranty', 'garantia contratual', '/ˈwɒr.ən.ti/', 'noun', 'Hardware suppliers provide a twenty-four-month warranty.'],
      ['clause', 'cláusula', '/klɔːz/', 'noun', 'Always review the payment terms clause before signing.'],
    ]],
  ]],
  ['Negotiation, Sales & Customer Success', 'Revenue & Retention', 'Domine vendas consultivas, negociação ganha-ganha e encantamento de clientes.', [
    ['Consultative Sales & Discovery Questions', 'Open-Ended Diagnostic Questions', 'What is currently holding back...? / How are you measuring...?', 'Faça perguntas consultivas que revelam necessidades reais do cliente.', [
      ['discovery', 'descoberta (vendas)', '/dɪˈskʌv.ər.i/', 'noun', 'Great discovery calls listen seventy percent of the time.'],
      ['pain point', 'dor / desafio do cliente', '/peɪn pɔɪnt/', 'noun', 'Connect every feature to a specific customer pain point.'],
      ['qualify', 'qualificar lead', '/ˈkwɒl.ɪ.faɪ/', 'verb', 'Qualify budget, authority, need, and timeline respectfully.'],
      ['solution', 'solução sob medida', '/səˈluː.ʃən/', 'noun', 'Present a clear solution rather than a generic feature list.'],
      ['prospect', 'potencial cliente', '/ˈprɒs.pekt/', 'noun', 'Send prospects a tailored recap right after the demo.'],
    ]],
    ['Handling Objections & Pricing Pushback', 'Feel-Felt-Found & Value Anchoring', 'I hear your concern on timing; let\'s look at the ROI...', 'Responda objeções de preço e prazo com segurança e postura consultiva.', [
      ['objection', 'objeção', '/əbˈdʒek.ʃən/', 'noun', 'Treat every objection as a request for clearer proof.'],
      ['anchor', 'ancorar valor', '/ˈæŋ.kər/', 'verb', 'Anchor pricing against the cost of solving nothing.'],
      ['pilot', 'projeto piloto', '/ˈpaɪ.lət/', 'noun', 'A thirty-day pilot removes perceived adoption risk.'],
      ['case study', 'estudo de caso', '/keɪs ˈstʌd.i/', 'noun', 'Share a relevant case study from a similar industry.'],
      ['commitment', 'compromisso', '/kəˈmɪt.mənt/', 'noun', 'Confirm a concrete next step before ending every call.'],
    ]],
    ['Win-Win Negotiation Tactics & Bargaining', 'Conditional Bargaining (If you can..., we can...)', 'Provided we commit annually, could we include onboarding?', 'Negocie termos comerciais buscando ganhos mútuos duradouros.', [
      ['bargain', 'negociar termos', '/ˈbɑːr.ɡən/', 'verb', 'Never give a discount without asking for a fair trade.'],
      ['bottom line', 'limite mínimo', '/ˈbɒt.əm laɪn/', 'noun', 'Know your walk-away bottom line before entering talks.'],
      ['counteroffer', 'contraproposta', '/ˈkaʊn.tərˌɒf.ər/', 'noun', 'Present your counteroffer calmly with clear rationale.'],
      ['mutual', 'mútuo', '/ˈmjuː.tʃu.əl/', 'adjective', 'Lasting contracts rest on unmistakable mutual benefit.'],
      ['close', 'fechar acordo', '/kloʊz/', 'verb', 'Summarize agreed points aloud to close smoothly.'],
    ]],
    ['Customer Service Excellence & De-Escalation', 'Empathy + Ownership + Clear ETA', 'I completely understand why that\'s frustrating; let me fix it now.', 'Atenda clientes internacionais com cordialidade, rapidez e foco em solução.', [
      ['de-escalate', 'acalmar / desescalar', '/ˌdiːˈes.kə.leɪt/', 'verb', 'A calm voice and active listening de-escalate tension fast.'],
      ['ticket', 'chamado de suporte', '/ˈtɪk.ɪt/', 'noun', 'Every priority billing ticket is resolved within four hours.'],
      ['turnaround', 'tempo de retorno', '/ˈtɜːrn.ə.raʊnd/', 'noun', 'Fast turnaround turns support into a competitive edge.'],
      ['satisfaction', 'satisfação', '/ˌsæt.ɪsˈfæk.ʃən/', 'noun', 'Measure customer satisfaction after every resolved case.'],
      ['courtesy', 'cortesia', '/ˈkɜːr.tə.si/', 'noun', 'Consistent courtesy defines premium global brands.'],
    ]],
    ['Customer Success, Retention & Renewals', 'Proactive Check-In Language', 'Looking at your usage this quarter, here are two ways to get more value...', 'Acompanhe clientes recorrentes para garantir resultados reais e renovação.', [
      ['retention', 'retenção', '/rɪˈten.ʃən/', 'noun', 'Customer success focuses on outcomes that drive retention.'],
      ['adoption', 'adoção do produto', '/əˈdɒp.ʃən/', 'noun', 'Track weekly adoption metrics to spot quiet accounts early.'],
      ['health score', 'índice de saúde', '/helθ skɔːr/', 'noun', 'A dropping health score triggers a proactive check-in call.'],
      ['advocate', 'defensor da marca', '/ˈæd.və.kət/', 'noun', 'Delighted subscribers become vocal brand advocates.'],
      ['renewal', 'renovação', '/rɪˈnjuː.əl/', 'noun', 'Smooth renewals start on day one of onboarding.'],
    ]],
    ['Partnerships & B2B Account Growth', 'Strategic Co-Marketing & Expansion Language', 'Exploring how we can co-create value for both audiences...', 'Desenvolva parcerias estratégicas e contas corporativas em inglês.', [
      ['partnership', 'parceria estratégica', '/ˈpɑːrt.nər.ʃɪp/', 'noun', 'Strategic partnerships expand reach without heavy ad spend.'],
      ['co-marketing', 'marketing conjunto', '/koʊ ˈmɑːr.kɪ.tɪŋ/', 'noun', 'Joint webinars are a proven B2B co-marketing channel.'],
      ['pipeline', 'funil comercial', '/ˈpaɪp.laɪn/', 'noun', 'Review qualified pipeline health every Monday morning.'],
      ['upside', 'potencial de ganho', '/ˈʌp.saɪd/', 'noun', 'Both companies share clear commercial upside in the pact.'],
      ['long-term', 'de longo prazo', '/ˌlɒŋˈtɜːrm/', 'adjective', 'Prioritize long-term reputation over quick transactions.'],
    ]],
  ]],
  ['Marketing, Entrepreneurship & Leadership', 'Growth & Strategy', 'Domine marketing digital, empreendedorismo SaaS, finanças e liderança global.', [
    ['Brand Positioning & Marketing Messaging', 'Benefit-Led Copywriting Structures', 'Focus on transformation, clarity, and concrete proof.', 'Comunique posicionamento de marca e propostas de valor em inglês persuasivo.', [
      ['positioning', 'posicionamento', '/pəˈzɪʃ.ən.ɪŋ/', 'noun', 'Sharp positioning makes your target audience feel understood.'],
      ['conversion', 'conversão', '/kənˈvɜːr.ʒən/', 'noun', 'Clear landing pages double organic visitor conversion.'],
      ['funnel', 'funil de marketing', '/ˈfʌn.əl/', 'noun', 'Audit every step of the acquisition funnel for friction.'],
      ['retention', 'retenção', '/rɪˈten.ʃən/', 'noun', 'Great marketing attracts; great product guarantees retention.'],
      ['audience', 'público-alvo', '/ˈɔː.di.əns/', 'noun', 'Speak your audience\'s real language, never buzzwords.'],
    ]],
    ['Digital Campaigns, SEO & Content Strategy', 'Analytics & Attribution Vocabulary', 'Organic traffic, click-through rate, customer acquisition cost', 'Planeje e analise campanhas digitais e métricas de crescimento em inglês.', [
      ['organic', 'orgânico (não pago)', '/ɔːrˈɡæn.ɪk/', 'adjective', 'Helpful educational articles build durable organic traffic.'],
      ['acquisition', 'aquisição', '/ˌæk.wɪˈzɪʃ.ən/', 'noun', 'Lower customer acquisition cost through strong referrals.'],
      ['engagement', 'engajamento', '/ɪnˈɡeɪdʒ.mənt/', 'noun', 'Interactive lessons create genuine daily engagement.'],
      ['attribution', 'atribuição de canal', '/ˌæt.rɪˈbjuː.ʃən/', 'noun', 'Clean attribution reveals which channels truly perform.'],
      ['campaign', 'campanha', '/kæmˈpeɪn/', 'noun', 'Test messaging in small campaigns before scaling spend.'],
    ]],
    ['Entrepreneurship, MVPs & Product-Market Fit', 'Lean Startup Vocabulary in English', 'Validate -> Build -> Measure -> Iterate', 'Fale sobre empreendedorismo, validação e criação de produtos digitais.', [
      ['founder', 'fundador(a)', '/ˈfaʊn.dər/', 'noun', 'Resilient founders talk directly with users every week.'],
      ['validate', 'validar hipótese', '/ˈvæl.ɪ.deɪt/', 'verb', 'Validate real demand before building complex features.'],
      ['traction', 'tração', '/ˈtræk.ʃən/', 'noun', 'Recurring usage is the truest signal of product traction.'],
      ['scalable', 'escalável', '/ˈskeɪ.lə.bəl/', 'adjective', 'Design clean systems that stay scalable under growth.'],
      ['iterate', 'iterar rapidamente', '/ˈɪt.ər.eɪt/', 'verb', 'Listen closely and iterate every two-week sprint.'],
    ]],
    ['SaaS Financial Literacy & P&L Basics', 'Revenue, Margin & Cash Flow English', 'MRR, ARR, gross margin, burn rate, break-even', 'Interprete DRE, fluxo de caixa e indicadores financeiros em inglês.', [
      ['cash flow', 'fluxo de caixa', '/kæʃ floʊ/', 'noun', 'Healthy cash flow keeps small businesses calm and agile.'],
      ['break-even', 'ponto de equilíbrio', '/ˈbreɪkˌiː.vən/', 'noun', 'The academy reached operational break-even in month six.'],
      ['overhead', 'custos fixos', '/ˈoʊ.vər.hed/', 'noun', 'Cloud architecture keeps fixed overhead remarkably lean.'],
      ['revenue', 'receita', '/ˈrev.ə.njuː/', 'noun', 'Monthly recurring revenue makes financial planning predictable.'],
      ['audit', 'auditoria financeira', '/ˈɔː.dɪt/', 'noun', 'Clean bookkeeping simplifies annual financial audits.'],
    ]],
    ['Project Management, Agile & Risk Control', 'Sprint Planning & Risk Matrix Language', 'Backlog, sprint, milestone, mitigation, retrospective', 'Gerencie projetos globais em metodologias ágeis e tradicionais em inglês.', [
      ['milestone', 'marco do projeto', '/ˈmaɪl.stoʊn/', 'noun', 'Celebrate completed milestones before starting the next sprint.'],
      ['roadmap', 'roteiro de produto', '/ˈroʊd.mæp/', 'noun', 'Share a transparent quarterly roadmap with stakeholders.'],
      ['mitigate', 'mitigar risco', '/ˈmɪt.ɪ.ɡeɪt/', 'verb', 'Automated tests mitigate regression risks on every deploy.'],
      ['retrospective', 'retrospectiva', '/ˌret.rəˈspek.tɪv/', 'noun', 'Weekly retrospectives surface practical process improvements.'],
      ['deadline', 'prazo', '/ˈded.laɪn/', 'noun', 'Realistic deadlines protect both quality and team morale.'],
    ]],
    ['Global Executive Leadership Capstone', 'Visionary & Grounded Leadership Communication', 'Clarity of mission + Discipline of execution', 'Consolide sua comunicação executiva em inglês para liderar projetos globais.', [
      ['stewardship', 'gestão responsável', '/ˈstjuː.ərd.ʃɪp/', 'noun', 'True leadership is humble stewardship of people and mission.'],
      ['alignment', 'alinhamento', '/əˈlaɪn.mənt/', 'noun', 'Repeat core values until alignment becomes second nature.'],
      ['empower', 'capacitar equipe', '/ɪmˈpaʊər/', 'verb', 'Great leaders empower teammates to own bold decisions.'],
      ['execution', 'execução', '/ˌek.sɪˈkjuː.ʃən/', 'noun', 'Vision inspires, but disciplined execution earns trust.'],
      ['impact', 'impacto duradouro', '/ˈɪm.pækt/', 'noun', 'Measure executive success by lasting human impact.'],
    ]],
  ]],
]);

// ============================================================================
// BIBLICAL ENGLISH — 5 Modules × 6 Lessons = 30 Lessons (Public Domain WEB/KJV)
// ============================================================================
const BIBLICAL_MODULES = makeMod([
  ['Foundations of Biblical English & Old Testament', 'Scripture Vocabulary & Creation', 'Explore vocabulário bíblico essencial usando traduções em domínio público (WEB/KJV).', [
    ['In the Beginning: Creation & Light (Genesis 1 — WEB)', 'Narrative Past & Parallelism', '"In the beginning, God created the heavens and the earth." (WEB)', 'Estude a cadência clara e solene do inglês bíblico na narrativa da Criação (World English Bible — domínio público).', [
      ['beginning', 'princípio / começo', '/bɪˈɡɪn.ɪŋ/', 'noun', 'In the beginning, God created the heavens and the earth.'],
      ['heavens', 'céus', '/ˈhev.ənz/', 'noun', 'The heavens declare the glory of God.'],
      ['light', 'luz', '/laɪt/', 'noun', 'God saw the light, and saw that it was good.'],
      ['create', 'criar', '/kriˈeɪt/', 'verb', 'Create in me a clean heart, O God.'],
      ['firmament', 'firmamento / expansão', '/ˈfɜːr.mə.mənt/', 'noun', 'The expanse of sky stretches brightly above the earth.'],
    ]],
    ['Covenant, Promise & Faith of Abraham (Genesis 12 — WEB)', 'Future Promise (I will bless...)', '"I will bless you... and you will be a blessing." (WEB)', 'Domine o vocabulário de aliança, promessa e vocação no Antigo Testamento.', [
      ['covenant', 'aliança / pacto', '/ˈkʌv.ə.nənt/', 'noun', 'A covenant represents a solemn, enduring promise.'],
      ['blessing', 'bênção', '/ˈbles.ɪŋ/', 'noun', 'You will be a blessing to all families of the earth.'],
      ['journey', 'jornada / peregrinação', '/ˈdʒɜːr.ni/', 'noun', 'By faith, Abraham began his journey to a new land.'],
      ['faith', 'fé / confiança', '/feɪθ/', 'noun', 'Faith trusts God\'s promise even before seeing the outcome.'],
      ['descendant', 'descendente', '/dɪˈsen.dənt/', 'noun', 'Look up at the stars and count your future descendants.'],
    ]],
    ['Deliverance & Guidance in Exodus (Exodus 14–20 — WEB)', 'Imperatives & Commandments', '"Stand still, and see the salvation of Yahweh." (WEB)', 'Compreenda verbos de libertação, mandamentos e peregrinação no Êxodo.', [
      ['deliverance', 'libertação', '/dɪˈlɪv.ər.əns/', 'noun', 'Exodus tells the story of deliverance and renewal.'],
      ['commandment', 'mandamento', '/kəˈmænd.mənt/', 'noun', 'Honor your father and mother is a timeless commandment.'],
      ['wilderness', 'deserto / ermo', '/ˈwɪl.dər.nəs/', 'noun', 'They were guided safely through the quiet wilderness.'],
      ['pillar', 'coluna', '/ˈpɪl.ər/', 'noun', 'A pillar of cloud led the people by day.'],
      ['honor', 'honrar', '/ˈɒn.ər/', 'verb', 'Honor wisdom, truth, and compassion in every season.'],
    ]],
    ['The Lord Is My Shepherd (Psalm 23 — WEB/KJV)', 'Metaphorical Present Simple & Poetic Rhythm', '"Yahweh is my shepherd; I shall lack nothing." (WEB)', 'Aprecie a beleza literária e o vocabulário pastoral do Salmo 23 em inglês.', [
      ['shepherd', 'pastor (de ovelhas)', '/ˈʃep.ərd/', 'noun', 'The Lord is my shepherd; I shall not want.'],
      ['pasture', 'pasto verdejante', '/ˈpæs.tʃər/', 'noun', 'He makes me lie down in green pastures.'],
      ['restore', 'restaurar', '/rɪˈstɔːr/', 'verb', 'He restores my soul and guides me on right paths.'],
      ['valley', 'vale', '/ˈvæl.i/', 'noun', 'Even though I walk through a dark valley, I fear no evil.'],
      ['mercy', 'misericórdia', '/ˈmɜːr.si/', 'noun', 'Surely goodness and loving kindness shall follow me all my days.'],
    ]],
    ['Wisdom Literature & Proverbs (Proverbs 3 — WEB)', 'Imperative Advice & Antithetical Parallelism', '"Trust in Yahweh with all your heart, and don\'t lean on..." (WEB)', 'Estude a estrutura poética de contraste dos Provérbios em inglês.', [
      ['wisdom', 'sabedoria', '/ˈwɪz.dəm/', 'noun', 'Blessed is the person who finds wisdom and understanding.'],
      ['understanding', 'entendimento', '/ˌʌn.dərˈstæn.dɪŋ/', 'noun', 'Do not lean solely on your own limited understanding.'],
      ['path', 'caminho / vereda', '/pæθ/', 'noun', 'Acknowledge Him in all your ways, and He will make your paths straight.'],
      ['humility', 'humildade', '/hjuːˈmɪl.ə.ti/', 'noun', 'Wisdom dwells alongside quiet humility and diligence.'],
      ['steadfast', 'firme / constante', '/ˈsted.fæst/', 'adjective', 'Let steadfast love and faithfulness never leave you.'],
    ]],
    ['Prophets, Justice & Hope (Isaiah 40 & Micah 6:8 — WEB)', 'Parallel Infinitives & Poetic Similes', '"To act justly, to love mercy, and to walk humbly..." (WEB)', 'Explore a linguagem profética de esperança, justiça e renovação.', [
      ['justice', 'justiça', '/ˈdʒʌs.tɪs/', 'noun', 'Act justly, love mercy, and walk humbly with your God.'],
      ['renew', 'renovar', '/rɪˈnjuː/', 'verb', 'Those who wait for the Lord will renew their strength.'],
      ['soar', 'voar alto', '/sɔːr/', 'verb', 'They will mount up with wings like eagles and soar.'],
      ['weary', 'cansado / fatigado', '/ˈwɪr.i/', 'adjective', 'He gives fresh strength to the faint and weary.'],
      ['comfort', 'consolo / conforto', '/ˈkʌm.fərt/', 'noun', 'Words of hope bring gentle comfort to anxious hearts.'],
    ]],
  ]],
  ['The Gospels & Teachings of Jesus', 'New Testament Narratives', 'Leia passagens centrais dos Evangelhos em domínio público e amplie seu vocabulário.', [
    ['The Beatitudes & Sermon on the Mount (Matthew 5 — WEB)', 'Adjectival Clauses ("Blessed are those who...")', '"Blessed are the peacemakers, for they shall be called..." (WEB)', 'Domine a estrutura rítmica e o vocabulário ético das Bem-Aventuranças.', [
      ['blessed', 'bem-aventurado / abençoado', '/ˈbles.ɪd/', 'adjective', 'Blessed are the pure in heart, for they shall see God.'],
      ['peacemaker', 'pacificador', '/ˈpiːsˌmeɪ.kər/', 'noun', 'Peacemakers sow reconciliation wherever conflict arises.'],
      ['meek', 'manso / gentil', '/miːk/', 'adjective', 'Blessed are the gentle and meek, for they inherit the earth.'],
      ['righteousness', 'retidão / justiça', '/ˈraɪ.tʃəs.nəs/', 'noun', 'Blessed are those who hunger and thirst for righteousness.'],
      ['salt and light', 'sal e luz', '/sɔːlt ənd laɪt/', 'phrase', 'Let your light shine clearly before others through good deeds.'],
    ]],
    ['The Lord\'s Prayer in English (Matthew 6:9–13 — WEB/KJV)', 'Subjunctive & Petitions ("May your kingdom come")', 'Give us today our daily bread, and forgive us...', 'Compare o inglês clássico (KJV) e contemporâneo (WEB) na Oração do Pai Nosso.', [
      ['hallowed', 'santificado', '/ˈhæl.oʊd/', 'adjective', 'Our Father in heaven, may your name be kept holy.'],
      ['kingdom', 'reino', '/ˈkɪŋ.dəm/', 'noun', 'May your kingdom come and your will be done on earth.'],
      ['daily bread', 'pão de cada dia', '/ˈdeɪ.li bred/', 'noun', 'Give us today our daily bread with grateful hearts.'],
      ['forgive', 'perdoar', '/fərˈɡɪv/', 'verb', 'Forgive us our debts, as we also forgive our debtors.'],
      ['temptation', 'tentação', '/tempˈteɪ.ʃən/', 'noun', 'Guide our steps and deliver us from evil.'],
    ]],
    ['Parable of the Sower & Good Soil (Matthew 13 — WEB)', 'Agricultural Metaphors & Narrative Past', '"Some seeds fell on good soil and yielded a crop..." (WEB)', 'Interprete parábolas e vocabulário simbólico nos Evangelhos.', [
      ['parable', 'parábola', '/ˈpær.ə.bəl/', 'noun', 'Jesus often taught profound truths through memorable parables.'],
      ['sower', 'semeador', '/ˈsoʊ.ər/', 'noun', 'A sower went out into the field to scatter good seed.'],
      ['soil', 'solo / terra', '/sɔɪl/', 'noun', 'Seed planted in fertile soil grows deep roots.'],
      ['harvest', 'colheita', '/ˈhɑːr.vəst/', 'noun', 'Patient tending produces an abundant autumn harvest.'],
      ['root', 'raiz', '/ruːt/', 'noun', 'Deep roots sustain a tree through dry summers.'],
    ]],
    ['The Good Samaritan & Neighborly Love (Luke 10 — WEB)', 'Dialogue & Compassionate Action Verbs', '"Which of these three proved to be a neighbor?" (WEB)', 'Pratique leitura narrativa e vocabulário de compaixão e serviço.', [
      ['compassion', 'compaixão', '/kəmˈpæʃ.ən/', 'noun', 'Seeing the wounded traveler, he was moved with compassion.'],
      ['neighbor', 'próximo / vizinho', '/ˈneɪ.bər/', 'noun', 'Love your neighbor as yourself is the golden summary.'],
      ['innkeeper', 'hospedeiro', '/ˈɪnˌkiː.pər/', 'noun', 'He asked the innkeeper to care for the injured man.'],
      ['mercy', 'misericórdia', '/ˈmɜːr.si/', 'noun', 'The true neighbor was the one who showed active mercy.'],
      ['go and do likewise', 'vá e faça o mesmo', '/ɡoʊ ənd duː ˈlaɪk.waɪz/', 'phrase', 'Compassion calls us to go and do likewise daily.'],
    ]],
    ['The Prodigal Son: Grace & Forgiveness (Luke 15 — WEB)', 'Contrast & Reconciliation Vocabulary', '"While he was still far off, his father saw him..." (WEB)', 'Aprofunde vocabulário de arrependimento, acolhimento e reconciliação.', [
      ['prodigal', 'pródigo', '/ˈprɒd.ɪ.ɡəl/', 'adjective', 'The prodigal son realized his mistake and returned home.'],
      ['embrace', 'abraçar', '/ɪmˈbreɪs/', 'verb', 'The father ran to meet and embrace his returning son.'],
      ['rejoice', 'alegrar-se', '/rɪˈdʒɔɪs/', 'verb', 'Let us celebrate and rejoice, for the lost is found.'],
      ['grace', 'graça', '/ɡreɪs/', 'noun', 'Unconditional grace welcomes everyone back to the table.'],
      ['reconciliation', 'reconciliação', '/ˌrek.ənˌsɪl.iˈeɪ.ʃən/', 'noun', 'Humility opens the door to lasting reconciliation.'],
    ]],
    ['The Good Shepherd & Living Water (John 4 & 10 — WEB)', 'Identity Statements ("I am...")', '"I am the good shepherd. The good shepherd lays down his life."', 'Estude as grandes metáforas do Evangelho de João em inglês.', [
      ['living water', 'água viva', '/ˈlɪv.ɪŋ ˈwɔː.tər/', 'noun', 'Living water symbolizes spiritual refreshment that endures.'],
      ['flock', 'rebanho', '/flɒk/', 'noun', 'The attentive shepherd knows every sheep in the flock.'],
      ['abundant', 'abundante', '/əˈbʌn.dənt/', 'adjective', 'I came that they may have life, and have it abundantly.'],
      ['voice', 'voz', '/vɔɪs/', 'noun', 'The sheep recognize the gentle voice of their shepherd.'],
      ['truth', 'verdade', '/truːθ/', 'noun', 'You will know the truth, and the truth will set you free.'],
    ]],
  ]],
  ['Epistles, Character & Christian Virtues', 'Letters of the New Testament', 'Estude o inglês argumentativo e encorajador das Epístolas (Romanos, Coríntios, Gálatas, Filipenses).', [
    ['The Way of Love (1 Corinthians 13 — WEB)', 'Poetic Definitions & Adjectives of Character', '"Love is patient and is kind; love doesn\'t envy." (WEB)', 'Domine um dos textos mais conhecidos da língua inglesa com precisão lexical.', [
      ['patient', 'paciente', '/ˈpeɪ.ʃənt/', 'adjective', 'Love is patient and kind in every relationship.'],
      ['envy', 'invejar', '/ˈen.vi/', 'verb', 'Genuine love does not envy or boast proudly.'],
      ['endure', 'suportar / perseverar', '/ɪnˈdjʊr/', 'verb', 'Love bears all things, hopes all things, endures all things.'],
      ['humble', 'humilde', '/ˈhʌm.bəl/', 'adjective', 'Love is never arrogant, rude, or self-seeking.'],
      ['greatest', 'maior / supremo', '/ˈɡreɪ.tɪst/', 'adjective', 'Faith, hope, and love remain — and the greatest is love.'],
    ]],
    ['The Fruit of the Spirit (Galatians 5:22–23 — WEB)', 'Abstract Nouns of Virtue', 'Love, joy, peace, patience, kindness, goodness, faithfulness, gentleness, self-control', 'Amplie seu vocabulário de virtudes e caráter em inglês.', [
      ['kindness', 'bondade / gentileza', '/ˈkaɪnd.nəs/', 'noun', 'Quiet kindness transforms tense rooms immediately.'],
      ['faithfulness', 'fidelidade', '/ˈfeɪθ.fəl.nəs/', 'noun', 'Faithfulness shows up reliably in ordinary tasks.'],
      ['gentleness', 'mansidão', '/ˈdʒen.təl.nəs/', 'noun', 'Gentleness is strength guided by wisdom and care.'],
      ['self-control', 'domínio próprio', '/ˌself.kənˈtroʊl/', 'noun', 'Self-control protects our words during heated moments.'],
      ['joy', 'alegria profunda', '/dʒɔɪ/', 'noun', 'Deep joy persists even beyond changing circumstances.'],
    ]],
    ['Peace, Gratitude & Renewal (Philippians 4 — WEB)', 'Imperatives of Calm & Encouragement', '"In nothing be anxious, but in everything, by prayer..." (WEB)', 'Aprenda expressões bíblicas de paz, gratidão e perseverança.', [
      ['thanksgiving', 'ação de graças', '/ˌθæŋksˈɡɪv.ɪŋ/', 'noun', 'Present your requests with sincere thanksgiving.'],
      ['contentment', 'contentamento', '/kənˈtent.mənt/', 'noun', 'I have learned the secret of quiet contentment in every season.'],
      ['noble', 'nobre', '/ˈnoʊ.bəl/', 'adjective', 'Fix your thoughts on whatever is true, noble, and pure.'],
      ['surpass', 'exceder / superar', '/sərˈpæs/', 'verb', 'Peace that surpasses all understanding will guard your heart.'],
      ['strengthen', 'fortalecer', '/ˈstreŋ.θən/', 'verb', 'I can do all things through Him who strengthens me.'],
    ]],
    ['Steadfastness & Transformation (Romans 12 — WEB)', 'Passive Transformation & Ethical Exhortation', '"Be transformed by the renewing of your mind." (WEB)', 'Estude vocabulário de renovação mental, serviço e hospitalidade.', [
      ['transform', 'transformar', '/trænsˈfɔːrm/', 'verb', 'Be transformed daily by the renewing of your mind.'],
      ['hospitality', 'hospitalidade', '/ˌhɒs.pɪˈtæl.ə.ti/', 'noun', 'Practice generous hospitality toward guests and strangers.'],
      ['sincere', 'sincero', '/sɪnˈsɪr/', 'adjective', 'Let love be sincere and free of hypocrisy.'],
      ['overcome', 'vencer / superar', '/ˌoʊ.vərˈkʌm/', 'verb', 'Do not be overcome by evil, but overcome evil with good.'],
      ['harmony', 'harmonia', '/ˈhɑːr.mə.ni/', 'noun', 'Live in harmony and peace with everyone as far as possible.'],
    ]],
    ['Practical Faith & Wise Speech (James 1 & 3 — WEB)', 'Listen Quickly, Speak Slowly', '"Be swift to hear, slow to speak, and slow to anger." (WEB)', 'Conecte a sabedoria prática de Tiago ao domínio da comunicação em inglês.', [
      ['swift', 'pronto / rápido', '/swɪft/', 'adjective', 'Be swift to listen and slow to speak in every dialogue.'],
      ['perseverance', 'perseverança', '/ˌpɜːr.səˈvɪr.əns/', 'noun', 'Testing develops patient perseverance and maturity.'],
      ['generous', 'generoso', '/ˈdʒen.ər.əs/', 'adjective', 'Wisdom is given generously to all who ask sincerely.'],
      ['rudder', 'leme', '/ˈrʌd.ər/', 'noun', 'A small rudder steers a mighty ship through rough seas.'],
      ['peaceable', 'pacífico', '/ˈpiː.sə.bəl/', 'adjective', 'True wisdom is pure, peaceable, gentle, and open to reason.'],
    ]],
    ['Cloud of Witnesses & Running the Race (Hebrews 11–12 — WEB)', 'Extended Athletic Metaphors', '"Let us run with patience the race set before us." (WEB)', 'Fale sobre propósito, perseverança e legado espiritual em inglês.', [
      ['assurance', 'certeza / convicção', '/əˈʃʊr.əns/', 'noun', 'Faith is the assurance of things hoped for.'],
      ['endurance', 'resistência / constância', '/ɪnˈdjʊr.əns/', 'noun', 'Run your race with steady endurance and clear focus.'],
      ['witness', 'testemunha', '/ˈwɪt.nəs/', 'noun', 'We are encouraged by a great cloud of faithful witnesses.'],
      ['anchor', 'âncora', '/ˈæŋ.kər/', 'noun', 'We have this hope as a firm and secure anchor for the soul.'],
      ['heritage', 'herança', '/ˈher.ɪ.tɪdʒ/', 'noun', 'Gratitude honors the spiritual heritage passed to us.'],
    ]],
  ]],
  ['Prayer, Worship & Fellowship in English', 'Devotional & Community Practice', 'Pratique vocabulário de oração, louvor, adoração e comunhão em igrejas internacionais.', [
    ['Everyday Prayer Vocabulary & Expressions', 'Reverent & Natural Prayer English', 'Thank you for... / Guide us in... / Grant us wisdom...', 'Aprenda a orar naturalmente em inglês contemporâneo claro e sincero.', [
      ['gratitude', 'gratidão', '/ˈɡræt.ɪ.tjuːd/', 'noun', 'Begin every prayer with sincere gratitude for today.'],
      ['intercede', 'interceder', '/ˌɪn.tərˈsiːd/', 'verb', 'We gather on Wednesdays to intercede for families in need.'],
      ['guidance', 'direção / orientação', '/ˈɡaɪ.dəns/', 'noun', 'Ask humbly for wisdom and guidance in big decisions.'],
      ['provision', 'provisão', '/prəˈvɪʒ.ən/', 'noun', 'We are thankful for daily provision and steady health.'],
      ['amen', 'amém (assim seja)', '/ɑːˈmen/', 'interjection', 'Amen expresses heartfelt agreement and trust.'],
    ]],
    ['Worship Songs, Hymns & Poetic Vocabulary', 'Poetic Imagery in Classic & Modern Hymns', 'Amazing grace, steadfast love, refuge, sanctuary', 'Compreenda letras de hinos clássicos e cânticos contemporâneos em inglês.', [
      ['praise', 'louvor / louvar', '/preɪz/', 'noun', 'Songs of praise lift weary spirits into gratitude.'],
      ['worship', 'adoração / adorar', '/ˈwɜːr.ʃɪp/', 'noun', 'Worship blends heartfelt music with daily integrity.'],
      ['refuge', 'refúgio', '/ˈref.juːdʒ/', 'noun', 'God is our refuge and strength in times of trouble.'],
      ['choir', 'coral', '/kwaɪər/', 'noun', 'The community choir rehearsed classic hymns in English.'],
      ['sanctuary', 'santuário', '/ˈsæŋk.tʃu.er.i/', 'noun', 'Morning quiet turns any room into a peaceful sanctuary.'],
    ]],
    ['Visiting an English-Speaking Church & Fellowship', 'Warm Community & Hospitality English', 'Welcome! Is this your first Sunday with us?', 'Sinta-se à vontade ao visitar congregações e eventos cristãos no exterior.', [
      ['fellowship', 'comunhão', '/ˈfel.oʊ.ʃɪp/', 'noun', 'Coffee after the service invites warm fellowship.'],
      ['congregation', 'congregação', '/ˌkɒŋ.ɡrɪˈɡeɪ.ʃən/', 'noun', 'The congregation welcomed international visitors warmly.'],
      ['usher', 'recepcionista (igreja)', '/ˈʌʃ.ər/', 'noun', 'A friendly usher handed us the Sunday bulletin.'],
      ['small group', 'pequeno grupo / célula', '/smɔːl ɡruːp/', 'noun', 'Weekly small groups deepen friendship and Bible reading.'],
      ['hospitality', 'hospitalidade', '/ˌhɒs.pɪˈtæl.ə.ti/', 'noun', 'Simple hospitality makes newcomers feel right at home.'],
    ]],
    ['Understanding Classic KJV vs Modern English (WEB)', 'Thee / Thou / Thy -> You / Your', 'Mapping archaic pronouns and -eth/-est verbs effortlessly', 'Leia traduções clássicas (KJV) e modernas (WEB) sem barreiras gramaticais.', [
      ['thou', 'tu (arcaico)', '/ðaʊ/', 'pronoun', 'In KJV English, "thou" simply means singular "you".'],
      ['thy', 'teu / tua (arcaico)', '/ðaɪ/', 'determiner', '"Thy word is a lamp" equals "Your word is a lamp".'],
      ['behold', 'eis / contemple', '/bɪˈhoʊld/', 'verb', '"Behold" invites readers to pause and pay close attention.'],
      ['translation', 'tradução', '/trænzˈleɪ.ʃən/', 'noun', 'Comparing two translations clarifies subtle Hebrew and Greek nuances.'],
      ['public domain', 'domínio público', '/ˈpʌb.lɪk dəˈmeɪn/', 'noun', 'Both KJV and WEB are freely readable public-domain texts.'],
    ]],
    ['Sharing Personal Testimony & Stories of Hope', 'Narrative Past & Present Impact', 'Before..., then..., and today I am grateful for...', 'Compartilhe sua história de vida e gratidão em inglês de forma autêntica.', [
      ['testimony', 'testemunho / relato', '/ˈtes.tɪ.mə.ni/', 'noun', 'A sincere testimony encourages listeners going through trials.'],
      ['encourage', 'encorajar', '/ɪnˈkʌr.ɪdʒ/', 'verb', 'Share your journey to encourage someone walking a similar road.'],
      ['turning point', 'ponto de mudança', '/ˈtɜːr.nɪŋ pɔɪnt/', 'noun', 'That quiet conversation became a lasting turning point.'],
      ['hope', 'esperança', '/hoʊp/', 'noun', 'Living hope steadies our heart during uncertain seasons.'],
      ['grateful', 'grato', '/ˈɡreɪt.fəl/', 'adjective', 'I remain deeply grateful for mentors who walked beside me.'],
    ]],
    ['Community Outreach & Compassionate Service', 'Volunteer & Humanitarian Vocabulary', 'Serving meals, tutoring youth, supporting refugees', 'Atue em projetos sociais, voluntariado e missões humanitárias em inglês.', [
      ['outreach', 'ação social / alcance', '/ˈaʊt.riːtʃ/', 'noun', 'Local outreach provides tutoring and warm meals weekly.'],
      ['volunteer', 'voluntário(a)', '/ˌvɒl.ənˈtɪr/', 'noun', 'Bilingual volunteers helped newcomers navigate city services.'],
      ['steward', 'mordomo / cuidador', '/ˈstjuː.ərd/', 'noun', 'Good stewards care faithfully for people and resources.'],
      ['generosity', 'generosidade', '/ˌdʒen.əˈrɒs.ə.ti/', 'noun', 'Cheerful generosity strengthens the entire neighborhood.'],
      ['dignity', 'dignidade', '/ˈdɪɡ.nə.ti/', 'noun', 'Every outreach effort treats neighbors with respect and dignity.'],
    ]],
  ]],
  ['Bible Study, Sermons & Servant Leadership', 'Teaching & Hermeneutics', 'Acompanhe pregações em inglês, conduza estudos bíblicos e exerça liderança servidora.', [
    ['Bible Study Methods: Observation, Interpretation, Application', 'Analytical Study Vocabulary', 'What does the text say? What does it mean? How do we live it?', 'Conduza estudos bíblicos indutivos em inglês com clareza e método.', [
      ['context', 'contexto histórico-literário', '/ˈkɒn.tekst/', 'noun', 'Always read a verse inside its surrounding chapter context.'],
      ['passage', 'passagem / trecho', '/ˈpæs.ɪdʒ/', 'noun', 'Read the passage aloud twice before writing observations.'],
      ['application', 'aplicação prática', '/ˌæp.lɪˈkeɪ.ʃən/', 'noun', 'Good study bridges ancient wisdom to daily application.'],
      ['cross-reference', 'referência cruzada', '/ˌkrɒsˈref.ər.əns/', 'noun', 'Cross-references illuminate recurring themes across Scripture.'],
      ['exegesis', 'exegese / leitura fiel', '/ˌek.sɪˈdʒiː.sɪs/', 'noun', 'Careful exegesis lets the original author speak clearly.'],
    ]],
    ['Listening to English Sermons & Lectures', 'Following Spoken Homiletics Structure', 'Introduction -> Textual Exposition -> Illustration -> Closing', 'Desenvolva compreensão auditiva para acompanhar pregações e conferências em inglês.', [
      ['sermon', 'sermão / pregação', '/ˈsɜːr.mən/', 'noun', 'Taking three-bullet notes helps you retain English sermons.'],
      ['exposition', 'exposição do texto', '/ˌek.spəˈzɪʃ.ən/', 'noun', 'Verse-by-verse exposition unpacks rich historical details.'],
      ['illustration', 'ilustração', '/ˌɪl.əˈstreɪ.ʃən/', 'noun', 'A vivid illustration anchors abstract theology in daily life.'],
      ['reflection', 'reflexão', '/rɪˈflek.ʃən/', 'noun', 'Close your notes with one practical question for reflection.'],
      ['clarity', 'clareza', '/ˈklær.ə.ti/', 'noun', 'Clear outline transitions make spoken messages easy to follow.'],
    ]],
    ['Leading a Small Group Discussion in English', 'Facilitating Open Questions', 'What stood out to you in verse four? / How does this apply today?', 'Formule perguntas abertas e conduza debates edificantes em pequenos grupos.', [
      ['facilitate', 'facilitar discussão', '/fəˈsɪl.ɪ.teɪt/', 'verb', 'Great hosts facilitate conversation rather than lecturing alone.'],
      ['insight', 'percepção', '/ˈɪn.saɪt/', 'noun', 'Quiet participants often share the deepest textual insights.'],
      ['respectful', 'respeitoso', '/rɪˈspekt.fəl/', 'adjective', 'Keep group dialogue warm, curious, and respectful.'],
      ['summarize', 'resumir', '/ˈsʌm.ə.raɪz/', 'verb', 'Summarize shared takeaways before closing in prayer.'],
      ['belonging', 'pertencimento', '/bɪˈlɒŋ.ɪŋ/', 'noun', 'Listening deeply creates genuine community belonging.'],
    ]],
    ['Servant Leadership in Practice', 'Leading by Serving (Mark 10:45 — WEB)', 'Humility, integrity, mentoring, accountability', 'Explore os princípios da liderança servidora em comunidades e organizações.', [
      ['servant leader', 'líder servidor', '/ˈsɜːr.vənt ˈliː.dər/', 'noun', 'A servant leader equips others to flourish and grow.'],
      ['shepherd', 'cuidar / pastorear', '/ˈʃep.ərd/', 'verb', 'Leaders shepherd teams with patience, vision, and fairness.'],
      ['mentorship', 'mentoria', '/ˈmen.tɔːr.ʃɪp/', 'noun', 'Faithful mentorship invests wisdom into the next generation.'],
      ['integrity', 'integridade', '/ɪnˈteɡ.rə.ti/', 'noun', 'Private integrity anchors public leadership authority.'],
      ['humility', 'humildade', '/hjuːˈmɪl.ə.ti/', 'noun', 'Humility welcomes honest counsel and continuous learning.'],
    ]],
    ['Peacemaking & Resolving Conflicts Gracefully', 'Gentle Speech & Active Reconciliation', '"A gentle answer turns away wrath." (Proverbs 15:1 — WEB)', 'Aplique princípios bíblicos de escuta e reconciliação em conflitos reais.', [
      ['reconcile', 'reconciliar', '/ˈrek.ən.saɪl/', 'verb', 'Seek to reconcile promptly before small hurts harden.'],
      ['gentle answer', 'resposta branda', '/ˈdʒen.təl ˈæn.sər/', 'noun', 'A gentle answer turns away anger and restores peace.'],
      ['forbearance', 'paciência mútua', '/fɔːrˈber.əns/', 'noun', 'Bear with one another in patient forbearance and love.'],
      ['listen', 'ouvir de coração', '/ˈlɪs.ən/', 'verb', 'Listen first to understand, not merely to win an argument.'],
      ['unity', 'unidade', '/ˈjuː.nə.ti/', 'noun', 'Protect community unity through humble, honest speech.'],
    ]],
    ['Biblical English Capstone: Teaching & Blessing Others', 'Integrating Scripture, Fluency & Service', 'Reading, praying, explaining, and encouraging clearly in English', 'Conclua sua especialização pronto para estudar, ensinar e servir globalmente.', [
      ['benediction', 'bênção final', '/ˌben.ɪˈdɪk.ʃən/', 'noun', 'Services often close with a timeless scriptural benediction.'],
      ['calling', 'vocação / chamado', '/ˈkɔː.lɪŋ/', 'noun', 'Language fluency expands how we live out our calling.'],
      ['equip', 'capacitar / equipar', '/ɪˈkwɪp/', 'verb', 'Study equips us to serve communities across borders.'],
      ['peace', 'paz (shalom)', '/piːs/', 'noun', 'May grace and peace accompany every step of your journey.'],
      ['steadfast', 'inabalável', '/ˈsted.fæst/', 'adjective', 'Stay steadfast in daily learning, kindness, and service.'],
    ]],
  ]],
]);

// ============================================================================
// KIDS ENGLISH — 5 Modules × 6 Lessons = 30 Child-Safe Playful Lessons
// ============================================================================
const KIDS_MODULES = makeMod([
  ['Alphabet, Colors & Happy Numbers', 'First Playful Words', 'Alfabeto, cores vibrantes, números de 1 a 20 e saudações alegres!', [
    ['ABC Song & Fun Letter Sounds (A–M)', 'Alphabet Sounds A to M', 'A is for Apple, B is for Ball, C is for Cat!', 'Aprenda os sons das letras de A até M cantando e repetindo em voz alta!', [
      ['apple', 'maçã', '/ˈæp.əl/', 'noun', 'A is for a crunchy red apple!'],
      ['ball', 'bola', '/bɔːl/', 'noun', 'B is for a bouncy blue ball!'],
      ['cat', 'gato', '/kæt/', 'noun', 'C is for a cute little cat!'],
      ['dog', 'cachorro', '/dɒɡ/', 'noun', 'D is for a happy brown dog!'],
      ['elephant', 'elefante', '/ˈel.ɪ.fənt/', 'noun', 'E is for a big friendly elephant!'],
    ]],
    ['Alphabet Adventure (N–Z) & Spelling My Name', 'Alphabet Sounds N to Z', 'N is for Nest, S is for Sun, Z is for Zebra!', 'Complete o alfabeto de N até Z e soletre seu próprio nome em inglês!', [
      ['nest', 'ninho', '/nest/', 'noun', 'N is for a little bird nest!'],
      ['octopus', 'polvo', '/ˈɒk.tə.pəs/', 'noun', 'O is for a purple octopus!'],
      ['sun', 'sol', '/sʌn/', 'noun', 'S is for the bright yellow sun!'],
      ['tiger', 'tigre', '/ˈtaɪ.ɡər/', 'noun', 'T is for a striped tiger!'],
      ['zebra', 'zebra', '/ˈziː.brə/', 'noun', 'Z is for a fast black-and-white zebra!'],
    ]],
    ['Rainbow Colors Everywhere!', 'It is + Color', 'It is red! It is yellow! My favorite color is blue!', 'Descubra todas as cores do arco-íris apontando objetos ao seu redor!', [
      ['red', 'vermelho', '/red/', 'adjective', 'The strawberry is bright red!'],
      ['blue', 'azul', '/bluː/', 'adjective', 'The daytime sky is sunny blue!'],
      ['yellow', 'amarelo', '/ˈjel.oʊ/', 'adjective', 'The cheerful sunflower is yellow!'],
      ['green', 'verde', '/ɡriːn/', 'adjective', 'The happy frog is green!'],
      ['purple', 'roxo', '/ˈpɜːr.pəl/', 'adjective', 'The sweet grapes are purple!'],
    ]],
    ['Counting 1 to 10 With Fingers & Stars', 'Numbers 1–10 & Plurals', 'One star, two stars, ten bright stars!', 'Conte de 1 a 10 brincando com estrelas e dedinhos!', [
      ['one', 'um', '/wʌn/', 'number', 'I see one golden star in the sky!'],
      ['three', 'três', '/θriː/', 'number', 'Count three jumping frogs: one, two, three!'],
      ['five', 'cinco', '/faɪv/', 'number', 'Give me a high five!'],
      ['seven', 'sete', '/ˈsev.ən/', 'number', 'There are seven colors in a rainbow!'],
      ['ten', 'dez', '/ten/', 'number', 'We have ten wiggle fingers!'],
    ]],
    ['Numbers 11 to 20 & How Old Are You?', 'I am [number] years old!', 'How old are you? I am seven years old!', 'Aprenda os números de 11 a 20 e conte quantos anos você tem em inglês!', [
      ['eleven', 'onze', '/ɪˈlev.ən/', 'number', 'Eleven butterflies dance in the garden!'],
      ['twelve', 'doze', '/twelv/', 'number', 'There are twelve months in a year!'],
      ['fifteen', 'quinze', '/ˌfɪfˈtiːn/', 'number', 'Count fifteen colorful blocks in the tower!'],
      ['twenty', 'vinte', '/ˈtwen.ti/', 'number', 'Hooray! You can count all the way to twenty!'],
      ['birthday', 'aniversário', '/ˈbɜːrθ.deɪ/', 'noun', 'Happy birthday! Make a joyful wish!'],
    ]],
    ['Hello, Goodbye & Magic Polite Words', 'Greetings & Polite Expressions', 'Hello! Please! Thank you! You\'re welcome!', 'Use as palavrinhas mágicas de educação em inglês todos os dias!', [
      ['hello', 'olá', '/həˈloʊ/', 'interjection', 'Hello, friend! Nice to see you today!'],
      ['please', 'por favor', '/pliːz/', 'adverb', 'May I have a crayon, please?'],
      ['thank you', 'obrigado(a)', '/θæŋk juː/', 'phrase', 'Thank you for sharing your toy with me!'],
      ['sorry', 'desculpa', '/ˈsɒr.i/', 'adjective', 'Oops, I am sorry! Let me help pick it up!'],
      ['goodbye', 'tchau / adeus', '/ɡʊdˈbaɪ/', 'interjection', 'Goodbye! See you tomorrow!'],
    ]],
  ]],
  ['Animals, Family & My Cozy World', 'Pets, Wildlife & Loved Ones', 'Conheça animais incríveis, a família, partes do corpo e emoções divertidas!', [
    ['Friendly Pets & Farm Animals', 'This is a... / It says...', 'This is a cow! That is a little duck!', 'Visite a fazenda divertida e descubra os animais em inglês!', [
      ['cow', 'vaca', '/kaʊ/', 'noun', 'The friendly cow eats green grass!'],
      ['duck', 'pato', '/dʌk/', 'noun', 'The yellow duck swims in the pond!'],
      ['horse', 'cavalo', '/hɔːrs/', 'noun', 'The brown horse runs across the field!'],
      ['sheep', 'ovelha', '/ʃiːp/', 'noun', 'The fluffy white sheep loves sunny hills!'],
      ['rabbit', 'coelho', '/ˈræb.ɪt/', 'noun', 'The little rabbit hops very fast!'],
    ]],
    ['Wild Zoo Animals & Big Adventures', 'Big / Small / Tall / Fast', 'The giraffe is tall! The turtle is small!', 'Explore o zoológico mágico descrevendo animais grandes e pequenos!', [
      ['lion', 'leão', '/ˈlaɪ.ən/', 'noun', 'The brave lion naps in the warm sun!'],
      ['giraffe', 'girafa', '/dʒɪˈræf/', 'noun', 'The tall giraffe eats leaves from high trees!'],
      ['monkey', 'macaco', '/ˈmʌŋ.ki/', 'noun', 'The playful monkey swings on branches!'],
      ['penguin', 'pinguim', '/ˈpeŋ.ɡwɪn/', 'noun', 'The cute penguin waddles on the snow!'],
      ['turtle', 'tartaruga', '/ˈtɜːr.təl/', 'noun', 'The gentle turtle carries its cozy shell!'],
    ]],
    ['My Loving Family Tree', 'This is my mom / dad / sister / brother', 'I love my family very much!', 'Apresente mamãe, papai, irmãos e avós em inglês!', [
      ['mom', 'mamãe', '/mɒm/', 'noun', 'My mom reads bedtime stories with me!'],
      ['dad', 'papai', '/dæd/', 'noun', 'My dad plays soccer in the park!'],
      ['sister', 'irmã', '/ˈsɪs.tər/', 'noun', 'My sister likes drawing rainbows!'],
      ['brother', 'irmão', '/ˈbrʌð.ər/', 'noun', 'My brother builds giant Lego rockets!'],
      ['grandpa', 'vovô', '/ˈɡræn.pɑː/', 'noun', 'My grandpa tells the funniest jokes!'],
    ]],
    ['Head, Shoulders, Knees & Body Parts', 'Touch your... / I have two...', 'I have two eyes, one nose, and ten toes!', 'Mexa o corpo inteiro aprendendo as partes do corpo cantando!', [
      ['head', 'cabeça', '/hed/', 'noun', 'Put your hands gently on your head!'],
      ['eyes', 'olhos', '/aɪz/', 'noun', 'I use my eyes to read colorful books!'],
      ['ears', 'orelhas', '/ɪrz/', 'noun', 'I use my ears to listen to fun songs!'],
      ['hands', 'mãos', '/hændz/', 'noun', 'Clap your hands when you learn a new word!'],
      ['feet', 'pés', '/fiːt/', 'noun', 'Jump up high on your two fast feet!'],
    ]],
    ['Happy, Sleepy, Surprised: My Feelings!', 'I feel happy! / Are you excited?', 'Today I feel happy and ready to learn!', 'Fale sobre suas emoções de forma divertida e carinhosa!', [
      ['happy', 'feliz', '/ˈhæp.i/', 'adjective', 'I feel super happy when I sing in English!'],
      ['excited', 'animado(a)', '/ɪkˈsaɪ.tɪd/', 'adjective', 'She is excited to earn five gold stars!'],
      ['sleepy', 'com sono', '/ˈsliː.pi/', 'adjective', 'The little kitten looks cozy and sleepy!'],
      ['brave', 'corajoso(a)', '/breɪv/', 'adjective', 'Be brave and try saying new English words!'],
      ['kind', 'gentil', '/kaɪnd/', 'adjective', 'Being kind makes every friend smile!'],
    ]],
    ['Cozy Clothes for Every Day', 'I am wearing a...', 'I am wearing a blue t-shirt and red sneakers!', 'Monte looks divertidos aprendendo os nomes das roupas em inglês!', [
      ['t-shirt', 'camiseta', '/ˈtiː.ʃɜːrt/', 'noun', 'My favorite t-shirt has a rocket on it!'],
      ['shoes', 'sapatos / tênis', '/ʃuːz/', 'noun', 'Tie your running shoes before we go outside!'],
      ['hat', 'chapéu / boné', '/hæt/', 'noun', 'Wear a sun hat at the beach!'],
      ['jacket', 'jaqueta', '/ˈdʒæk.ɪt/', 'noun', 'Put on your warm jacket when it is windy!'],
      ['socks', 'meias', '/sɒks/', 'noun', 'I am wearing silly striped socks today!'],
    ]],
  ]],
  ['Yummy Food, Fruits & Sweet Treats', 'Kitchen & Healthy Snacks', 'Frutas deliciosas, comidas saudáveis e como pedir lanches educadamente!', [
    ['Sweet Fruits Basket!', 'I like... / Do you like...?', 'I like bananas and strawberries!', 'Explore uma cesta colorida de frutas deliciosas em inglês!', [
      ['banana', 'banana', '/bəˈnæn.ə/', 'noun', 'Monkeys and kids love sweet yellow bananas!'],
      ['orange', 'laranja', '/ˈɒr.ɪndʒ/', 'noun', 'Fresh orange juice is yummy for breakfast!'],
      ['grape', 'uva', '/ɡreɪp/', 'noun', 'Purple grapes taste crisp and sweet!'],
      ['watermelon', 'melancia', '/ˈwɔː.tərˌmel.ən/', 'noun', 'Watermelon is green outside and red inside!'],
      ['mango', 'manga', '/ˈmæŋ.ɡoʊ/', 'noun', 'Sweet Brazilian mango is super delicious!'],
    ]],
    ['Yummy Breakfast & Lunch Plate', 'What is for lunch? / Let\'s eat!', 'I eat eggs, bread, and fresh fruit!', 'Monte um prato saudável falando os nomes dos alimentos em inglês!', [
      ['bread', 'pão', '/bred/', 'noun', 'Warm toasted bread smells wonderful!'],
      ['cheese', 'queijo', '/tʃiːz/', 'noun', 'A little yellow cheese sandwich is tasty!'],
      ['milk', 'leite', '/mɪlk/', 'noun', 'Drink a cool glass of milk in the morning!'],
      ['rice', 'arroz', '/raɪs/', 'noun', 'We love eating rice and beans for lunch!'],
      ['carrot', 'cenoura', '/ˈkær.ət/', 'noun', 'Crunchy orange carrots are great for rabbits too!'],
    ]],
    ['Snack Time & Polite Table Words', 'Can I have..., please?', 'Can I have some water, please? Thank you!', 'Peça lanches e água com muita educação na hora do recreio!', [
      ['water', 'água', '/ˈwɔː.tər/', 'noun', 'Can I have some cool water, please?'],
      ['cookie', 'biscoito', '/ˈkʊk.i/', 'noun', 'Share a homemade oat cookie with your friend!'],
      ['yogurt', 'iogurte', '/ˈjoʊ.ɡərt/', 'noun', 'Yogurt with berries is a healthy snack!'],
      ['spoon', 'colher', '/spuːn/', 'noun', 'Use a clean spoon to eat your soup!'],
      ['cup', 'copo / xícara', '/kʌp/', 'noun', 'Hold your colorful cup with both hands!'],
    ]],
    ['Fun Shapes Around the Kitchen', 'It is a circle / square / triangle / star!', 'A pizza slice is a triangle! A plate is a circle!', 'Encontre círculos, quadrados, triângulos e estrelas por toda a casa!', [
      ['circle', 'círculo', '/ˈsɜːr.kəl/', 'noun', 'The round clock on the wall is a circle!'],
      ['square', 'quadrado', '/skwer/', 'noun', 'A cheese cracker has four equal sides like a square!'],
      ['triangle', 'triângulo', '/ˈtraɪ.æŋ.ɡəl/', 'noun', 'A folded sandwich makes a neat triangle!'],
      ['star', 'estrela', '/stɑːr/', 'noun', 'Draw a bright golden star on your chart!'],
      ['heart', 'coração', '/hɑːrt/', 'noun', 'Cut out a pink paper heart for Mom!'],
    ]],
    ['Tasting Flavors: Sweet, Crunchy & Warm', 'It tastes sweet / yummy / crunchy!', 'Apples are crunchy and sweet!', 'Descreva sabores e texturas divertidas em inglês!', [
      ['sweet', 'doce', '/swiːt/', 'adjective', 'Ripe strawberries taste naturally sweet!'],
      ['crunchy', 'crocante', '/ˈkrʌn.tʃi/', 'adjective', 'Fresh carrots are super crunchy!'],
      ['warm', 'quentinho', '/wɔːrm/', 'adjective', 'Vegetable soup feels cozy and warm!'],
      ['cold', 'geladinho', '/koʊld/', 'adjective', 'Cold fruit popsicles are fun on sunny days!'],
      ['yummy', 'delicioso', '/ˈjʌm.i/', 'adjective', 'Mmm, this fruit salad is really yummy!'],
    ]],
    ['Picnic in the Park Party!', 'Let\'s pack a...', 'Let\'s pack apples, sandwiches, and a blanket!', 'Organize um piquenique divertido revisando frutas, comidas e cores!', [
      ['picnic', 'piquenique', '/ˈpɪk.nɪk/', 'noun', 'A sunny park picnic is so much fun!'],
      ['basket', 'cesta', '/ˈbæs.kɪt/', 'noun', 'Put the napkins inside our picnic basket!'],
      ['blanket', 'manta / toalha', '/ˈblæŋ.kɪt/', 'noun', 'Spread the big red blanket on the grass!'],
      ['sandwich', 'sanduíche', '/ˈsænd.wɪtʃ/', 'noun', 'I made a healthy cheese and tomato sandwich!'],
      ['share', 'compartilhar', '/ʃer/', 'verb', 'Sharing snacks makes every picnic sweeter!'],
    ]],
  ]],
  ['Toys, School & Playtime Fun', 'Classroom & Games', 'Brinquedos, materiais escolares, brincadeiras e ações divertidas!', [
    ['My Favorite Toys Box', 'I have a... / Let\'s play with...', 'Let\'s play with blocks and teddy bears!', 'Descubra os nomes dos brinquedos mais legais em inglês!', [
      ['teddy bear', 'ursinho de pelúcia', '/ˈted.i ber/', 'noun', 'My soft teddy bear sits on my pillow!'],
      ['blocks', 'blocos de montar', '/blɒks/', 'noun', 'Let\'s build a tall castle with wooden blocks!'],
      ['puzzle', 'quebra-cabeça', '/ˈpʌz.əl/', 'noun', 'We finished a twenty-piece dinosaur puzzle!'],
      ['kite', 'pipa', '/kaɪt/', 'noun', 'Watch the colorful kite fly high in the wind!'],
      ['bike', 'bicicleta', '/baɪk/', 'noun', 'Wear your helmet when you ride your bike!'],
    ]],
    ['Inside My School Backpack', 'Open your book! / Pick up your pencil!', 'I have a pencil, crayons, and a notebook!', 'Prepare a mochila da escola falando cada material em inglês!', [
      ['pencil', 'lápis', '/ˈpen.səl/', 'noun', 'Draw a smiling sun with your yellow pencil!'],
      ['crayon', 'giz de cera', '/ˈkreɪ.ɒn/', 'noun', 'Color the ocean with a bright blue crayon!'],
      ['book', 'livro', '/bʊk/', 'noun', 'Open your picture book to page one!'],
      ['eraser', 'borracha', '/ɪˈreɪ.zər/', 'noun', 'Mistakes are okay — just use your eraser!'],
      ['backpack', 'mochila', '/ˈbæk.pæk/', 'noun', 'Zip up your school backpack before we go!'],
    ]],
    ['Fun Action Verbs: Jump, Dance & Sing!', 'I can + action verb!', 'I can jump! I can sing! I can draw!', 'Brinque de estátua e mímica aprendendo verbos de movimento com "I can"!', [
      ['jump', 'pular', '/dʒʌmp/', 'verb', 'I can jump like a happy kangaroo!'],
      ['sing', 'cantar', '/sɪŋ/', 'verb', 'Let\'s sing our ABC song together!'],
      ['dance', 'dançar', '/dæns/', 'verb', 'Spin around and dance to the music!'],
      ['draw', 'desenhar', '/drɔː/', 'verb', 'I can draw a friendly green dinosaur!'],
      ['swim', 'nadar', '/swɪm/', 'verb', 'Little fish can swim very fast!'],
    ]],
    ['At the Playground With Friends', 'Let\'s go on the... / Take turns!', 'Let\'s play on the slide and the swing!', 'Aprenda a brincar no parquinho com amizade e respeito!', [
      ['slide', 'escorregador', '/slaɪd/', 'noun', 'Wheee! Go down the yellow slide!'],
      ['swing', 'balanço', '/swɪŋ/', 'noun', 'Push me gently on the playground swing!'],
      ['sandbox', 'caixa de areia', '/ˈsænd.bɒks/', 'noun', 'Build a sandcastle in the sandbox!'],
      ['friend', 'amigo(a)', '/frend/', 'noun', 'Taking turns makes everyone a great friend!'],
      ['laugh', 'rir / gargalhar', '/læf/', 'verb', 'We laugh together during tag games!'],
    ]],
    ['Music, Instruments & Rhythm', 'Listen to the... / Play the...', 'Tap the drum! Clap to the beat!', 'Descubra instrumentos musicais e ritmos divertidos em inglês!', [
      ['drum', 'tambor', '/drʌm/', 'noun', 'Tap a happy rhythm on the little drum!'],
      ['guitar', 'violão / guitarra', '/ɡɪˈtɑːr/', 'noun', 'Strum the guitar while we sing together!'],
      ['piano', 'piano', '/piˈæn.oʊ/', 'noun', 'Press the white and black piano keys!'],
      ['music', 'música', '/ˈmjuː.zɪk/', 'noun', 'Happy music makes learning English awesome!'],
      ['clap', 'bater palmas', '/klæp/', 'verb', 'Clap your hands three times: one, two, three!'],
    ]],
    ['Bedtime Stories & Sweet Dreams', 'Good night! / Sweet dreams!', 'Brush your teeth, read a story, and say good night!', 'Crie uma rotina tranquila de dormir em inglês!', [
      ['moon', 'lua', '/muːn/', 'noun', 'Look at the glowing silver moon outside!'],
      ['pillow', 'travesseiro', '/ˈpɪl.oʊ/', 'noun', 'Rest your head on your soft pillow!'],
      ['story', 'história', '/ˈstɔːr.i/', 'noun', 'Let\'s read one adventure story before sleep!'],
      ['dream', 'sonho / sonhar', '/driːm/', 'noun', 'Have sweet dreams about flying rockets!'],
      ['good night', 'boa noite', '/ɡʊd naɪt/', 'phrase', 'Good night, moon! Good night, stars!'],
    ]],
  ]],
  ['Weather, Nature & Everyday Kids Magic', 'Seasons & Daily Expressions', 'Clima, natureza, dias da semana e expressões do dia a dia das crianças!', [
    ['Sunny, Rainy, Windy: What\'s the Weather?', 'It is sunny / rainy / cloudy / windy!', 'Look out the window! It is sunny today!', 'Vire um repórter do tempo falando o clima em inglês todos os dias!', [
      ['sunny', 'ensolarado', '/ˈsʌn.i/', 'adjective', 'It is warm and sunny — let\'s go outside!'],
      ['rainy', 'chuvoso', '/ˈreɪ.ni/', 'adjective', 'Grab your umbrella on a rainy afternoon!'],
      ['cloudy', 'nublado', '/ˈklaʊ.di/', 'adjective', 'Fluffy clouds float in the cloudy sky!'],
      ['windy', 'ventoso', '/ˈwɪn.di/', 'adjective', 'A windy day is perfect for flying a kite!'],
      ['rainbow', 'arco-íris', '/ˈreɪn.boʊ/', 'noun', 'After rain and sun, look for a bright rainbow!'],
    ]],
    ['Nature Walk: Trees, Flowers & Bugs', 'I see a... / Look at that...', 'I see a butterfly on a pink flower!', 'Faça uma expedição mágica pela natureza aprendendo novos nomes!', [
      ['tree', 'árvore', '/triː/', 'noun', 'Birds sing high in the tall green tree!'],
      ['flower', 'flor', '/ˈflaʊ.ər/', 'noun', 'Smell the lovely yellow flower in the garden!'],
      ['butterfly', 'borboleta', '/ˈbʌt.ər.flaɪ/', 'noun', 'A colorful butterfly flutters past my nose!'],
      ['ladybug', 'joaninha', '/ˈleɪ.di.bʌɡ/', 'noun', 'Count the tiny black spots on the red ladybug!'],
      ['leaf', 'folha', '/liːf/', 'noun', 'Find a shiny green leaf on the ground!'],
    ]],
    ['Days of the Week Song', 'Today is... / Tomorrow is...', 'Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday!', 'Cante e memorize os 7 dias da semana em inglês rapidinho!', [
      ['Monday', 'segunda-feira', '/ˈmʌn.deɪ/', 'noun', 'Monday starts a brand-new learning week!'],
      ['Wednesday', 'quarta-feira', '/ˈwenz.deɪ/', 'noun', 'Wednesday is right in the middle of the week!'],
      ['Friday', 'sexta-feira', '/ˈfraɪ.deɪ/', 'noun', 'Hooray! Friday is game afternoon!'],
      ['Saturday', 'sábado', '/ˈsæt.ər.deɪ/', 'noun', 'On Saturday we visit the park with family!'],
      ['Sunday', 'domingo', '/ˈsʌn.deɪ/', 'noun', 'Sunday is a cozy day to rest and read!'],
    ]],
    ['Vehicles That Go Zoom!', 'By car / by bus / on a train!', 'The red fire truck goes fast! The rocket flies to space!', 'Explore carros, trens, barcos, aviões e foguetes em inglês!', [
      ['car', 'carro', '/kɑːr/', 'noun', 'Buckle your seatbelt inside the family car!'],
      ['train', 'trem', '/treɪn/', 'noun', 'Choo-choo! The blue train crosses the bridge!'],
      ['boat', 'barco', '/boʊt/', 'noun', 'Sail the little white boat across the lake!'],
      ['airplane', 'avião', '/ˈer.pleɪn/', 'noun', 'Wave at the shiny airplane above the clouds!'],
      ['rocket', 'foguete', '/ˈrɒk.ɪt/', 'noun', 'Three, two, one — blast off in a space rocket!'],
    ]],
    ['Everyday Kids Expressions & Asking Questions', 'What is this? / Where is my...? / Can I help?', 'Good job! Let\'s try again! You can do it!', 'Use frases naturais que crianças falantes de inglês usam o dia inteiro!', [
      ['good job', 'bom trabalho!', '/ɡʊd dʒɒb/', 'phrase', 'Good job! You remembered every color word!'],
      ['let\'s go', 'vamos lá!', '/lets ɡoʊ/', 'phrase', 'Put on your shoes — let\'s go play!'],
      ['excuse me', 'com licença', '/ɪkˈskjuːz miː/', 'phrase', 'Excuse me, may I pass by?'],
      ['watch out', 'cuidado!', '/wɒtʃ aʊt/', 'phrase', 'Watch out for that big puddle!'],
      ['awesome', 'incrível / legal!', '/ˈɔː.səm/', 'adjective', 'You finished your puzzle — awesome work!'],
    ]],
    ['Kids English Super Star Graduation!', 'Reviewing Everything I Can Say in English!', 'Hello! My name is...! I love colors, animals, and learning!', 'Comemore sua jornada Kids English ganhando muitas estrelas brilhantes!', [
      ['superstar', 'superestrela', '/ˈsuː.pər.stɑːr/', 'noun', 'You are a true English superstar today!'],
      ['trophy', 'troféu', '/ˈtroʊ.fi/', 'noun', 'Here is your shining gold learning trophy!'],
      ['proud', 'orgulhoso(a)', '/praʊd/', 'adjective', 'Your family is so proud of your effort!'],
      ['adventure', 'aventura', '/ədˈven.tʃər/', 'noun', 'Learning English is a joyful lifelong adventure!'],
      ['hooray', 'viva / eba!', '/hʊˈreɪ/', 'interjection', 'Hooray! You completed all thirty Kids English lessons!'],
    ]],
  ]],
]);

export const BUSINESS_LEVEL: CourseLevel = buildLevelFromCompact(
  'level-business',
  'business-english',
  'SPEC',
  'Business English Mastery',
  '30 Aulas de Inglês Corporativo & Liderança',
  'Vocabulário executivo, entrevistas STAR, reuniões globais, apresentações, negociação, e-mails, vendas, atendimento, marketing e finanças.',
  BUSINESS_MODULES,
  30
);

export const BIBLICAL_LEVEL: CourseLevel = buildLevelFromCompact(
  'level-biblical',
  'biblical-english',
  'SPEC',
  'Biblical English Journey',
  '30 Aulas com Textos em Domínio Público (WEB / KJV)',
  'Antigo e Novo Testamento, vocabulário bíblico, oração, louvor, pregações, estudo bíblico indutivo e liderança servidora.',
  BIBLICAL_MODULES,
  30
);

const rawKids = buildLevelFromCompact(
  'level-kids',
  'kids-english',
  'KIDS',
  'Kids English Adventure',
  '30 Aulas Lúdicas & Ambiente Seguro (LGPD)',
  'Alfabeto, cores, números, animais, família, frutas, comidas, brinquedos, escola, corpo, roupas, formas, clima e expressões diárias.',
  KIDS_MODULES,
  30
);

const KIDS_PALETTE = ['#06B6D4', '#8B5CF6', '#F59E0B', '#10B981', '#EC4899', '#3B82F6'];
rawKids.modules.forEach((mod) => {
  mod.lessons.forEach((l, idx) => {
    l.isFreePreview = l.lessonNumber <= 2;
    l.kidsColor = KIDS_PALETTE[(l.lessonNumber + idx) % KIDS_PALETTE.length];
    l.kidsSongLyric = `Sing aloud with rhythm: "${l.focusVocab.map((v) => v[0]).join(' • ')}" — Clap twice and repeat "${l.focusVocab[0][4]}"`;
  });
});

export const KIDS_LEVEL: CourseLevel = rawKids;
