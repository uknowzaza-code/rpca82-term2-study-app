import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type {
  CardProgress,
  FlashcardItem,
  ReviewRating,
  UserStudyState,
} from '../types/study';
import { isCardDue, reviewCard } from '../utils/spacedRepetition';

interface FlashcardStudioProps {
  flashcards: FlashcardItem[];
  studyState: UserStudyState;
  isModalOpen: boolean;
  hasStatutes?: boolean;
  hasRealDikas?: boolean;
  onSaveCardProgress: (cardId: string, progress: CardProgress) => void;
}

type CardTypeFilter = 'all' | FlashcardItem['cardType'];

const CARD_TYPE_BADGE: Record<FlashcardItem['cardType'], string> = {
  statute:
    'bg-indigo-500/12 text-indigo-800 dark:text-indigo-300 border-indigo-500/25',
  'short-form':
    'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/25',
  dika: 'bg-rose-500/12 text-rose-800 dark:text-rose-300 border-rose-500/25',
  concept:
    'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-500/25',
};

/** Muted, eye-friendly SM-2 rating controls for Light & Dark mode */
const RATINGS: Array<{
  rating: ReviewRating;
  keyHint: string;
  label: string;
  sublabel: string;
  buttonClass: string;
}> = [
  {
    rating: 'again',
    keyHint: '1',
    label: 'ลืม / ทวนใหม่',
    sublabel: 'ทวนซ้ำทันที',
    buttonClass:
      'bg-rose-500/10 hover:bg-rose-500/18 text-rose-800 dark:text-rose-200 border-rose-500/25',
  },
  {
    rating: 'hard',
    keyHint: '2',
    label: 'ยาก',
    sublabel: '1 วัน',
    buttonClass:
      'bg-amber-500/10 hover:bg-amber-500/18 text-amber-900 dark:text-amber-200 border-amber-500/25',
  },
  {
    rating: 'good',
    keyHint: '3',
    label: 'จำได้',
    sublabel: '1–6+ วัน',
    buttonClass:
      'bg-emerald-500/10 hover:bg-emerald-500/18 text-emerald-800 dark:text-emerald-200 border-emerald-500/25',
  },
  {
    rating: 'easy',
    keyHint: '4',
    label: 'ง่ายมาก',
    sublabel: '4+ วัน',
    buttonClass:
      'bg-blue-500/10 hover:bg-blue-500/18 text-blue-800 dark:text-blue-200 border-blue-500/25',
  },
];

