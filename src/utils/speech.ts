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
