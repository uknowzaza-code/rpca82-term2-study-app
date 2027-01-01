import { useCallback, useEffect, useRef, useState } from 'react';

export interface TtsPlaylistItem {
  id: string;
  label: string;
  text: string;
}

export type TtsSpeed = 0.8 | 1 | 1.25 | 1.5;

export interface ThaiTtsController {
  isSupported: boolean;
  isSpeaking: boolean;
  isPaused: boolean;
  speed: TtsSpeed;
  loopPlaylist: boolean;
  currentIndex: number;
  totalItems: number;
  currentLabel: string;
  setSpeed: (speed: TtsSpeed) => void;
  setLoopPlaylist: (loop: boolean) => void;
  speakSingle: (label: string, text: string) => void;
  startPlaylist: (items: TtsPlaylistItem[], startIndex?: number) => void;
  togglePause: () => void;
  stop: () => void;
  next: () => void;
  prev: () => void;
}

/**
 * Splits long Thai/English legal text into <=220-char chunks along natural
 * pauses so Chromium Web Speech API never silently stalls mid-statute.
 */
export function chunkThaiSpeechText(rawText: string, maxChunkLength = 220): string[] {
  const cleaned = rawText.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];

  const paragraphs = cleaned
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const para of paragraphs) {
    if (para.length <= maxChunkLength) {
      chunks.push(para);
      continue;
    }

    const parts = para.split(/(?<=[.?!;:])\s+|\s{2,}/).filter(Boolean);
    let buffer = '';
    for (const part of parts) {
      if ((buffer ? `${buffer} ${part}` : part).length <= maxChunkLength) {
        buffer = buffer ? `${buffer} ${part}` : part;
      } else {
        if (buffer) {
          chunks.push(buffer);
          buffer = '';
        }
        if (part.length <= maxChunkLength) {
          buffer = part;
        } else {
          // Hard split on spaces or fixed slices if Thai text has no spaces
          let cursor = 0;
          while (cursor < part.length) {
            let end = Math.min(part.length, cursor + maxChunkLength);
            if (end < part.length) {
              const lastSpace = part.lastIndexOf(' ', end);
              if (lastSpace > cursor + Math.floor(maxChunkLength * 0.5)) {
                end = lastSpace;
              }
            }
            const slice = part.slice(cursor, end).trim();
            if (slice) chunks.push(slice);
            cursor = end;
            while (cursor < part.length && part[cursor] === ' ') {
              cursor += 1;
            }
          }
        }
      }
    }
    if (buffer) {
      chunks.push(buffer);
    }
  }

  return chunks;
}

function getSpeechSynthesisSafe(): SpeechSynthesis | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }
  return window.speechSynthesis;
}

function findThaiVoice(synth: SpeechSynthesis): SpeechSynthesisVoice | null {
  const voices = synth.getVoices();
  if (!voices.length) return null;
  return (
    voices.find((v) => v.lang.toLowerCase() === 'th-th') ??
    voices.find((v) => v.lang.toLowerCase().startsWith('th')) ??
    null
  );
}