export function FlashcardStudio({
  flashcards,
  studyState,
  isModalOpen,
  hasStatutes = true,
  hasRealDikas = true,
  onSaveCardProgress,
}: FlashcardStudioProps) {
  const cardTypeLabels: Record<FlashcardItem['cardType'], string> = useMemo(
    () => ({
      statute: hasStatutes ? 'ตัวบทเต็ม' : 'หลักสำคัญ',
      'short-form': hasStatutes ? 'ตัวบทย่อ' : 'สรุปย่อ',
      dika: hasRealDikas ? 'ฎีกา/คดี' : 'กรณีศึกษา',
      concept: 'หลัก/ทฤษฎี',
    }),
    [hasStatutes, hasRealDikas],
  );
  const [typeFilter, setTypeFilter] = useState<CardTypeFilter>('all');
  const [dueOnly, setDueOnly] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const now = Date.now();

  const dueCountTotal = useMemo(
    () =>
      flashcards.filter((card) =>
        isCardDue(studyState.cardProgress[card.id], now),
      ).length,
    [flashcards, studyState.cardProgress, now],
  );

  const filteredCards = useMemo(() => {
    return flashcards.filter((card) => {
      if (typeFilter !== 'all' && card.cardType !== typeFilter) {
        return false;
      }
      if (dueOnly && !isCardDue(studyState.cardProgress[card.id], Date.now())) {
        return false;
      }
      return true;
    });
  }, [flashcards, typeFilter, dueOnly, studyState.cardProgress]);

  useEffect(() => {
    setCurrentIndex(0);
    setIsFlipped(false);
  }, [typeFilter, dueOnly, flashcards]);

  const safeIndex =
    filteredCards.length > 0
      ? Math.min(currentIndex, filteredCards.length - 1)
      : 0;
  const activeCard = filteredCards[safeIndex];

  const handleRate = useCallback(
    (rating: ReviewRating) => {
      if (!activeCard) {
        return;
      }
      const nextProgress = reviewCard(
        studyState.cardProgress[activeCard.id],
        activeCard.id,
        rating,
      );
      onSaveCardProgress(activeCard.id, nextProgress);
      setIsFlipped(false);
      if (filteredCards.length > 1) {
        setCurrentIndex((prev) => (prev + 1) % filteredCards.length);
      }
    },
    [activeCard, studyState.cardProgress, onSaveCardProgress, filteredCards.length],
  );

  const handlePrev = useCallback(() => {
    if (filteredCards.length === 0) {
      return;
    }
    setIsFlipped(false);
    setCurrentIndex((prev) =>
      prev === 0 ? filteredCards.length - 1 : prev - 1,
    );
  }, [filteredCards.length]);

  const handleNext = useCallback(() => {
    if (filteredCards.length === 0) {
      return;
    }
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % filteredCards.length);
  }, [filteredCards.length]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isModalOpen || !activeCard) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }

      if (event.code === 'Space') {
        event.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handlePrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        handleNext();
      } else if (isFlipped) {
        if (event.key === '1') {
          event.preventDefault();
          handleRate('again');
        } else if (event.key === '2') {
          event.preventDefault();
          handleRate('hard');
        } else if (event.key === '3') {
          event.preventDefault();
          handleRate('good');
        } else if (event.key === '4') {
          event.preventDefault();
          handleRate('easy');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen, activeCard, isFlipped, handleRate, handlePrev, handleNext]);

  const activeProgress = activeCard
    ? studyState.cardProgress[activeCard.id]
    : undefined;

  return (
    <div className="space-y-5">
      {/* Filter & Stats Header */}
      <div className="surface-panel p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `ทั้งหมด (${flashcards.length})` },
              { id: 'statute', label: cardTypeLabels.statute },
              { id: 'short-form', label: cardTypeLabels['short-form'] },
              { id: 'dika', label: cardTypeLabels.dika },
              { id: 'concept', label: cardTypeLabels.concept },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTypeFilter(item.id)}
              className={`tnum px-3 py-1.5 rounded-[var(--r-tile)] text-xs font-medium border transition-colors cursor-pointer ${
                typeFilter === item.id
                  ? 'bg-[var(--signal-primary)] text-[var(--text-inverse)] border-transparent'
                  : 'bg-[var(--bg-tray)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setDueOnly((prev) => !prev)}
            aria-pressed={dueOnly}
            className={`tnum inline-flex items-center gap-2 px-3.5 py-1.5 rounded-[var(--r-tile)] text-xs font-semibold border transition-colors cursor-pointer ${
              dueOnly
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/25 hover:opacity-90'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>เฉพาะถึงกำหนดทบทวน ({dueCountTotal})</span>
          </button>
        </div>
      </div>

      {/* Card Stage */}
      {!activeCard ? (
        <div className="surface-card p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-[var(--r-panel)] bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-[var(--text-primary)]">
            {dueOnly
              ? 'ยอดเยี่ยม! ทบทวน Flashcard ที่ถึงกำหนดครบหมดแล้ว'
              : 'ไม่พบ Flashcard ในหมวดหมู่ที่เลือก'}
          </h3>
          {dueOnly && (
            <button
              type="button"
              onClick={() => setDueOnly(false)}
              className="px-4 py-2 rounded-[var(--r-tile)] bg-[var(--signal-primary)] text-[var(--text-inverse)] text-xs font-medium hover:bg-[var(--signal-hover)] cursor-pointer"
            >
              ดู Flashcard ทั้งหมดในวิชานี้
            </button>
          )}
        </div>
      ) : (
        <div className="max-w-3xl mx-auto space-y-4">
          {/* Counter & Card Meta */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)] px-1">
            <div className="flex items-center gap-2">
              <span className="tnum inline-flex items-center gap-1 font-semibold text-[var(--text-primary)]">
                <Layers className="w-3.5 h-3.5 text-[var(--signal-primary)]" />
                ใบที่ {safeIndex + 1} / {filteredCards.length}
              </span>
              <span
                className={`px-2 py-0.5 rounded-[var(--r-sm)] text-[11px] font-semibold border ${CARD_TYPE_BADGE[activeCard.cardType]}`}
              >
                {cardTypeLabels[activeCard.cardType]}
              </span>
            </div>
            <div className="tnum text-[11px] text-[var(--text-muted)]">
              {activeProgress && activeProgress.lastReviewedAt > 0
                ? `ทบทวนแล้ว ${activeProgress.repetitions} ครั้ง • ช่วงห่าง ${activeProgress.intervalDays} วัน • EF ${activeProgress.easeFactor.toFixed(2)}`
                : 'การ์ดใหม่ (ยังไม่เคยทบทวน)'}
            </div>
          </div>

          {/* 3D Flip Card */}
          <div className="perspective-1000">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setIsFlipped((prev) => !prev)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  setIsFlipped((prev) => !prev);
                }
              }}
              aria-label={
                isFlipped ? 'พลิกกลับด้านหน้า Flashcard' : 'พลิกดูคำตอบ Flashcard'
              }
              className={`relative w-full min-h-[300px] sm:min-h-[340px] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] transform-style-3d cursor-pointer ${
                isFlipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front Side */}
              <div className="absolute inset-0 backface-hidden surface-card p-6 sm:p-10 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    ด้านหน้า : คำถาม / หัวข้อ
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    คลิกหรือกด Space เพื่อเฉลย
                  </span>
                </div>

                <div className="my-auto py-4 text-center space-y-3">
                  <p className="text-lg sm:text-2xl font-bold text-[var(--text-primary)] leading-relaxed whitespace-pre-line">
                    {activeCard.front}
                  </p>
                  {activeCard.frontHint && (
                    <p className="text-xs sm:text-sm text-[var(--signal-text)] bg-[var(--signal-subtle)] inline-block px-3 py-1 rounded-full">
                      คำใบ้: {activeCard.frontHint}
                    </p>
                  )}
                </div>

                <div className="text-center text-xs text-[var(--text-muted)]">
                  แตะที่การ์ดเพื่อพลิกดูคำตอบ
                </div>
              </div>

              {/* Back Side (Calm Charcoal / Elevated Paper contrast) */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-[var(--r-card)] bg-[var(--bg-tray)] dark:bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-medium)] shadow-[var(--shadow-card)] p-6 sm:p-10 flex flex-col justify-between overflow-y-auto">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--signal-text)]">
                    {hasStatutes ? 'ด้านหลัง : เฉลย / หลักกฎหมาย' : 'ด้านหลัง : เฉลย / หลักสำคัญ'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                    <RotateCcw className="w-3 h-3" />
                    คลิกเพื่อพลิกกลับ
                  </span>
                </div>

                <div className="my-auto py-4 space-y-4">
                  <p className="font-legal text-base sm:text-lg leading-[1.85] text-[var(--text-primary)] whitespace-pre-line">
                    {activeCard.back}
                  </p>
                  {activeCard.backHighlights &&
                    activeCard.backHighlights.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-2">
                        {activeCard.backHighlights.map((kw, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--signal-subtle)] text-[var(--signal-text)] border border-[var(--border-subtle)]"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}
                </div>

                <div className="text-center text-[11px] text-[var(--text-muted)]">
                  ประเมินความจำด้านล่าง (หรือกดปุ่ม 1–4)
                </div>
              </div>
            </div>
          </div>

          {/* Controls & SM-2 Rating */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handlePrev}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-[var(--r-tile)] bg-[var(--bg-card)] border border-[var(--border-medium)] hover:bg-[var(--bg-hover)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>ก่อนหน้า</span>
            </button>

            <button
              type="button"
              onClick={() => setIsFlipped((prev) => !prev)}
              className="px-4 py-2 rounded-[var(--r-tile)] bg-[var(--signal-primary)] hover:bg-[var(--signal-hover)] text-[var(--text-inverse)] text-xs font-semibold cursor-pointer"
            >
              {isFlipped ? 'ซ่อนคำตอบ (Space)' : 'พลิกดูคำตอบ (Space)'}
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-[var(--r-tile)] bg-[var(--bg-card)] border border-[var(--border-medium)] hover:bg-[var(--bg-hover)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
            >
              <span>ถัดไป</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {isFlipped && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              {RATINGS.map((item) => (
                <button
                  key={item.rating}
                  type="button"
                  onClick={() => handleRate(item.rating)}
                  className={`p-3 rounded-[var(--r-panel)] border text-center transition-colors cursor-pointer ${item.buttonClass}`}
                >
                  <div className="flex items-center justify-center gap-1.5 text-xs font-bold">
                    <kbd className="tnum px-1.5 py-0.5 rounded-[var(--r-sm)] bg-[var(--bg-card)] text-[10px] border border-[var(--border-subtle)]">
                      {item.keyHint}
                    </kbd>
                    <span>{item.label}</span>
                  </div>
                  <div className="tnum mt-0.5 text-[11px] opacity-80">
                    {item.sublabel}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
