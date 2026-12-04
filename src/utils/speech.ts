import { useCallback, useEffect, useRef, useState } from 'react';

export interface SpeakEnglishOptions {
  rate?: number;
  accent?: 'en-US' | 'en-GB';
  voiceGender?: 'auto' | 'female' | 'male';
  onEnd?: () => void;
  onLineChange?: (lineIndex: number) => void;
}

let cachedVoices: SpeechSynthesisVoice[] = [];
let activePlaybackToken = 0;

function loadVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    cachedVoices = voices;
  }
  return cachedVoices.length > 0 ? cachedVoices : voices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  try {
    window.speechSynthesis.addEventListener?.('voiceschanged', () => {
      loadVoices();
    });
  } catch {
    // Ignore on browsers without addEventListener on speechSynthesis
  }
}

const FEMALE_VOICE_HINTS =
  /samantha|aria|jenny|zira|susan|victoria|karen|moira|tessa|serena|martha|libby|sonia|natasha|fiona|female|woman|google us english|google uk english female/i;
const MALE_VOICE_HINTS =
  /david|guy|mark|george|daniel|alex|arthur|ryan|oliver|james|christopher|eric|male|man|google uk english male/i;

export function pickEnglishVoice(
  accent: 'en-US' | 'en-GB' = 'en-US',
  gender: 'auto' | 'female' | 'male' = 'auto'
): SpeechSynthesisVoice | null {
  const voices = loadVoices();
  if (!voices.length) return null;

  const langPrefix = accent.toLowerCase();
  const exactPool = voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
  const enPool = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const pool = exactPool.length > 0 ? exactPool : enPool;
  if (!pool.length) return null;

  const isNatural = (v: SpeechSynthesisVoice) => /natural|neural|google|online|premium|enhanced/i.test(v.name);

  if (gender === 'female') {
    return (
      pool.find((v) => isNatural(v) && FEMALE_VOICE_HINTS.test(v.name)) ||
      pool.find((v) => FEMALE_VOICE_HINTS.test(v.name)) ||
      enPool.find((v) => FEMALE_VOICE_HINTS.test(v.name)) ||
      pool[0]
    );
  }
  if (gender === 'male') {
    return (
      pool.find((v) => isNatural(v) && MALE_VOICE_HINTS.test(v.name)) ||
      pool.find((v) => MALE_VOICE_HINTS.test(v.name)) ||
      enPool.find((v) => MALE_VOICE_HINTS.test(v.name)) ||
      pool.find((v) => !FEMALE_VOICE_HINTS.test(v.name)) ||
      pool[0]
    );
  }

  return (
    pool.find((v) => isNatural(v)) ||
    pool.find((v) => FEMALE_VOICE_HINTS.test(v.name) || MALE_VOICE_HINTS.test(v.name)) ||
    pool[0]
  );
}

export interface DialogueSegment {
  speaker?: string;
  text: string;
  genderHint: 'female' | 'male';
}

const MALE_SPEAKER_NAMES = /^(lucas|peter|john|mark|david|carlos|rafael|daniel|pedro|paul|father|dad|uncle|brother|waiter|cashier|man|boy|driver|he|b|speaker 2|student|guest|customer|passenger)$/i;
const FEMALE_SPEAKER_NAMES = /^(ana|anna|maria|clara|julia|sarah|emily|mother|mom|aunt|sister|receptionist|woman|girl|she|a|speaker 1|teacher|agent|clerk|doctor|examiner|barista)$/i;

/**
 * Splits multi-speaker dialogues (either newline-separated or inline "Ana: ... Lucas: ...")
 * so native Web Speech can alternate female/male English voices automatically.
 */
