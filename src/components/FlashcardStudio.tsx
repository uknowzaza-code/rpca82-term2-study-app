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
  onSaveCardProgress: (cardId: string, progress: CardProgress) => void;
}

type CardTypeFilter = 'all' | FlashcardItem['cardType'];

const CARD_TYPE_LABELS: Record<FlashcardItem['cardType'], string> = {
  statute: 'ตัวบทเต็ม',
  'short-form': 'ตัวบทย่อ',
  dika: 'ฎีกา/คดี',
  concept: 'หลัก/ทฤษฎี',
};

const CARD_TYPE_BADGE: Record<FlashcardItem['cardType'], string> = {
  statute: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'short-form': 'bg-amber-50 text-amber-800 border-amber-200',
  dika: 'bg-rose-50 text-rose-700 border-rose-200',
  concept: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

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
      'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-200',
  },
  {
    rating: 'hard',
    keyHint: '2',
    label: 'ยาก',
    sublabel: '1 วัน',
    buttonClass:
      'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-200',
  },
  {
    rating: 'good',
    keyHint: '3',
    label: 'จำได้',
    sublabel: '1–6+ วัน',
    buttonClass:
      'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  {
    rating: 'easy',
    keyHint: '4',
    label: 'ง่ายมาก',
    sublabel: '4+ วัน',
    buttonClass:
      'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-200',
  },
];

export function FlashcardStudio({
  flashcards,
  studyState,
  isModalOpen,
  onSaveCardProgress,
}: FlashcardStudioProps) {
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
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `ทั้งหมด (${flashcards.length})` },
              { id: 'statute', label: 'ตัวบทเต็ม' },
              { id: 'short-form', label: 'ตัวบทย่อ' },
              { id: 'dika', label: 'ฎีกา/คดี' },
              { id: 'concept', label: 'หลัก/ทฤษฎี' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTypeFilter(item.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                typeFilter === item.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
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
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              dueOnly
                ? 'bg-amber-500 text-white border-amber-500'
                : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>เฉพาะถึงกำหนดทบทวน ({dueCountTotal})</span>
          </button>
        </div>
      </div>

      {/* Card Stage */}
      {!activeCard ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            {dueOnly
              ? 'ยอดเยี่ยม! ทบทวน Flashcard ที่ถึงกำหนดครบหมดแล้ว'
              : 'ไม่พบ Flashcard ในหมวดหมู่ที่เลือก'}
          </h3>
          {dueOnly && (
            <button
              type="button"
              onClick={() => setDueOnly(false)}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 cursor-pointer"
            >
              ดู Flashcard ทั้งหมดในวิชานี้
            </button>
          )}
        </div>
      ) : (
        <div className="max-w-3xl mx-auto space-y-4">
          {/* Counter & Card Meta */}
          <div className="flex items-center justify-between text-xs text-slate-500 px-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                <Layers className="w-3.5 h-3.5" />
                ใบที่ {safeIndex + 1} / {filteredCards.length}
              </span>
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${CARD_TYPE_BADGE[activeCard.cardType]}`}
              >
                {CARD_TYPE_LABELS[activeCard.cardType]}
              </span>
            </div>
            <div className="text-[11px] text-slate-500">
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
              className={`relative w-full min-h-[300px] sm:min-h-[340px] transition-transform duration-500 transform-style-3d cursor-pointer ${
                isFlipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front Side */}
              <div className="absolute inset-0 backface-hidden bg-white rounded-3xl border border-slate-200 shadow-md p-6 sm:p-10 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    ด้านหน้า — คำถาม / หัวข้อ
                  </span>
                  <span className="text-[11px] text-slate-400">
                    คลิกหรือกด Space เพื่อเฉลย
                  </span>
                </div>

                <div className="my-auto py-4 text-center space-y-3">
                  <p className="text-lg sm:text-2xl font-bold text-slate-900 leading-relaxed whitespace-pre-line">
                    {activeCard.front}
                  </p>
                  {activeCard.frontHint && (
                    <p className="text-xs sm:text-sm text-indigo-700 bg-indigo-50 inline-block px-3 py-1 rounded-full border border-indigo-100">
                      คำใบ้: {activeCard.frontHint}
                    </p>
                  )}
                </div>

                <div className="text-center text-xs text-slate-400">
                  แตะที่การ์ดเพื่อพลิกดูคำตอบ
                </div>
              </div>

              {/* Back Side */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-3xl border border-slate-800 shadow-lg p-6 sm:p-10 flex flex-col justify-between overflow-y-auto">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                    ด้านหลัง — เฉลย / หลักกฎหมาย
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-300">
                    <RotateCcw className="w-3 h-3" />
                    คลิกเพื่อพลิกกลับ
                  </span>
                </div>

                <div className="my-auto py-4 space-y-4">
                  <p className="font-legal text-base sm:text-lg leading-relaxed text-slate-100 whitespace-pre-line">
                    {activeCard.back}
                  </p>
                  {activeCard.backHighlights &&
                    activeCard.backHighlights.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-2">
                        {activeCard.backHighlights.map((kw, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1 rounded-full text-xs font-medium bg-amber-400/15 text-amber-200 border border-amber-400/30"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}
                </div>

                <div className="text-center text-[11px] text-slate-400">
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
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>ก่อนหน้า</span>
            </button>

            <button
              type="button"
              onClick={() => setIsFlipped((prev) => !prev)}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              {isFlipped ? 'ซ่อนคำตอบ (Space)' : 'พลิกดูคำตอบ (Space)'}
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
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
                  className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${item.buttonClass}`}
                >
                  <div className="flex items-center justify-center gap-1.5 text-xs font-bold">
                    <kbd className="px-1.5 py-0.5 rounded bg-white/80 text-[10px] border border-current/20">
                      {item.keyHint}
                    </kbd>
                    <span>{item.label}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] opacity-80">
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