export function useThaiTts(): ThaiTtsController {
  const isSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [speed, setSpeedState] = useState<TtsSpeed>(1);
  const [loopPlaylist, setLoopPlaylistState] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [currentLabel, setCurrentLabel] = useState('');

  const playlistRef = useRef<TtsPlaylistItem[]>([]);
  const indexRef = useRef(0);
  const speedRef = useRef<TtsSpeed>(1);
  const loopRef = useRef(false);
  const runTokenRef = useRef(0);

  const stopInternal = useCallback(() => {
    runTokenRef.current += 1;
    const synth = getSpeechSynthesisSafe();
    if (synth) {
      try {
        synth.cancel();
      } catch {
        // Ignore speech cancellation error in restricted browsers
      }
    }
    setIsSpeaking(false);
    setIsPaused(false);
  }, []);

  const speakTrackAt = useCallback(
    (trackIndex: number) => {
      const synth = getSpeechSynthesisSafe();
      const items = playlistRef.current;
      if (!synth || items.length === 0) {
        stopInternal();
        return;
      }

      if (trackIndex < 0 || trackIndex >= items.length) {
        if (loopRef.current && items.length > 0) {
          trackIndex = 0;
        } else {
          stopInternal();
          return;
        }
      }

      const token = ++runTokenRef.current;
      try {
        synth.cancel();
      } catch {
        // Ignore cancel failures
      }

      const item = items[trackIndex];
      indexRef.current = trackIndex;
      setCurrentIndex(trackIndex);
      setTotalItems(items.length);
      setCurrentLabel(item.label);
      setIsSpeaking(true);
      setIsPaused(false);

      const chunks = chunkThaiSpeechText(`${item.label}\n${item.text}`);
      if (chunks.length === 0) {
        speakTrackAt(trackIndex + 1);
        return;
      }

      const thaiVoice = findThaiVoice(synth);

      const speakChunk = (chunkIdx: number) => {
        if (runTokenRef.current !== token) return;
        if (chunkIdx >= chunks.length) {
          speakTrackAt(trackIndex + 1);
          return;
        }

        const utterance = new SpeechSynthesisUtterance(chunks[chunkIdx]);
        utterance.lang = 'th-TH';
        utterance.rate = speedRef.current;
        if (thaiVoice) {
          utterance.voice = thaiVoice;
        }
        utterance.onend = () => {
          if (runTokenRef.current !== token) return;
          speakChunk(chunkIdx + 1);
        };
        utterance.onerror = () => {
          if (runTokenRef.current !== token) return;
          setIsSpeaking(false);
          setIsPaused(false);
        };

        synth.speak(utterance);
      };

      speakChunk(0);
    },
    [stopInternal],
  );

  const speakSingle = useCallback(
    (label: string, text: string) => {
      if (!isSupported) return;
      playlistRef.current = [{ id: 'single', label, text }];
      speakTrackAt(0);
    },
    [isSupported, speakTrackAt],
  );

  const startPlaylist = useCallback(
    (items: TtsPlaylistItem[], startIndex = 0) => {
      if (!isSupported || items.length === 0) return;
      playlistRef.current = items;
      const safeIndex = Math.max(0, Math.min(startIndex, items.length - 1));
      speakTrackAt(safeIndex);
    },
    [isSupported, speakTrackAt],
  );

  const togglePause = useCallback(() => {
    const synth = getSpeechSynthesisSafe();
    if (!synth || !isSpeaking) return;
    if (isPaused) {
      synth.resume();
      setIsPaused(false);
    } else {
      synth.pause();
      setIsPaused(true);
    }
  }, [isPaused, isSpeaking]);

  const setSpeed = useCallback(
    (nextSpeed: TtsSpeed) => {
      speedRef.current = nextSpeed;
      setSpeedState(nextSpeed);
      if (isSpeaking && playlistRef.current.length > 0) {
        speakTrackAt(indexRef.current);
      }
    },
    [isSpeaking, speakTrackAt],
  );

  const setLoopPlaylist = useCallback((loop: boolean) => {
    loopRef.current = loop;
    setLoopPlaylistState(loop);
  }, []);

  const next = useCallback(() => {
    if (!playlistRef.current.length) return;
    const nextIdx =
      indexRef.current + 1 < playlistRef.current.length
        ? indexRef.current + 1
        : 0;
    speakTrackAt(nextIdx);
  }, [speakTrackAt]);

  const prev = useCallback(() => {
    if (!playlistRef.current.length) return;
    const prevIdx =
      indexRef.current - 1 >= 0
        ? indexRef.current - 1
        : playlistRef.current.length - 1;
    speakTrackAt(prevIdx);
  }, [speakTrackAt]);

  // Ensure speech stops cleanly on unmount
  useEffect(() => {
    return () => {
      stopInternal();
    };
  }, [stopInternal]);

  return {
    isSupported,
    isSpeaking,
    isPaused,
    speed,
    loopPlaylist,
    currentIndex,
    totalItems,
    currentLabel,
    setSpeed,
    setLoopPlaylist,
    speakSingle,
    startPlaylist,
    togglePause,
    stop: stopInternal,
    next,
    prev,
  };
}