export function parseDialogueSegments(rawText: string): DialogueSegment[] {
  const clean = rawText.trim();
  if (!clean) return [];

  // Normalize inline "Speaker: ... Speaker2: ..." into separate lines
  const normalized = clean.replace(
    /\s+(?=(?:[A-Z][a-zA-Z]{0,18}|Person\s+[AB]|Speaker\s+[12])\s*:\s+)/g,
    '\n'
  );
  const lines = normalized
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const speakerRegex = /^([A-Z][a-zA-Z0-9\s]{0,18}):\s*(.+)$/;
  const matchedSpeakers = lines.filter((l) => speakerRegex.test(l));

  if (matchedSpeakers.length < 2) {
    return [{ text: clean, genderHint: 'female' }];
  }

  const speakerGenderMap = new Map<string, 'female' | 'male'>();
  let nextToggle: 'female' | 'male' = 'female';

  return lines
    .map((line) => {
      const m = line.match(speakerRegex);
      if (!m) {
        return { text: line, genderHint: nextToggle };
      }
      const speaker = m[1].trim();
      const spoken = m[2].trim();
      const key = speaker.toLowerCase();
      let gender = speakerGenderMap.get(key);
      if (!gender) {
        if (FEMALE_SPEAKER_NAMES.test(key)) gender = 'female';
        else if (MALE_SPEAKER_NAMES.test(key)) gender = 'male';
        else {
          gender = nextToggle;
          nextToggle = nextToggle === 'female' ? 'male' : 'female';
        }
        speakerGenderMap.set(key, gender);
      }
      return { speaker, text: spoken, genderHint: gender };
    })
    .filter((seg) => Boolean(seg.text));
}

export function speakEnglish(
  text: string,
  rateOrOptions: number | SpeakEnglishOptions = 1.0,
  onEnd?: () => void
) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const clean = (text || '').trim();
  if (!clean) return;

  const opts: SpeakEnglishOptions =
    typeof rateOrOptions === 'number'
      ? { rate: rateOrOptions, onEnd }
      : rateOrOptions;

  const rate = Math.min(1.5, Math.max(0.55, Number(opts.rate ?? 0.95)));
  const accent: 'en-US' | 'en-GB' = opts.accent === 'en-GB' ? 'en-GB' : 'en-US';
  const voiceGender = opts.voiceGender || 'auto';

  window.speechSynthesis.cancel();
  const token = ++activePlaybackToken;

  const segments = voiceGender === 'auto' ? parseDialogueSegments(clean) : [{ text: clean, genderHint: voiceGender }];

  if (segments.length <= 1) {
    const utterance = new SpeechSynthesisUtterance(segments[0]?.text || clean);
    utterance.lang = accent;
    utterance.rate = rate;
    const preferred = pickEnglishVoice(accent, voiceGender);
    if (preferred) utterance.voice = preferred;
    utterance.onend = () => {
      if (token === activePlaybackToken) opts.onEnd?.();
    };
    utterance.onerror = () => {
      if (token === activePlaybackToken) opts.onEnd?.();
    };
    window.speechSynthesis.speak(utterance);
    return;
  }

  let index = 0;
  const speakNext = () => {
    if (token !== activePlaybackToken) return;
    if (index >= segments.length) {
      opts.onLineChange?.(-1);
      opts.onEnd?.();
      return;
    }
    const seg = segments[index];
    opts.onLineChange?.(index);
    const utterance = new SpeechSynthesisUtterance(seg.text);
    utterance.lang = accent;
    utterance.rate = rate;
    // Slight pitch differentiation ensures distinct speakers even if OS exposes 1 English voice
    utterance.pitch = seg.genderHint === 'male' ? 0.92 : 1.05;
    const preferred = pickEnglishVoice(accent, seg.genderHint);
    if (preferred) utterance.voice = preferred;
    utterance.onend = () => {
      if (token !== activePlaybackToken) return;
      index += 1;
      speakNext();
    };
    utterance.onerror = () => {
      if (token !== activePlaybackToken) return;
      opts.onLineChange?.(-1);
      opts.onEnd?.();
    };
    window.speechSynthesis.speak(utterance);
  };

  speakNext();
}

export function pauseSpeech() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.pause();
  }
}

export function resumeSpeech() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.resume();
  }
}

