import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  History,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Timer,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import type {
  CardProgress,
  GradeResult,
  MockExamMode,
  MockExamRecord,
  ReviewRating,
  SubjectData,
  SubjectId,
  UserStudyState,
} from '../types/study';
import { gradeEssayOffline, gradeMcq } from '../utils/answerGrader';
import {
  buildDailyReviewQueue,
  buildMockExamQuestions,
  buildWeakTopicsList,
  computeExamCountdownList,
  type MockQuestionEntry,
  type MockQuestionFilter,
} from '../utils/examHub';
import { reviewCard } from '../utils/spacedRepetition';
import { RubberTabs, SpringCounter } from './MotionPrimitives';
import { getSubjectCatalogCode, type SubjectTabId } from './subjectTheme';

type ExamHubTab = 'daily-review' | 'mock-exam' | 'countdown';

interface ExamHubViewProps {
  allSubjects: SubjectData[];
  studyState: UserStudyState;
  isModalOpen: boolean;
  onSaveCardProgress: (cardId: string, progress: CardProgress) => void;
  onSaveQuizScore: (questionId: string, scorePercent: number) => void;
  onSetExamDate: (subjectId: SubjectId, isoDate: string | null) => void;
  onSaveMockExam: (record: MockExamRecord) => void;
  onSelectSubject: (
    subjectId: SubjectId,
    initialTab?: SubjectTabId,
    itemId?: string,
  ) => void;
}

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
    sublabel: '1-6+ วัน',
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

const CHOICE_PREFIXES = ['ก', 'ข', 'ค', 'ง', 'จ'];

function formatSecondsMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatThaiDate(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleDateString('th-TH', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

interface GradedMockQuestion {
  entry: MockQuestionEntry;
  selectedMcq: number | null;
  essayText: string;
  mcqResult: { isCorrect: boolean; correctIndex: number; explanation: string } | null;
  essayResult: GradeResult | null;
  scorePercent: number;
}

export function ExamHubView({
  allSubjects,
  studyState,
  isModalOpen,
  onSaveCardProgress,
  onSaveQuizScore,
  onSetExamDate,
  onSaveMockExam,
  onSelectSubject,
}: ExamHubViewProps) {
  const [hubTab, setHubTab] = useState<ExamHubTab>('daily-review');

  // --- Daily Review state ---
  const [reviewScope, setReviewScope] = useState<'all' | 'law' | 'theory' | SubjectId>('all');
  const [isFlipped, setIsFlipped] = useState(false);
  const [sessionReviewed, setSessionReviewed] = useState(0);

  const now = Date.now();
  const fullReviewQueue = useMemo(
    () => buildDailyReviewQueue(allSubjects, studyState, now),
    [allSubjects, studyState, now],
  );
  const filteredReviewQueue = useMemo(() => {
    if (reviewScope === 'all') return fullReviewQueue;
    if (reviewScope === 'law' || reviewScope === 'theory') {
      return fullReviewQueue.filter((item) => item.subjectGroup === reviewScope);
    }
    return fullReviewQueue.filter((item) => item.subjectId === reviewScope);
  }, [fullReviewQueue, reviewScope]);

  const weakTopics = useMemo(
    () => buildWeakTopicsList(allSubjects, studyState),
    [allSubjects, studyState],
  );

  const countdownList = useMemo(
    () => computeExamCountdownList(allSubjects, studyState, now),
    [allSubjects, studyState, now],
  );

  const activeReviewItem = filteredReviewQueue[0];

  const handleRateReviewCard = useCallback(
    (rating: ReviewRating) => {
      if (!activeReviewItem) return;
      const nextProgress = reviewCard(
        studyState.cardProgress[activeReviewItem.card.id],
        activeReviewItem.card.id,
        rating,
        Date.now(),
      );
      onSaveCardProgress(activeReviewItem.card.id, nextProgress);
      setIsFlipped(false);
      setSessionReviewed((count) => count + 1);
    },
    [activeReviewItem, onSaveCardProgress, studyState.cardProgress],
  );

  // Keyboard shortcuts for Daily Review Flashcards
  useEffect(() => {
    if (hubTab !== 'daily-review' || isModalOpen || !activeReviewItem) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.code === 'Space') {
        event.preventDefault();
        setIsFlipped((prev) => !prev);
        return;
      }
      if (!isFlipped) return;
      if (event.key === '1') handleRateReviewCard('again');
      if (event.key === '2') handleRateReviewCard('hard');
      if (event.key === '3') handleRateReviewCard('good');
      if (event.key === '4') handleRateReviewCard('easy');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hubTab, isModalOpen, activeReviewItem, isFlipped, handleRateReviewCard]);

  // --- Timed Mock Exam state ---
  const [mockPhase, setMockPhase] = useState<'setup' | 'running' | 'report'>('setup');
  const [mockMode, setMockMode] = useState<MockExamMode>('full-paper');
  const [mockSubjectId, setMockSubjectId] = useState<SubjectId>(
    allSubjects[0]?.id ?? 'crim-proc-2',
  );
  const [mockFilter, setMockFilter] = useState<MockQuestionFilter>('all');
  const [mockQuestionCount, setMockQuestionCount] = useState<number>(10);
  const [mockMinutes, setMockMinutes] = useState<number>(30);

  const [mockEntries, setMockEntries] = useState<MockQuestionEntry[]>([]);
  const [mockCurrentIdx, setMockCurrentIdx] = useState(0);
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [essayAnswers, setEssayAnswers] = useState<Record<string, string>>({});
  const [drillCheckedIds, setDrillCheckedIds] = useState<Record<string, boolean>>({});
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [totalDurationSeconds, setTotalDurationSeconds] = useState(0);
  const [timerPaused, setTimerPaused] = useState(false);
  const [gradedResults, setGradedResults] = useState<GradedMockQuestion[]>([]);
  const [latestSummaryRecord, setLatestSummaryRecord] =
    useState<MockExamRecord | null>(null);
  const [expandedReportIds, setExpandedReportIds] = useState<Record<string, boolean>>({});

  const availablePoolCount = useMemo(() => {
    const entries = buildMockExamQuestions(allSubjects, {
      mode: mockMode,
      subjectId: mockMode === 'quick-drill' ? 'mixed' : mockSubjectId,
      filter: mockFilter,
      questionCount: 0,
    });
    return entries.length;
  }, [allSubjects, mockMode, mockSubjectId, mockFilter]);

  const finishMockExam = useCallback(() => {
    if (mockEntries.length === 0) {
      setMockPhase('setup');
      return;
    }

    const graded: GradedMockQuestion[] = mockEntries.map((entry) => {
      const q = entry.question;
      if (q.type === 'mcq') {
        const selected =
          typeof mcqAnswers[q.id] === 'number' ? mcqAnswers[q.id] : null;
        const mcqResult =
          selected !== null
            ? gradeMcq(selected, q)
            : {
                isCorrect: false,
                correctIndex: q.correctChoiceIndex ?? -1,
                explanation: q.modelAnswer,
              };
        const scorePercent = mcqResult.isCorrect ? 100 : 0;
        if (selected !== null) {
          onSaveQuizScore(q.id, scorePercent);
        }
        return {
          entry,
          selectedMcq: selected,
          essayText: '',
          mcqResult,
          essayResult: null,
          scorePercent,
        };
      }

      const text = essayAnswers[q.id] ?? '';
      const essayResult = gradeEssayOffline(text, q);
      if (text.trim().length > 0) {
        onSaveQuizScore(q.id, essayResult.scorePercent);
      }
      return {
        entry,
        selectedMcq: null,
        essayText: text,
        mcqResult: null,
        essayResult,
        scorePercent: essayResult.scorePercent,
      };
    });

    const mcqItems = graded.filter((g) => g.entry.question.type === 'mcq');
    const essayItems = graded.filter((g) => g.entry.question.type === 'essay');
    const correctMcqCount = mcqItems.filter((g) => g.mcqResult?.isCorrect).length;
    const essayAvgPercent =
      essayItems.length > 0
        ? Math.round(
            essayItems.reduce((sum, g) => sum + g.scorePercent, 0) /
              essayItems.length,
          )
        : null;
    const overallScore =
      graded.length > 0
        ? Math.round(
            graded.reduce((sum, g) => sum + g.scorePercent, 0) / graded.length,
          )
        : 0;

    const subjectObj = allSubjects.find((s) => s.id === mockSubjectId);
    const subjectLabel =
      mockMode === 'quick-drill'
        ? 'คละทุกวิชา (11 วิชา)'
        : (subjectObj?.shortName ?? mockSubjectId);

    const spentSeconds = Math.max(1, totalDurationSeconds - secondsRemaining);
    const record: MockExamRecord = {
      id: `mock-${Date.now()}`,
      mode: mockMode,
      subjectId: mockMode === 'quick-drill' ? 'mixed' : mockSubjectId,
      subjectLabel,
      completedAt: Date.now(),
      durationSeconds: spentSeconds,
      totalQuestions: graded.length,
      scorePercent: overallScore,
      correctMcqCount,
      totalMcqCount: mcqItems.length,
      essayAvgPercent,
    };

    onSaveMockExam(record);
    setGradedResults(graded);
    setLatestSummaryRecord(record);
    setExpandedReportIds({});
    setMockPhase('report');
  }, [
    allSubjects,
    essayAnswers,
    mcqAnswers,
    mockEntries,
    mockMode,
    mockSubjectId,
    onSaveMockExam,
    onSaveQuizScore,
    secondsRemaining,
    totalDurationSeconds,
  ]);

  // Countdown tick while mock exam is running
  useEffect(() => {
    if (mockPhase !== 'running' || timerPaused) return;
    if (secondsRemaining <= 0) {
      finishMockExam();
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [mockPhase, timerPaused, secondsRemaining, finishMockExam]);

  const startMockExam = (overrideSubjectId?: SubjectId) => {
    const chosenMode = overrideSubjectId ? 'full-paper' : mockMode;
    const chosenSubject = overrideSubjectId ?? mockSubjectId;
    const count = chosenMode === 'full-paper' ? 0 : mockQuestionCount;

    const entries = buildMockExamQuestions(allSubjects, {
      mode: chosenMode,
      subjectId: chosenMode === 'quick-drill' ? 'mixed' : chosenSubject,
      filter: overrideSubjectId ? 'all' : mockFilter,
      questionCount: count,
    });
    if (entries.length === 0) return;

    if (overrideSubjectId) {
      setMockMode('full-paper');
      setMockSubjectId(overrideSubjectId);
      setMockFilter('all');
    }

    const durSec = mockMinutes * 60;
    setMockEntries(entries);
    setMockCurrentIdx(0);
    setMcqAnswers({});
    setEssayAnswers({});
    setDrillCheckedIds({});
    setSecondsRemaining(durSec);
    setTotalDurationSeconds(durSec);
    setTimerPaused(false);
    setGradedResults([]);
    setLatestSummaryRecord(null);
    setMockPhase('running');
    setHubTab('mock-exam');
  };

  const hubTabs = useMemo(
    () => [
      {
        id: 'daily-review' as const,
        label: 'ทบทวนวันนี้',
        icon: Layers,
        count: fullReviewQueue.length,
      },
      {
        id: 'mock-exam' as const,
        label: 'จำลองสอบจับเวลา',
        icon: Timer,
        count: studyState.mockExamHistory?.length,
      },
      {
        id: 'countdown' as const,
        label: 'ตารางนับถอยหลังสอบ',
        icon: CalendarClock,
        count: Object.keys(studyState.examDates ?? {}).length || undefined,
      },
    ],
    [
      fullReviewQueue.length,
      studyState.mockExamHistory?.length,
      studyState.examDates,
    ],
  );

  const upcomingCount = countdownList.filter(
    (item) => item.daysLeft !== null && item.daysLeft >= 0,
  ).length;
  const activeMockEntry = mockEntries[mockCurrentIdx];
  const answeredMockCount = mockEntries.filter((entry) => {
    const q = entry.question;
    return q.type === 'mcq'
      ? typeof mcqAnswers[q.id] === 'number'
      : Boolean((essayAnswers[q.id] ?? '').trim());
  }).length;

  return (
    <div className="space-y-6">
      {/* Editorial Masthead Banner for Exam Hub */}
      <section className="surface-dossier p-6 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[var(--signal-subtle)] text-[var(--signal-text)] border border-[var(--border-medium)] font-mono text-[11px] font-bold uppercase tracking-wider">
              <Target className="w-3.5 h-3.5" />
              <span>RPCA 82 EXAM CENTER · ศูนย์ฝึกสอบรวม 11 วิชา</span>
            </div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight">
              ศูนย์ฝึกสอบ ทบทวน และนับถอยหลัง
            </h1>
            <p className="font-legal text-sm text-[var(--text-secondary)]">
              รวมการ์ดค้างทวนจากทั้ง 11 วิชาเรียงตามวันสอบ ห้องจำลองสอบจับเวลา (ทั้งรายวิชาและคละทุกวิชา) พร้อมตารางจัดลำดับความเร่งด่วนก่อนเข้าห้องสอบ
            </p>
          </div>

          <dl className="grid grid-cols-3 gap-2.5 shrink-0">
            <div className="px-3.5 py-2.5 bg-[var(--bg-tray)] border border-[var(--border-medium)] text-center">
              <dt className="text-[11px] text-[var(--text-muted)]">การ์ดค้างทวน</dt>
              <dd className="tnum font-mono text-xl font-bold text-[var(--accent-crimson-text)] mt-0.5">
                <SpringCounter value={fullReviewQueue.length} />
              </dd>
            </div>
            <div className="px-3.5 py-2.5 bg-[var(--bg-tray)] border border-[var(--border-medium)] text-center">
              <dt className="text-[11px] text-[var(--text-muted)]">จุดอ่อน</dt>
              <dd className="tnum font-mono text-xl font-bold text-[var(--text-primary)] mt-0.5">
                <SpringCounter value={weakTopics.length} />
              </dd>
            </div>
            <div className="px-3.5 py-2.5 bg-[var(--bg-tray)] border border-[var(--border-medium)] text-center">
              <dt className="text-[11px] text-[var(--text-muted)]">ตั้งวันสอบแล้ว</dt>
              <dd className="tnum font-mono text-xl font-bold text-[var(--signal-text)] mt-0.5">
                <SpringCounter value={upcomingCount} />
              </dd>
            </div>
          </dl>
        </div>

        <RubberTabs
          tabs={hubTabs}
          activeTab={hubTab}
          onChange={(nextTab) => {
            if (mockPhase === 'running' && nextTab !== 'mock-exam') {
              setTimerPaused(true);
            }
            setHubTab(nextTab);
          }}
          ariaLabel="สลับหมวดในศูนย์ฝึกสอบ"
          size="md"
        />
      </section>

      {/* ==================== TAB 1: DAILY REVIEW QUEUE ==================== */}
      {hubTab === 'daily-review' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 8 Cols: Cross-Subject SM-2 Deck */}
          <div className="lg:col-span-8 space-y-4">
            <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'ทั้งหมด 11 วิชา' },
                    { id: 'law', label: '7 วิชากฎหมาย' },
                    { id: 'theory', label: '4 วิชาทฤษฎี' },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => {
                      setReviewScope(pill.id);
                      setIsFlipped(false);
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                      reviewScope === pill.id
                        ? 'bg-[var(--signal-primary)] text-[var(--text-inverse)] border-[var(--border-strong)]'
                        : 'bg-[var(--bg-tray)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
                <select
                  value={
                    reviewScope === 'all' ||
                    reviewScope === 'law' ||
                    reviewScope === 'theory'
                      ? ''
                      : reviewScope
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    setReviewScope(val ? (val as SubjectId) : 'all');
                    setIsFlipped(false);
                  }}
                  aria-label="เลือกกรองเฉพาะรายวิชา"
                  className="px-2.5 py-1.5 text-xs font-medium bg-[var(--bg-input)] border border-[var(--border-medium)] text-[var(--text-primary)]"
                >
                  <option value="">เจาะจงรายวิชา...</option>
                  {allSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {getSubjectCatalogCode(s.id)} · {s.shortName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="tnum font-mono text-xs text-[var(--text-secondary)]">
                ทวนรอบนี้แล้ว <strong className="text-[var(--text-primary)]">{sessionReviewed}</strong> ใบ · คงเหลือ{' '}
                <strong className="text-[var(--accent-crimson-text)]">{filteredReviewQueue.length}</strong> ใบ
              </div>
            </div>

            {!activeReviewItem ? (
              <div className="surface-card p-10 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
                <h2 className="font-editorial text-xl font-bold text-[var(--text-primary)]">
                  ทบทวนการ์ดค้างครบหมดแล้ว!
                </h2>
                <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                  ไม่มี Flashcard ที่ถึงรอบทวนในขอบเขตนี้ ลองสลับไปจำลองสอบจับเวลาหรือทบทวนจุดอ่อนด้านขวาได้เลย
                </p>
                <div className="pt-2 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setHubTab('mock-exam')}
                    className="px-4 py-2 bg-[var(--signal-primary)] text-[var(--text-inverse)] text-xs font-bold border border-[var(--border-strong)] cursor-pointer"
                  >
                    เริ่มจำลองสอบจับเวลา
                  </button>
                </div>
              </div>
            ) : (
              <div className="surface-card p-6 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 bg-[#0D1620] text-[#DFBA64]">
                      {getSubjectCatalogCode(activeReviewItem.subjectId)}
                    </span>
                    <span className="text-sm font-bold text-[var(--text-primary)]">
                      {activeReviewItem.subjectShortName}
                    </span>
                    {activeReviewItem.daysUntilExam !== null && (
                      <span className="tnum font-mono text-[11px] font-bold px-2 py-0.5 bg-[var(--accent-crimson-subtle)] text-[var(--accent-crimson-text)] border border-[var(--accent-crimson)]/40">
                        {activeReviewItem.daysUntilExam === 0
                          ? 'สอบวันนี้'
                          : `สอบในอีก ${activeReviewItem.daysUntilExam} วัน`}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {activeReviewItem.isNew ? 'การ์ดใหม่' : 'ถึงรอบทวน SM-2'}
                  </span>
                </div>

                {/* Front / Back Card Surface */}
                <button
                  type="button"
                  onClick={() => setIsFlipped((prev) => !prev)}
                  className="w-full text-left p-6 bg-[var(--bg-tray)] hover:bg-[var(--bg-hover)]/60 border border-[var(--border-medium)] transition-colors cursor-pointer space-y-4 min-h-[210px] flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--accent-brass-text)]">
                      {isFlipped ? 'คำตอบ / หลักสำคัญ' : 'คำถาม (กด Space หรือคลิกเพื่อพลิกดูเฉลย)'}
                    </div>
                    <p className="font-editorial text-lg sm:text-xl font-bold text-[var(--text-primary)] leading-relaxed whitespace-pre-line">
                      {activeReviewItem.card.front}
                    </p>
                    {!isFlipped && activeReviewItem.card.frontHint && (
                      <p className="text-xs text-[var(--text-muted)]">
                        คำใบ้: {activeReviewItem.card.frontHint}
                      </p>
                    )}
                  </div>

                  {isFlipped && (
                    <div className="pt-4 border-t border-[var(--border-medium)] space-y-2">
                      <p className="font-legal text-sm sm:text-[15px] text-[var(--text-primary)] leading-[1.85] whitespace-pre-line">
                        {activeReviewItem.card.back}
                      </p>
                      {activeReviewItem.card.backHighlights &&
                        activeReviewItem.card.backHighlights.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {activeReviewItem.card.backHighlights.map((kw) => (
                              <span
                                key={kw}
                                className="px-2 py-0.5 text-[11px] font-semibold bg-[var(--signal-subtle)] text-[var(--signal-text)] border border-[var(--border-subtle)]"
                              >
                                {kw}
                              </span>
                            ))}
                          </div>
                        )}
                    </div>
                  )}
                </button>

                {!isFlipped ? (
                  <button
                    type="button"
                    onClick={() => setIsFlipped(true)}
                    className="w-full py-2.5 bg-[var(--signal-primary)] hover:bg-[var(--signal-hover)] text-[var(--text-inverse)] text-sm font-bold border border-[var(--border-strong)] cursor-pointer"
                  >
                    แสดงคำตอบ (Space)
                  </button>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {RATINGS.map((r) => (
                      <button
                        key={r.rating}
                        type="button"
                        onClick={() => handleRateReviewCard(r.rating)}
                        className={`p-2.5 border text-left transition-colors cursor-pointer ${r.buttonClass}`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold">{r.label}</span>
                          <kbd className="font-mono text-[10px] opacity-75">
                            {r.keyHint}
                          </kbd>
                        </div>
                        <div className="text-[11px] opacity-80 mt-0.5">
                          {r.sublabel}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right 4 Cols: Weak Topics Priority Radar */}
          <aside className="lg:col-span-4 surface-card overflow-hidden">
            <div className="px-4 py-3 bg-[var(--bg-tray)] border-b border-[var(--border-medium)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[var(--accent-crimson)]" />
                <h2 className="font-editorial text-base font-bold text-[var(--text-primary)]">
                  จุดอ่อนที่ควรเก็บเพิ่ม
                </h2>
              </div>
              <span className="tnum font-mono text-xs font-bold text-[var(--text-muted)]">
                {weakTopics.length}
              </span>
            </div>

            {weakTopics.length === 0 ? (
              <div className="p-5 text-xs text-[var(--text-secondary)] leading-relaxed">
                ยังไม่มีหัวข้อที่ประเมินว่า "ยังไม่เข้าใจ" หรือโจทย์ที่ได้คะแนนต่ำกว่า 70% เมื่อทำโจทย์หรือประเมินความมั่นใจในแต่ละวิชา ระบบจะรวมจุดอ่อนมาไว้ที่นี่ให้อัตโนมัติ
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)] max-h-[520px] overflow-y-auto">
                {weakTopics.slice(0, 15).map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() =>
                        onSelectSubject(item.subjectId, item.targetTab, item.itemId)
                      }
                      className="w-full text-left px-4 py-3 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold text-[var(--signal-text)]">
                          {getSubjectCatalogCode(item.subjectId)} · {item.subjectShortName}
                        </span>
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 bg-[var(--accent-crimson-subtle)] text-[var(--accent-crimson-text)]">
                          {item.detail}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[var(--text-primary)] line-clamp-2">
                        {item.title}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      )}

      {/* ==================== TAB 2: TIMED MOCK EXAM SIMULATOR ==================== */}
      {hubTab === 'mock-exam' && (
        <div className="space-y-5">
          {mockPhase === 'setup' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Setup Panel */}
              <section className="lg:col-span-8 surface-card p-6 space-y-5">
                <div className="space-y-1 border-b border-[var(--border-subtle)] pb-3">
                  <h2 className="font-editorial text-xl font-bold text-[var(--text-primary)]">
                    ตั้งค่าห้องจำลองสอบจับเวลา
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    เลือกสอบแบบกระดาษข้อสอบรายวิชา (ซ่อนเฉลยจนกว่าจะส่งกระดาษคำตอบ) หรือฝึกเร็วคละทั้ง 11 วิชา (เฉลยทันทีทีละข้อ)
                  </p>
                </div>

                {/* Mode Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setMockMode('full-paper');
                      setMockMinutes(45);
                    }}
                    className={`p-4 text-left border-2 transition-colors cursor-pointer space-y-1.5 ${
                      mockMode === 'full-paper'
                        ? 'border-[var(--signal-primary)] bg-[var(--signal-subtle)]/45'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-tray)] hover:border-[var(--border-medium)]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-editorial text-base font-bold text-[var(--text-primary)]">
                        กระดาษข้อสอบรายวิชา
                      </span>
                      <ClipboardCheck className="w-4 h-4 text-[var(--signal-primary)]" />
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      จำลองห้องสอบจริง เลือก 1 วิชา จับเวลานับถอยหลัง ซ่อนธงคำตอบจนกว่าจะส่ง แล้วสรุปคะแนนแยกปรนัย/อัตนัย
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMockMode('quick-drill');
                      setMockMinutes(15);
                    }}
                    className={`p-4 text-left border-2 transition-colors cursor-pointer space-y-1.5 ${
                      mockMode === 'quick-drill'
                        ? 'border-[var(--accent-crimson)] bg-[var(--accent-crimson-subtle)]/60'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-tray)] hover:border-[var(--border-medium)]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-editorial text-base font-bold text-[var(--text-primary)]">
                        ฝึกเร็วคละ 11 วิชา
                      </span>
                      <Sparkles className="w-4 h-4 text-[var(--accent-crimson)]" />
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      สุ่มโจทย์คละทุกวิชา 10-20 ข้อพร้อมจับเวลา กดตรวจคำตอบและดูเหตุผลได้ทันทีหลังทำแต่ละข้อ
                    </p>
                  </button>
                </div>

                {/* Config Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {mockMode === 'full-paper' ? (
                    <label className="space-y-1.5 block">
                      <span className="text-xs font-bold text-[var(--text-primary)]">
                        เลือกรายวิชาที่จะสอบ
                      </span>
                      <select
                        value={mockSubjectId}
                        onChange={(e) => setMockSubjectId(e.target.value as SubjectId)}
                        className="w-full px-3 py-2 text-sm bg-[var(--bg-input)] border border-[var(--border-medium)] text-[var(--text-primary)]"
                      >
                        {allSubjects.map((s) => (
                          <option key={s.id} value={s.id}>
                            {getSubjectCatalogCode(s.id)} · {s.shortName} ({s.questions.length} ข้อ)
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <label className="space-y-1.5 block">
                      <span className="text-xs font-bold text-[var(--text-primary)]">
                        จำนวนข้อสอบสุ่มคละวิชา
                      </span>
                      <select
                        value={mockQuestionCount}
                        onChange={(e) => setMockQuestionCount(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm bg-[var(--bg-input)] border border-[var(--border-medium)] text-[var(--text-primary)]"
                      >
                        {[5, 10, 15, 20].map((n) => (
                          <option key={n} value={n}>
                            {n} ข้อ
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  <label className="space-y-1.5 block">
                    <span className="text-xs font-bold text-[var(--text-primary)]">
                      เวลาสอบ (นาที)
                    </span>
                    <select
                      value={mockMinutes}
                      onChange={(e) => setMockMinutes(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm bg-[var(--bg-input)] border border-[var(--border-medium)] text-[var(--text-primary)]"
                    >
                      {[10, 15, 20, 30, 45, 60, 90].map((m) => (
                        <option key={m} value={m}>
                          {m} นาที
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Filter pills */}
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    ประเภทข้อสอบ
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'all', label: 'ทั้งหมด (ปรนัย + อัตนัย)' },
                        { id: 'mcq', label: 'เฉพาะปรนัย (MCQ)' },
                        { id: 'essay', label: 'เฉพาะอัตนัย (ข้อเขียน)' },
                        { id: 'po82', label: 'เฉพาะแนวโผ 82' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setMockFilter(opt.id)}
                        className={`px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                          mockFilter === opt.id
                            ? 'bg-[var(--signal-primary)] text-[var(--text-inverse)] border-[var(--border-strong)]'
                            : 'bg-[var(--bg-tray)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
                  <div className="tnum text-xs text-[var(--text-secondary)]">
                    พบข้อสอบที่ตรงเงื่อนไข{' '}
                    <strong className="font-mono text-[var(--text-primary)]">
                      {mockMode === 'quick-drill'
                        ? Math.min(mockQuestionCount, availablePoolCount)
                        : availablePoolCount}
                    </strong>{' '}
                    ข้อ (จากคลัง {availablePoolCount} ข้อ)
                  </div>
                  <button
                    type="button"
                    disabled={availablePoolCount === 0}
                    onClick={() => startMockExam()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--signal-primary)] hover:bg-[var(--signal-hover)] disabled:opacity-45 text-[var(--text-inverse)] text-sm font-bold border border-[var(--border-strong)] shadow-[2px_2px_0_var(--accent-brass)] cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>เริ่มจับเวลาสอบ</span>
                  </button>
                </div>
              </section>

              {/* History Panel */}
              <aside className="lg:col-span-4 surface-card overflow-hidden">
                <div className="px-4 py-3 bg-[var(--bg-tray)] border-b border-[var(--border-medium)] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-[var(--accent-brass)]" />
                    <h3 className="font-editorial text-base font-bold text-[var(--text-primary)]">
                      ประวัติการจำลองสอบ
                    </h3>
                  </div>
                  <span className="tnum font-mono text-xs text-[var(--text-muted)]">
                    {studyState.mockExamHistory?.length ?? 0} ครั้ง
                  </span>
                </div>

                {(studyState.mockExamHistory?.length ?? 0) === 0 ? (
                  <div className="p-5 text-xs text-[var(--text-secondary)] leading-relaxed">
                    ยังไม่มีบันทึกผลการจำลองสอบ เมื่อส่งกระดาษคำตอบแล้ว ระบบจะเก็บสถิติคะแนนและเวลาที่ใช้ไว้เปรียบเทียบความก้าวหน้า
                  </div>
                ) : (
                  <ul className="divide-y divide-[var(--border-subtle)] max-h-[420px] overflow-y-auto">
                    {(studyState.mockExamHistory ?? []).slice(0, 12).map((rec) => (
                      <li key={rec.id} className="px-4 py-3 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                            {rec.subjectLabel}
                          </span>
                          <span
                            className={`tnum font-mono text-xs font-bold px-2 py-0.5 border ${
                              rec.scorePercent >= 80
                                ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                                : rec.scorePercent >= 60
                                  ? 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/30'
                                  : 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30'
                            }`}
                          >
                            {rec.scorePercent}%
                          </span>
                        </div>
                        <div className="tnum flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                          <span>
                            {rec.mode === 'full-paper' ? 'กระดาษข้อสอบ' : 'ฝึกเร็วคละวิชา'} · {rec.totalQuestions} ข้อ
                          </span>
                          <span>
                            {formatSecondsMmSs(rec.durationSeconds)} · {formatThaiDate(rec.completedAt)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </aside>
            </div>
          )}

          {/* ==================== MOCK EXAM RUNNER ==================== */}
          {mockPhase === 'running' && activeMockEntry && (
            <div className="space-y-4">
              {/* Sticky Exam Control Bar */}
              <div className="surface-dossier p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`tnum font-mono text-lg font-bold px-3 py-1 border ${
                      secondsRemaining <= 120
                        ? 'bg-[var(--accent-crimson)] text-[#FAF6EC] border-[var(--accent-crimson)]'
                        : 'bg-[var(--bg-tray)] text-[var(--text-primary)] border-[var(--border-strong)]'
                    }`}
                  >
                    <Clock className="w-4 h-4 inline mr-1.5 -mt-0.5" />
                    {formatSecondsMmSs(secondsRemaining)}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    <div className="font-bold text-[var(--text-primary)]">
                      {mockMode === 'full-paper' ? 'โหมดกระดาษข้อสอบจริง' : 'โหมดฝึกเร็วคละ 11 วิชา'}
                    </div>
                    <div className="tnum">
                      ตอบแล้ว {answeredMockCount}/{mockEntries.length} ข้อ
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTimerPaused((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[var(--bg-tray)] border border-[var(--border-medium)] text-[var(--text-primary)] cursor-pointer"
                  >
                    {timerPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    <span>{timerPaused ? 'จับเวลาต่อ' : 'พักเวลา'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={finishMockExam}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold bg-[var(--accent-crimson)] hover:opacity-90 text-[#FAF6EC] border border-[var(--border-strong)] cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>ส่งกระดาษคำตอบ</span>
                  </button>
                </div>
              </div>

              {/* Question Number Strip */}
              <div className="flex flex-wrap gap-1.5">
                {mockEntries.map((entry, idx) => {
                  const q = entry.question;
                  const isAnswered =
                    q.type === 'mcq'
                      ? typeof mcqAnswers[q.id] === 'number'
                      : Boolean((essayAnswers[q.id] ?? '').trim());
                  const isCurrent = idx === mockCurrentIdx;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setMockCurrentIdx(idx)}
                      className={`tnum w-9 h-8 font-mono text-xs font-bold border transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[var(--signal-primary)] text-[var(--text-inverse)] border-[var(--border-strong)]'
                          : isAnswered
                            ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border-emerald-500/40'
                            : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Active Question Card */}
              {(() => {
                const q = activeMockEntry.question;
                const isDrillChecked =
                  mockMode === 'quick-drill' && Boolean(drillCheckedIds[q.id]);
                const selectedChoice = mcqAnswers[q.id];
                const essayVal = essayAnswers[q.id] ?? '';
                const instantMcq =
                  isDrillChecked && q.type === 'mcq' && typeof selectedChoice === 'number'
                    ? gradeMcq(selectedChoice, q)
                    : null;
                const instantEssay =
                  isDrillChecked && q.type === 'essay'
                    ? gradeEssayOffline(essayVal, q)
                    : null;

                return (
                  <article className="surface-card p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="tnum font-mono text-xs font-bold px-2 py-0.5 bg-[#0D1620] text-[#DFBA64]">
                          ข้อ {mockCurrentIdx + 1}/{mockEntries.length}
                        </span>
                        <span className="text-xs font-bold text-[var(--signal-text)]">
                          {activeMockEntry.subjectShortName}
                        </span>
                        <span className="text-[11px] font-semibold px-2 py-0.5 bg-[var(--bg-tray)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                          {q.type === 'mcq' ? 'ปรนัย (MCQ)' : 'อัตนัย (ข้อเขียน)'}
                        </span>
                      </div>
                      {q.examTag === 'po82' && (
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 bg-[var(--accent-crimson-subtle)] text-[var(--accent-crimson-text)]">
                          แนวโผ 82
                        </span>
                      )}
                    </div>

                    <div className="space-y-2">
                      <h3 className="font-editorial text-lg font-bold text-[var(--text-primary)]">
                        {q.title}
                      </h3>
                      <p className="font-legal text-[15px] leading-[1.85] text-[var(--text-primary)] whitespace-pre-line">
                        {q.prompt}
                      </p>
                    </div>

                    {q.type === 'mcq' && q.choices ? (
                      <div className="space-y-2">
                        {q.choices.map((choice, cIdx) => {
                          const picked = selectedChoice === cIdx;
                          let styleClass =
                            'bg-[var(--bg-tray)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)]';
                          if (instantMcq) {
                            if (cIdx === instantMcq.correctIndex) {
                              styleClass =
                                'bg-emerald-500/15 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-semibold';
                            } else if (picked && !instantMcq.isCorrect) {
                              styleClass =
                                'bg-rose-500/15 border-rose-500 text-rose-900 dark:text-rose-200';
                            }
                          } else if (picked) {
                            styleClass =
                              'bg-[var(--signal-subtle)] border-[var(--signal-primary)] text-[var(--signal-text)] font-semibold';
                          }

                          return (
                            <button
                              key={cIdx}
                              type="button"
                              disabled={isDrillChecked}
                              onClick={() => {
                                setMcqAnswers((prev) => ({ ...prev, [q.id]: cIdx }));
                                if (mockMode === 'quick-drill') {
                                  setDrillCheckedIds((prev) => ({ ...prev, [q.id]: true }));
                                }
                              }}
                              className={`w-full text-left p-3.5 border transition-colors cursor-pointer flex items-start gap-3 ${styleClass}`}
                            >
                              <span className="font-mono text-xs font-bold mt-0.5 shrink-0">
                                {CHOICE_PREFIXES[cIdx] ?? cIdx + 1}.
                              </span>
                              <span className="font-legal text-sm leading-relaxed">
                                {choice}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <textarea
                          rows={7}
                          value={essayVal}
                          onChange={(e) =>
                            setEssayAnswers((prev) => ({
                              ...prev,
                              [q.id]: e.target.value,
                            }))
                          }
                          placeholder="พิมพ์คำตอบอัตนัยตามโครงสร้าง วางหลักกฎหมาย -> ปรับบท -> สรุป..."
                          className="w-full p-3.5 bg-[var(--bg-input)] border border-[var(--border-medium)] text-sm font-legal leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                        />
                        {mockMode === 'quick-drill' && !isDrillChecked && (
                          <button
                            type="button"
                            onClick={() =>
                              setDrillCheckedIds((prev) => ({ ...prev, [q.id]: true }))
                            }
                            className="px-4 py-2 bg-[var(--signal-primary)] text-[var(--text-inverse)] text-xs font-bold border border-[var(--border-strong)] cursor-pointer"
                          >
                            ตรวจข้อนี้ทันที (Rubric)
                          </button>
                        )}
                      </div>
                    )}

                    {/* Instant feedback in Quick Mixed Drill */}
                    {instantMcq && (
                      <div className="p-4 bg-[var(--bg-tray)] border-l-4 border-[var(--signal-primary)] space-y-1.5 text-xs">
                        <div className="font-bold text-[var(--text-primary)]">
                          {instantMcq.isCorrect ? 'ตอบถูกต้อง!' : 'ยังไม่ถูก'}
                        </div>
                        <p className="font-legal text-sm text-[var(--text-secondary)] whitespace-pre-line">
                          {instantMcq.explanation}
                        </p>
                      </div>
                    )}
                    {instantEssay && (
                      <div className="p-4 bg-[var(--bg-tray)] border-l-4 border-[var(--accent-brass)] space-y-2 text-xs">
                        <div className="font-bold text-[var(--text-primary)]">
                          คะแนนตรวจคำสำคัญ Rubric: {instantEssay.scorePercent}%
                        </div>
                        <p className="font-legal text-sm text-[var(--text-secondary)] whitespace-pre-line">
                          {q.modelAnswer}
                        </p>
                      </div>
                    )}

                    {/* Prev / Next Navigation */}
                    <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        disabled={mockCurrentIdx === 0}
                        onClick={() => setMockCurrentIdx((i) => Math.max(0, i - 1))}
                        className="px-3.5 py-2 text-xs font-semibold bg-[var(--bg-tray)] disabled:opacity-40 border border-[var(--border-medium)] text-[var(--text-primary)] cursor-pointer"
                      >
                        ข้อก่อนหน้า
                      </button>

                      {mockCurrentIdx < mockEntries.length - 1 ? (
                        <button
                          type="button"
                          onClick={() =>
                            setMockCurrentIdx((i) =>
                              Math.min(mockEntries.length - 1, i + 1),
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-[var(--signal-primary)] text-[var(--text-inverse)] border border-[var(--border-strong)] cursor-pointer"
                        >
                          <span>ข้อถัดไป</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={finishMockExam}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-[var(--accent-crimson)] text-[#FAF6EC] border border-[var(--border-strong)] cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>ส่งกระดาษคำตอบและดูผล</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })()}
            </div>
          )}

          {/* ==================== MOCK EXAM REPORT ==================== */}
          {mockPhase === 'report' && latestSummaryRecord && (
            <div className="space-y-5">
              <section className="surface-dossier p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[var(--accent-brass-text)]">
                      <Trophy className="w-4 h-4" />
                      <span>EXAM REPORT · ผลการจำลองสอบ</span>
                    </div>
                    <h2 className="font-editorial text-2xl font-bold text-[var(--text-primary)]">
                      {latestSummaryRecord.subjectLabel}
                    </h2>
                    <p className="tnum text-xs text-[var(--text-secondary)]">
                      ใช้เวลา {formatSecondsMmSs(latestSummaryRecord.durationSeconds)} · ทำทั้งหมด {latestSummaryRecord.totalQuestions} ข้อ
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="tnum font-editorial text-4xl font-bold text-[var(--signal-text)]">
                        {latestSummaryRecord.scorePercent}%
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">คะแนนรวม</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMockPhase('setup')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--signal-primary)] text-[var(--text-inverse)] text-xs font-bold border border-[var(--border-strong)] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>สอบรอบใหม่</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[var(--border-subtle)] text-xs">
                  <div className="p-3 bg-[var(--bg-tray)] border border-[var(--border-subtle)]">
                    <div className="text-[var(--text-muted)]">ปรนัย (MCQ)</div>
                    <div className="tnum font-mono text-base font-bold text-[var(--text-primary)] mt-0.5">
                      {latestSummaryRecord.totalMcqCount > 0
                        ? `${latestSummaryRecord.correctMcqCount}/${latestSummaryRecord.totalMcqCount} ข้อถูก`
                        : 'ไม่มีปรนัย'}
                    </div>
                  </div>
                  <div className="p-3 bg-[var(--bg-tray)] border border-[var(--border-subtle)]">
                    <div className="text-[var(--text-muted)]">อัตนัย (Rubric เฉลี่ย)</div>
                    <div className="tnum font-mono text-base font-bold text-[var(--text-primary)] mt-0.5">
                      {latestSummaryRecord.essayAvgPercent !== null
                        ? `${latestSummaryRecord.essayAvgPercent}%`
                        : 'ไม่มีอัตนัย'}
                    </div>
                  </div>
                  <div className="p-3 bg-[var(--bg-tray)] border border-[var(--border-subtle)]">
                    <div className="text-[var(--text-muted)]">ข้อที่ควรทบทวนซ้ำ (&lt; 70%)</div>
                    <div className="tnum font-mono text-base font-bold text-[var(--accent-crimson-text)] mt-0.5">
                      {gradedResults.filter((g) => g.scorePercent < 70).length} ข้อ
                    </div>
                  </div>
                </div>
              </section>

              <div className="space-y-3">
                {gradedResults.map((item, idx) => {
                  const q = item.entry.question;
                  const open = Boolean(expandedReportIds[q.id]);
                  const passed = item.scorePercent >= 70;
                  return (
                    <article key={q.id} className="surface-card overflow-hidden">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedReportIds((prev) => ({
                            ...prev,
                            [q.id]: !prev[q.id],
                          }))
                        }
                        className="w-full px-5 py-3.5 text-left flex items-center justify-between gap-3 hover:bg-[var(--bg-hover)]/50 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {passed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <div className="text-xs text-[var(--text-muted)]">
                              ข้อ {idx + 1} · {item.entry.subjectShortName} · {q.type === 'mcq' ? 'ปรนัย' : 'อัตนัย'}
                            </div>
                            <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                              {q.title}
                            </div>
                          </div>
                        </div>
                        <span className="tnum font-mono text-xs font-bold shrink-0">
                          {item.scorePercent}%
                        </span>
                      </button>

                      {open && (
                        <div className="px-5 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-tray)]/55 space-y-3 text-xs">
                          <p className="font-legal text-sm text-[var(--text-primary)] whitespace-pre-line">
                            {q.prompt}
                          </p>
                          {item.mcqResult && q.choices && (
                            <div className="space-y-1">
                              <div>
                                คำตอบที่เลือก:{' '}
                                <strong>
                                  {item.selectedMcq !== null
                                    ? `${CHOICE_PREFIXES[item.selectedMcq] ?? ''}. ${q.choices[item.selectedMcq]}`
                                    : 'ไม่ได้ตอบ'}
                                </strong>
                              </div>
                              <div className="text-emerald-700 dark:text-emerald-300">
                                เฉลยที่ถูกต้อง:{' '}
                                <strong>
                                  {CHOICE_PREFIXES[item.mcqResult.correctIndex] ?? ''}.{' '}
                                  {q.choices[item.mcqResult.correctIndex] ?? ''}
                                </strong>
                              </div>
                            </div>
                          )}
                          {item.essayResult && (
                            <div className="space-y-1.5">
                              <div className="font-bold text-[var(--text-primary)]">
                                ผลตรวจประเด็น Rubric ({item.essayResult.earnedWeight}/{item.essayResult.totalWeight}):
                              </div>
                              <ul className="space-y-1">
                                {item.essayResult.results.map((r) => (
                                  <li key={r.point.id} className="flex items-start gap-2">
                                    <span className={r.matched ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}>
                                      {r.matched ? '[ครบ]' : '[ขาด]'}
                                    </span>
                                    <span>
                                      {r.point.label}: {r.point.explanation}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          <div className="p-3 bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-1">
                            <div className="font-bold text-[var(--signal-text)]">ธงคำตอบ / คำอธิบาย</div>
                            <p className="font-legal text-sm text-[var(--text-secondary)] whitespace-pre-line">
                              {q.modelAnswer}
                            </p>
                          </div>
                          <div>
                            <button
                              type="button"
                              onClick={() =>
                                onSelectSubject(item.entry.subjectId, 'practice', q.id)
                              }
                              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--signal-text)] hover:underline cursor-pointer"
                            >
                              <span>เปิดฝึกข้อนี้ในหน้าวิชา (ใช้ตรวจด้วย AI ได้)</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: EXAM COUNTDOWN PLANNER ==================== */}
      {hubTab === 'countdown' && (
        <div className="space-y-4">
          <div className="surface-card p-4 text-xs text-[var(--text-secondary)] flex flex-wrap items-center justify-between gap-2">
            <span>
              ระบุวันสอบของแต่ละวิชา ระบบจะเรียงลำดับวิชาที่สอบก่อนขึ้นด้านบน และปรับลำดับการ์ดในแท็บ "ทบทวนวันนี้" ให้อัตโนมัติ
            </span>
            <span className="font-mono text-[11px] font-bold text-[var(--accent-brass-text)]">
              บันทึกอัตโนมัติในเครื่อง (และซิงก์ในเฟส 2)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {countdownList.map((entry) => {
              const badge =
                entry.urgency === 'today'
                  ? { label: 'สอบวันนี้!', cls: 'bg-[var(--accent-crimson)] text-[#FAF6EC]' }
                  : entry.urgency === 'urgent'
                    ? {
                        label: `อีก ${entry.daysLeft} วัน (เร่งด่วน)`,
                        cls: 'bg-[var(--accent-crimson-subtle)] text-[var(--accent-crimson-text)] border border-[var(--accent-crimson)]/45',
                      }
                    : entry.urgency === 'soon'
                      ? {
                          label: `อีก ${entry.daysLeft} วัน`,
                          cls: 'bg-amber-500/15 text-amber-900 dark:text-amber-200 border border-amber-500/35',
                        }
                      : entry.urgency === 'planned'
                        ? {
                            label: `อีก ${entry.daysLeft} วัน`,
                            cls: 'bg-[var(--signal-subtle)] text-[var(--signal-text)] border border-[var(--border-medium)]',
                          }
                        : entry.urgency === 'past'
                          ? {
                              label: 'ผ่านวันสอบแล้ว',
                              cls: 'bg-[var(--bg-tray)] text-[var(--text-muted)] border border-[var(--border-subtle)]',
                            }
                          : {
                              label: 'ยังไม่ตั้งวันสอบ',
                              cls: 'bg-[var(--bg-tray)] text-[var(--text-muted)] border border-[var(--border-subtle)]',
                            };

              return (
                <article
                  key={entry.subject.id}
                  className="surface-card p-5 space-y-3.5 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[var(--signal-text)]">
                        {getSubjectCatalogCode(entry.subject.id)}
                      </span>
                      <span className={`tnum font-mono text-[11px] font-bold px-2 py-0.5 ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </div>
                    <h3 className="font-editorial text-lg font-bold text-[var(--text-primary)]">
                      {entry.subject.shortName}
                    </h3>

                    {/* Date picker row */}
                    <div className="flex items-center gap-2 pt-1">
                      <label className="text-xs font-semibold text-[var(--text-secondary)] shrink-0">
                        วันสอบ:
                      </label>
                      <input
                        type="date"
                        value={entry.examDate ?? ''}
                        onChange={(e) =>
                          onSetExamDate(
                            entry.subject.id,
                            e.target.value ? e.target.value : null,
                          )
                        }
                        aria-label={`วันสอบวิชา ${entry.subject.shortName}`}
                        className="flex-1 px-2.5 py-1.5 text-xs font-mono bg-[var(--bg-input)] border border-[var(--border-medium)] text-[var(--text-primary)]"
                      />
                      {entry.examDate && (
                        <button
                          type="button"
                          onClick={() => onSetExamDate(entry.subject.id, null)}
                          className="p-1.5 border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--accent-crimson-text)] cursor-pointer"
                          title="ล้างวันสอบ"
                          aria-label={`ล้างวันสอบวิชา ${entry.subject.shortName}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
                    <div className="tnum flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                      <span>
                        ความจำ:{' '}
                        <strong className="font-mono text-[var(--text-primary)]">
                          {entry.masteryPercent}%
                        </strong>{' '}
                        ({entry.masteredProvisions}/{entry.totalProvisions})
                      </span>
                      <span>
                        ค้างทวน{' '}
                        <strong className="font-mono text-[var(--text-primary)]">
                          {entry.dueCards}
                        </strong>{' '}
                        การ์ด
                        {entry.dailyCardTarget > 0 && entry.daysLeft !== null && entry.daysLeft >= 0
                          ? ` (เป้า ${entry.dailyCardTarget}/วัน)`
                          : ''}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startMockExam(entry.subject.id)}
                        className="flex-1 py-1.5 px-3 text-xs font-bold bg-[var(--signal-primary)] text-[var(--text-inverse)] border border-[var(--border-strong)] cursor-pointer"
                      >
                        จำลองสอบวิชานี้
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectSubject(entry.subject.id, 'summary')}
                        className="py-1.5 px-3 text-xs font-semibold bg-[var(--bg-tray)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-medium)] cursor-pointer"
                      >
                        เข้าอ่านสรุป
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