export function stopSpeech() {
  activePlaybackToken += 1;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Real browser MediaRecorder hook for Speaking Lab voice capture and self-playback.
 * Transparently records audio locally without fabricating fake AI pronunciation scores.
 */
export function useVoiceRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const startRecording = useCallback(async () => {
    setError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Seu navegador não suporta gravação de microfone neste ambiente.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setError('Permissão de microfone negada ou dispositivo não encontrado. Verifique as permissões do navegador.');
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  }, []);

  const clearRecording = useCallback(() => {
    setAudioUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, []);

  return { isRecording, audioUrl, error, startRecording, stopRecording, clearRecording };
}

export interface SpeechWordResult {
  word: string;
  matched: boolean;
}

export interface PronunciationAssessment {
  target: string;
  transcript: string;
  scorePercent: number;
  words: SpeechWordResult[];
  tipPt: string;
}

const CONTRACTION_EXPANSIONS: Record<string, string> = {
  "i'm": 'i am',
  "you're": 'you are',
  "we're": 'we are',
  "they're": 'they are',
  "he's": 'he is',
  "she's": 'she is',
  "it's": 'it is',
  "that's": 'that is',
  "there's": 'there is',
  "what's": 'what is',
  "where's": 'where is',
  "who's": 'who is',
  "let's": 'let us',
  "don't": 'do not',
  "doesn't": 'does not',
  "didn't": 'did not',
  "can't": 'cannot',
  "won't": 'will not',
  "isn't": 'is not',
  "aren't": 'are not',
  "wasn't": 'was not',
  "weren't": 'were not',
  "haven't": 'have not',
  "hasn't": 'has not',
  "hadn't": 'had not',
  "wouldn't": 'would not',
  "couldn't": 'could not',
  "shouldn't": 'should not',
  "i've": 'i have',
  "you've": 'you have',
  "we've": 'we have',
  "they've": 'they have',
  "i'll": 'i will',
  "you'll": 'you will',
  "we'll": 'we will',
  "they'll": 'they will',
  "i'd": 'i would',
  "you'd": 'you would',
  "gonna": 'going to',
  "wanna": 'want to',
};

export function normalizeSpeechWords(text: string): string[] {
  const rawTokens = (text || '')
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[^a-z0-9'\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const expanded: string[] = [];
  for (const tok of rawTokens) {
    const cleanTok = tok.replace(/^'+|'+$/g, '');
    if (!cleanTok) continue;
    const mapped = CONTRACTION_EXPANSIONS[cleanTok];
    if (mapped) {
      expanded.push(...mapped.split(' '));
    } else {
      expanded.push(cleanTok.replace(/'/g, ''));
    }
  }
  return expanded;
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[b.length];
}

export function scorePronunciation(targetPhrase: string, recognizedTranscript: string): PronunciationAssessment {
  const displayTokens = (targetPhrase || '').trim().split(/\s+/).filter(Boolean);
  const targetNorm = normalizeSpeechWords(targetPhrase);
  const spokenNorm = normalizeSpeechWords(recognizedTranscript);

  if (targetNorm.length === 0 || spokenNorm.length === 0) {
    return {
      target: targetPhrase,
      transcript: recognizedTranscript.trim(),
      scorePercent: 0,
      words: displayTokens.map((word) => ({ word, matched: false })),
      tipPt: 'Nenhuma palavra em inglês foi captada. Fale próximo ao microfone com clareza.',
    };
  }

  // Match each target display token (supporting expanded contractions)
  const spokenPool = [...spokenNorm];
  let matchedNormCount = 0;

  const consumeToken = (t: string): boolean => {
    const exactIdx = spokenPool.indexOf(t);
    if (exactIdx >= 0) {
      spokenPool.splice(exactIdx, 1);
      return true;
    }
    if (t.length >= 4) {
      const nearIdx = spokenPool.findIndex((s) => s.length >= 3 && levenshteinDistance(t, s) <= 1);
      if (nearIdx >= 0) {
        spokenPool.splice(nearIdx, 1);
        return true;
      }
    }
    return false;
  };

  // Evaluate original spoken tokens for display word highlighting
  const spokenSetCheck = [...spokenNorm];
  const wordResults: SpeechWordResult[] = displayTokens.map((displayWord) => {
    const pieces = normalizeSpeechWords(displayWord);
    if (pieces.length === 0) return { word: displayWord, matched: true };
    const matched = pieces.every((p) => {
      const idx = spokenSetCheck.indexOf(p);
      if (idx >= 0) {
        spokenSetCheck.splice(idx, 1);
        return true;
      }
      if (p.length >= 4) {
        const near = spokenSetCheck.findIndex((s) => s.length >= 3 && levenshteinDistance(p, s) <= 1);
        if (near >= 0) {
          spokenSetCheck.splice(near, 1);
          return true;
        }
      }
      return false;
    });
    return { word: displayWord, matched };
  });

  for (const t of targetNorm) {
    if (consumeToken(t)) matchedNormCount += 1;
  }

  const wordRatio = matchedNormCount / Math.max(1, targetNorm.length);
  const targetJoined = targetNorm.join(' ');
  const spokenJoined = spokenNorm.join(' ');
  const maxLen = Math.max(targetJoined.length, spokenJoined.length, 1);
  const charSimilarity = Math.max(0, 1 - levenshteinDistance(targetJoined, spokenJoined) / maxLen);

  // Length penalty if user spoke far fewer words than target
  const lengthRatio = Math.min(1, spokenNorm.length / Math.max(1, targetNorm.length));
  const rawScore = (wordRatio * 0.65 + charSimilarity * 0.35) * (0.35 + 0.65 * lengthRatio) * 100;
  const scorePercent = Math.max(0, Math.min(100, Math.round(rawScore)));

  let tipPt = 'Excelente pronúncia! Ritmo e clareza muito naturais.';
  if (scorePercent < 55) {
    tipPt = 'Ouça o modelo novamente e repita sílaba por sílaba com calma.';
  } else if (scorePercent < 80) {
    tipPt = 'Bom progresso! Foque nas palavras destacadas em vermelho para chegar acima de 85%.';
  } else if (scorePercent < 95) {
    tipPt = 'Ótima pronúncia! Falta apenas um ajuste fino de entonação.';
  }

  return {
    target: targetPhrase,
    transcript: recognizedTranscript.trim(),
    scorePercent,
    words: wordResults,
    tipPt,
  };
}

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<ArrayLike<BrowserSpeechRecognitionAlternative>>;
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((ev: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

function getSpeechRecognitionCtor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return Boolean(getSpeechRecognitionCtor());
}

export function usePronunciationEvaluator(accent: 'en-US' | 'en-GB' = 'en-US') {
  const [activePhraseId, setActivePhraseId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultsByPhrase, setResultsByPhrase] = useState<Record<string, PronunciationAssessment>>({});
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const supported = isSpeechRecognitionSupported();

  const stopEvaluation = useCallback(() => {
    try {
      recognitionRef.current?.abort();
    } catch {
      // ignore abort errors
    }
    recognitionRef.current = null;
    setIsListening(false);
    setActivePhraseId(null);
  }, []);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore cleanup abort
      }
    };
  }, []);

  const evaluatePhrase = useCallback(
    (phraseId: string, targetPhrase: string) => {
      setError(null);
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setError(
          'Seu navegador não suporta reconhecimento de fala Web Speech API. Recomendamos usar Google Chrome ou Microsoft Edge.'
        );
        return;
      }

      if (isListening && activePhraseId === phraseId) {
        stopEvaluation();
        return;
      }

      stopSpeech();
      stopEvaluation();

      try {
        const rec = new Ctor();
        rec.lang = accent;
        rec.interimResults = false;
        rec.maxAlternatives = 3;
        rec.continuous = false;

        rec.onresult = (ev) => {
          const resultGroup = ev.results?.[0];
          if (!resultGroup) return;

          let bestAssessment: PronunciationAssessment | null = null;
          for (let i = 0; i < resultGroup.length; i++) {
            const transcript = resultGroup[i]?.transcript || '';
            if (!transcript.trim()) continue;
            const candidate = scorePronunciation(targetPhrase, transcript);
            if (!bestAssessment || candidate.scorePercent > bestAssessment.scorePercent) {
              bestAssessment = candidate;
            }
          }

          if (bestAssessment) {
            setResultsByPhrase((prev) => ({ ...prev, [phraseId]: bestAssessment! }));
          }
        };

        rec.onerror = (ev) => {
          if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
            setError('Permissão do microfone negada. Libere o microfone na barra do navegador para avaliar sua fala.');
          } else if (ev.error === 'no-speech') {
            setError('Não detectamos fala. Clique em "Avaliar Fala (%)" e fale a frase em inglês em seguida.');
          } else if (ev.error !== 'aborted') {
            setError(`Não foi possível reconhecer a fala (${ev.error}). Tente falar novamente.`);
          }
          setIsListening(false);
          setActivePhraseId(null);
        };

        rec.onend = () => {
          setIsListening(false);
          setActivePhraseId(null);
        };

        recognitionRef.current = rec;
        setActivePhraseId(phraseId);
        setIsListening(true);
        rec.start();
      } catch {
        setError('Erro ao iniciar o reconhecimento de fala no navegador.');
        setIsListening(false);
        setActivePhraseId(null);
      }
    },
    [accent, activePhraseId, isListening, stopEvaluation]
  );

  return {
    supported,
    activePhraseId,
    isListening,
    error,
    resultsByPhrase,
    evaluatePhrase,
    stopEvaluation,
  };
}
