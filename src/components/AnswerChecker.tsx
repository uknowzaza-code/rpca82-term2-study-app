import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  FileText,
  Flame,
  KeyRound,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Scale,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import type {
  AiGradeResult,
  GradeResult,
  PracticeQuestion,
  SubjectData,
  UserStudyState,
} from '../types/study';
import {
  gradeEssayOffline,
  gradeMcq,
  gradeWithGemini,
} from '../utils/answerGrader';
import { AiCaseGeneratorPanel } from './AiCaseGeneratorPanel';
import { StatuteSpottingPanel } from './StatuteSpottingPanel';

interface AnswerCheckerProps {
  subject: SubjectData;
  questions: PracticeQuestion[];
  studyState: UserStudyState;
  geminiApiKey: string;
  selectedItemId?: string;
  hasStatutes?: boolean;
  onSaveQuizScore: (questionId: string, scorePercent: number) => void;
  onSaveCustomQuestion: (question: PracticeQuestion) => void;
  onDeleteCustomQuestion: (questionId: string) => void;
  onOpenSettings: () => void;
}

type QuestionTypeFilter = 'all' | 'essay' | 'mcq' | 'custom';
type EssayPracticeMode = 'essay' | 'spot-statutes';

const TIER_META: Record<
  GradeResult['tier'],
  { label: string; badgeClass: string }
> = {
  excellent: {
    label: 'ดีเยี่ยม: พร้อมสอบ',
    badgeClass:
      'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-500/25',
  },
  pass: {
    label: 'ผ่านเกณฑ์: เติมถ้อยคำอีกนิดจะครบ',
    badgeClass:
      'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/25',
  },
  review: {
    label: 'ควรทบทวนหลักกฎหมายเพิ่ม',
    badgeClass:
      'bg-rose-500/12 text-rose-800 dark:text-rose-300 border-rose-500/25',
  },
};

const CHOICE_PREFIXES = ['ก', 'ข', 'ค', 'ง', 'จ'];

export function AnswerChecker({
  subject,
  questions,
  studyState,
  geminiApiKey,
  selectedItemId,
  hasStatutes = true,
  onSaveQuizScore,
  onSaveCustomQuestion,
  onDeleteCustomQuestion,
  onOpenSettings,
}: AnswerCheckerProps) {
  const customQuestionsForSubject = useMemo(
    () =>
      (studyState.customQuestions ?? []).filter(
        (q) => q.subjectId === subject.id,
      ),
    [studyState.customQuestions, subject.id],
  );

  const combinedQuestions = useMemo(
    () => [...customQuestionsForSubject, ...questions],
    [customQuestionsForSubject, questions],
  );

  const [typeFilter, setTypeFilter] = useState<QuestionTypeFilter>('all');
  const [po82Only, setPo82Only] = useState(false);
  const [showAiGenerator, setShowAiGenerator] = useState(false);
  const [essayPracticeMode, setEssayPracticeMode] =
    useState<EssayPracticeMode>('essay');
  const [activeId, setActiveId] = useState<string>(
    selectedItemId && combinedQuestions.some((q) => q.id === selectedItemId)
      ? selectedItemId
      : (combinedQuestions[0]?.id ?? ''),
  );

  // Essay state
  const [essayAnswer, setEssayAnswer] = useState('');
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const [offlineResult, setOfflineResult] = useState<GradeResult | null>(null);
  const [showModelAnswer, setShowModelAnswer] = useState(false);

  // AI state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiMissingKeyPrompt, setAiMissingKeyPrompt] = useState(false);
  const [aiResult, setAiResult] = useState<AiGradeResult | null>(null);

  // MCQ state
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [mcqResult, setMcqResult] = useState<{
    isCorrect: boolean;
    correctIndex: number;
    explanation: string;
  } | null>(null);

  const [timerPresetMin, setTimerPresetMin] = useState<number>(20);
  const [secondsLeft, setSecondsLeft] = useState<number>(20 * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const handleSelectTimerPreset = (minutes: number) => {
    setTimerPresetMin(minutes);
    setSecondsLeft(minutes * 60);
    setTimerRunning(false);
  };

  const formattedTimer = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(
    secondsLeft % 60,
  ).padStart(2, '0')}`;

  useEffect(() => {
    if (selectedItemId && combinedQuestions.some((q) => q.id === selectedItemId)) {
      setActiveId(selectedItemId);
    } else if (!combinedQuestions.some((q) => q.id === activeId)) {
      setActiveId(combinedQuestions[0]?.id ?? '');
    }
  }, [selectedItemId, combinedQuestions, activeId]);

  useEffect(() => {
    setEssayAnswer('');
    setOverrides({});
    setOfflineResult(null);
    setShowModelAnswer(false);
    setAiLoading(false);
    setAiError(null);
    setAiMissingKeyPrompt(false);
    setAiResult(null);
    setSelectedChoice(null);
    setMcqResult(null);
  }, [activeId]);

  const po82Count = useMemo(
    () => combinedQuestions.filter((q) => q.examTag === 'po82').length,
    [combinedQuestions],
  );

  const filteredQuestions = useMemo(() => {
    return combinedQuestions.filter((q) => {
      if (typeFilter === 'custom') {
        if (!q.isCustomAi) return false;
      } else if (typeFilter !== 'all' && q.type !== typeFilter) {
        return false;
      }
      if (po82Only && q.examTag !== 'po82') {
        return false;
      }
      return true;
    });
  }, [combinedQuestions, typeFilter, po82Only]);

  const activeQuestion =
    combinedQuestions.find((q) => q.id === activeId) ??
    filteredQuestions[0] ??
    combinedQuestions[0];

  if (!activeQuestion) {
    return (
      <div className="surface-card p-8 text-center text-sm text-[var(--text-muted)]">
        ยังไม่มีข้อสอบฝึกหัดในวิชานี้
      </div>
    );
  }

  const handleGradeOffline = () => {
    const result = gradeEssayOffline(essayAnswer, activeQuestion, overrides);
    setOfflineResult(result);
    onSaveQuizScore(activeQuestion.id, result.scorePercent);
  };

  const handleToggleOverride = (pointId: string, nextMatched: boolean) => {
    const nextOverrides = {
      ...overrides,
      [pointId]: nextMatched,
    };
    setOverrides(nextOverrides);
    const result = gradeEssayOffline(
      essayAnswer,
      activeQuestion,
      nextOverrides,
    );
    setOfflineResult(result);
    onSaveQuizScore(activeQuestion.id, result.scorePercent);
  };

  const handleGradeWithAi = async () => {
    setAiError(null);
    setAiMissingKeyPrompt(false);

    if (!geminiApiKey.trim()) {
      setAiMissingKeyPrompt(true);
      return;
    }
    if (!essayAnswer.trim()) {
      setAiError('กรุณาพิมพ์คำตอบของคุณก่อนกดตรวจด้วย AI');
      return;
    }

    setAiLoading(true);
    try {
      const result = await gradeWithGemini(
        essayAnswer,
        activeQuestion,
        geminiApiKey,
      );
      setAiResult(result);
      onSaveQuizScore(activeQuestion.id, Math.round(result.totalScore));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setAiError(message);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSelectMcq = (choiceIndex: number) => {
    setSelectedChoice(choiceIndex);
    const result = gradeMcq(choiceIndex, activeQuestion);
    setMcqResult(result);
    onSaveQuizScore(activeQuestion.id, result.isCorrect ? 100 : 0);
  };

  return (
    <div className="space-y-4">
      {showAiGenerator && (
        <AiCaseGeneratorPanel
          subject={subject}
          hasStatutes={hasStatutes}
          geminiApiKey={geminiApiKey}
          onGenerated={(created) => {
            onSaveCustomQuestion(created);
            setActiveId(created.id);
            setTypeFilter('all');
            setPo82Only(false);
            setShowAiGenerator(false);
            if (hasStatutes) {
              setEssayPracticeMode('spot-statutes');
            }
          }}
          onOpenSettings={onOpenSettings}
          onClose={() => setShowAiGenerator(false)}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Question List */}
      <aside className="lg:col-span-4 surface-card overflow-hidden">
        <div className="p-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-tray)]/60 space-y-2">
          <button
            type="button"
            onClick={() => setShowAiGenerator((prev) => !prev)}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-[var(--signal-primary)] hover:bg-[var(--signal-hover)] text-[var(--text-inverse)] text-xs font-bold border border-[var(--border-strong)] shadow-[2px_2px_0_var(--accent-brass)] transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>สร้างโจทย์ตุ๊กตาใหม่ (AI)</span>
          </button>

          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: `ทั้งหมด (${combinedQuestions.length})` },
                { id: 'essay', label: 'อัตนัย' },
                { id: 'mcq', label: 'ปรนัย' },
                ...(customQuestionsForSubject.length > 0
                  ? [{ id: 'custom' as const, label: `AI (${customQuestionsForSubject.length})` }]
                  : []),
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`tnum flex-1 py-1.5 px-2 rounded-[var(--r-sm)] text-[11px] font-medium transition-colors cursor-pointer ${
                  typeFilter === tab.id
                    ? 'bg-[var(--signal-primary)] text-[var(--text-inverse)]'
                    : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {po82Count > 0 && (
            <button
              type="button"
              onClick={() => setPo82Only((prev) => !prev)}
              aria-pressed={po82Only}
              className={`tnum w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-[var(--r-sm)] text-[11px] font-semibold border transition-colors cursor-pointer ${
                po82Only
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-rose-500/10 text-rose-800 dark:text-rose-300 border-rose-500/25 hover:opacity-90'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>เฉพาะข้อสอบโผ 82 ({po82Count})</span>
            </button>
          )}
        </div>

        <ul className="max-h-[400px] lg:max-h-[680px] overflow-y-auto divide-y divide-[var(--border-subtle)]">
          {filteredQuestions.length === 0 ? (
            <li className="p-6 text-center text-xs text-[var(--text-muted)]">
              ไม่พบข้อสอบที่ตรงกับตัวกรอง
            </li>
          ) : (
            filteredQuestions.map((q, index) => {
              const selected = q.id === activeQuestion.id;
              const savedScore = studyState.quizScores[q.id];
              return (
                <li key={q.id}>
                  <button
                    type="button"
                    onClick={() => setActiveId(q.id)}
                    className={`w-full text-left p-3.5 transition-colors cursor-pointer border-l-[3px] ${
                      selected
                        ? 'bg-[var(--signal-subtle)]/70 border-l-[var(--signal-primary)]'
                        : 'hover:bg-[var(--bg-hover)] border-l-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`tnum px-2 py-0.5 rounded-[var(--r-sm)] text-[10px] font-semibold border ${
                            q.type === 'essay'
                              ? 'bg-purple-500/10 text-purple-800 dark:text-purple-300 border-purple-500/25'
                              : 'bg-sky-500/10 text-sky-800 dark:text-sky-300 border-sky-500/25'
                          }`}
                        >
                          {q.type === 'essay' ? 'อัตนัย' : 'ปรนัย'} • ข้อ {index + 1}
                        </span>
                        {q.isCustomAi && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-bold bg-amber-500/15 text-amber-900 dark:text-amber-200 border border-amber-500/35">
                            <Sparkles className="w-2.5 h-2.5" />
                            AI
                          </span>
                        )}
                        {q.examTag === 'po82' && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/12 text-rose-700 dark:text-rose-300 border border-rose-500/25">
                            <Flame className="w-2.5 h-2.5" />
                            โผ 82
                          </span>
                        )}
                      </div>
                      {typeof savedScore === 'number' && (
                        <span
                          className={`tnum text-[11px] font-bold ${
                            savedScore >= 80
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : savedScore >= 60
                                ? 'text-amber-700 dark:text-amber-300'
                                : 'text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {savedScore}%
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 text-xs font-semibold text-[var(--text-primary)] line-clamp-2">
                      {q.title}
                    </div>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </aside>

      {/* Right Question Workspace */}
      <div className="lg:col-span-8 space-y-4">
        <article className="surface-card p-5 sm:p-6 space-y-5">
          {/* Prompt Header */}
          <div className="space-y-2 border-b border-[var(--border-subtle)] pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-2.5 py-0.5 rounded-[var(--r-sm)] text-xs font-bold border ${
                  activeQuestion.type === 'essay'
                    ? 'bg-purple-500/10 text-purple-800 dark:text-purple-300 border-purple-500/25'
                    : 'bg-sky-500/10 text-sky-800 dark:text-sky-300 border-sky-500/25'
                }`}
              >
                {activeQuestion.type === 'essay'
                  ? 'ข้อสอบอัตนัย (Essay)'
                  : 'ข้อสอบปรนัย (MCQ)'}
              </span>
              {activeQuestion.examTag === 'po82' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/12 text-rose-800 dark:text-rose-300 border border-rose-500/25">
                  <Flame className="w-3 h-3" />
                  <span>โผข้อสอบ 82</span>
                </span>
              )}
              {activeQuestion.isCustomAi && (
                <div className="ml-auto flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold bg-amber-500/15 text-amber-900 dark:text-amber-200 border border-amber-500/35">
                    <Sparkles className="w-3 h-3" />
                    <span>โจทย์ตุ๊กตาสร้างโดย AI</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteCustomQuestion(activeQuestion.id)}
                    className="p-1 text-[var(--text-muted)] hover:text-rose-600 border border-[var(--border-subtle)] cursor-pointer"
                    title="ลบโจทย์ AI ข้อนี้"
                    aria-label="ลบโจทย์ AI ข้อนี้"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              {!(
                activeQuestion.type === 'essay' &&
                hasStatutes &&
                essayPracticeMode === 'spot-statutes'
              ) ? (
                activeQuestion.relatedProvisions.map((code) => (
                  <span
                    key={code}
                    className="tnum px-2 py-0.5 rounded-[var(--r-sm)] text-[11px] font-medium bg-[var(--bg-tray)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
                  >
                    {code}
                  </span>
                ))
              ) : (
                <span className="px-2 py-0.5 text-[11px] font-semibold bg-amber-500/12 text-amber-900 dark:text-amber-200 border border-amber-500/30">
                  ซ่อนเลขมาตราอ้างอิงระหว่างฝึกจับมาตรา
                </span>
              )}
            </div>
            <h3 className="text-lg font-bold text-[var(--text-primary)]">
              {activeQuestion.title}
            </h3>
            <div className="p-4 rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] font-legal text-[15px] sm:text-base text-[var(--text-primary)] whitespace-pre-line">
              {activeQuestion.prompt}
            </div>

            {/* Timed Exam Practice Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] mr-1">
                  <Clock className="w-3.5 h-3.5 text-[var(--signal-primary)]" />
                  <span>จับเวลาสอบจริง:</span>
                </span>
                {[15, 20, 30, 45].map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => handleSelectTimerPreset(min)}
                    className={`tnum px-2 py-1 rounded-[var(--r-sm)] text-[11px] font-medium border transition-colors cursor-pointer ${
                      timerPresetMin === min
                        ? 'bg-[var(--signal-subtle)] border-[var(--signal-primary)]/40 text-[var(--signal-text)]'
                        : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {min} น.
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`tnum px-2.5 py-1 rounded-[var(--r-sm)] text-xs font-bold border ${
                    secondsLeft === 0
                      ? 'bg-rose-500/15 border-rose-500/35 text-rose-700 dark:text-rose-300'
                      : secondsLeft <= 120 && timerRunning
                        ? 'bg-amber-500/15 border-amber-500/35 text-amber-800 dark:text-amber-300'
                        : 'bg-[var(--bg-tray)] border-[var(--border-subtle)] text-[var(--text-primary)]'
                  }`}
                >
                  {secondsLeft === 0 ? 'หมดเวลา 00:00' : formattedTimer}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (secondsLeft === 0) {
                      setSecondsLeft(timerPresetMin * 60);
                    }
                    setTimerRunning((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--r-sm)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-medium)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  {timerRunning ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>พัก</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>เริ่มจับเวลา</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setSecondsLeft(timerPresetMin * 60);
                  }}
                  aria-label="รีเซ็ตเวลา"
                  className="p-1.5 rounded-[var(--r-sm)] bg-[var(--bg-tray)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* ESSAY MODE (Full Essay OR Statute Spotting Drill) */}
          {activeQuestion.type === 'essay' && (
            <div className="space-y-4">
              {hasStatutes && (
                <div className="grid grid-cols-2 gap-2 p-1 bg-[var(--bg-tray)] border border-[var(--border-medium)]">
                  <button
                    type="button"
                    onClick={() => setEssayPracticeMode('essay')}
                    className={`py-2 px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      essayPracticeMode === 'essay'
                        ? 'bg-[var(--signal-primary)] text-[var(--text-inverse)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>เขียนตอบอัตนัย (Full Essay)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEssayPracticeMode('spot-statutes')}
                    className={`py-2 px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      essayPracticeMode === 'spot-statutes'
                        ? 'bg-[var(--accent-crimson)] text-[#FAF6EC]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Scale className="w-3.5 h-3.5" />
                    <span>จับมาตราจากโจทย์ (Statute Spotting)</span>
                  </button>
                </div>
              )}

              {hasStatutes && essayPracticeMode === 'spot-statutes' ? (
                <>
                  <StatuteSpottingPanel
                    question={activeQuestion}
                    provisions={subject.provisions}
                    geminiApiKey={geminiApiKey}
                    onSaveScore={onSaveQuizScore}
                    onOpenSettings={onOpenSettings}
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setShowModelAnswer((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[var(--r-tile)] bg-[var(--bg-card)] border border-[var(--border-medium)] hover:bg-[var(--bg-hover)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                    >
                      {showModelAnswer ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                      <span>{showModelAnswer ? 'ซ่อนธงคำตอบเต็ม' : 'ดูธงคำตอบเต็ม'}</span>
                    </button>
                  </div>
                </>
              ) : (
              <>
              <div className="space-y-2">
                <label
                  htmlFor={`essay-input-${activeQuestion.id}`}
                  className="text-xs font-bold text-[var(--text-primary)] block"
                >
                  {hasStatutes
                    ? 'พิมพ์คำตอบของคุณ (วางหลักกฎหมาย + วินิจฉัยปรับบท + สรุป)'
                    : 'พิมพ์คำตอบของคุณ (วางหลักการสำคัญ + วิเคราะห์เชื่อมโยงกรณี + สรุป)'}
                </label>
                <textarea
                  id={`essay-input-${activeQuestion.id}`}
                  rows={7}
                  value={essayAnswer}
                  onChange={(e) => setEssayAnswer(e.target.value)}
                  placeholder={
                    hasStatutes
                      ? 'พิมพ์คำตอบที่ต้องการให้ตรวจที่นี่ (รองรับเลขไทยและเลขฮินดูอารบิก เช่น ม.๑๕๘ หรือ มาตรา 158)...'
                      : 'พิมพ์คำตอบที่ต้องการให้ตรวจที่นี่ อธิบายหลักการและเชื่อมโยงกับโจทย์ให้ครบประเด็น...'
                  }
                  className="w-full p-4 rounded-[var(--r-panel)] bg-[var(--bg-input)] border border-[var(--border-medium)] font-legal text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleGradeOffline}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[var(--r-tile)] bg-[var(--text-primary)] hover:opacity-90 text-[var(--bg-card)] text-xs sm:text-sm font-semibold transition-opacity cursor-pointer"
                >
                  <ClipboardCheck className="w-4 h-4" />
                  <span>ตรวจคำตอบทันที (Offline Rubric)</span>
                </button>

                <button
                  type="button"
                  onClick={handleGradeWithAi}
                  disabled={aiLoading}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[var(--r-tile)] bg-[var(--signal-primary)] hover:bg-[var(--signal-hover)] disabled:opacity-60 text-[var(--text-inverse)] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  {aiLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Bot className="w-4 h-4" />
                  )}
                  <span>ตรวจเชิงลึกด้วย AI (Gemini)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowModelAnswer((prev) => !prev)}
                  className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[var(--r-tile)] bg-[var(--bg-card)] border border-[var(--border-medium)] hover:bg-[var(--bg-hover)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  {showModelAnswer ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                  <span>{showModelAnswer ? 'ซ่อนธงคำตอบ' : 'ดูธงคำตอบ'}</span>
                </button>
              </div>

              {/* Missing Gemini API key inline prompt */}
              {aiMissingKeyPrompt && (
                <div className="p-4 rounded-[var(--r-panel)] bg-amber-500/12 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 text-xs text-amber-950 dark:text-amber-100">
                    <KeyRound className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold">
                        ยังไม่ได้ตั้งค่า Gemini API Key
                      </div>
                      <p className="mt-0.5 opacity-90">
                        เพิ่มคีย์ของคุณในหน้าตั้งค่า (เก็บเฉพาะในเครื่องของคุณ)
                        เพื่อเปิดใช้งานการตรวจเชิงลึกด้วย Gemini 2.5 Flash
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="px-3.5 py-2 rounded-[var(--r-tile)] bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    ไปตั้งค่า API Key
                  </button>
                </div>
              )}

              {aiError && (
                <div className="p-4 rounded-[var(--r-panel)] bg-rose-500/12 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-900 dark:text-rose-200">
                  <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <div>{aiError}</div>
                </div>
              )}

              {/* Offline Rubric Results */}
              {offlineResult && (
                <div className="p-5 rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs text-[var(--text-secondary)] font-medium">
                        ผลตรวจตามเกณฑ์ Offline Rubric
                      </div>
                      <div className="tnum text-2xl font-bold text-[var(--text-primary)] heading-display">
                        {offlineResult.scorePercent}%{' '}
                        <span className="text-sm font-normal text-[var(--text-muted)]">
                          ({offlineResult.earnedWeight}/{offlineResult.totalWeight}{' '}
                          คะแนน)
                        </span>
                      </div>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold border ${TIER_META[offlineResult.tier].badgeClass}`}
                    >
                      {TIER_META[offlineResult.tier].label}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {offlineResult.results.map((item) => (
                      <div
                        key={item.point.id}
                        className={`p-3.5 rounded-[var(--r-tile)] border transition-colors ${
                          item.matched
                            ? 'bg-emerald-500/10 border-emerald-500/25'
                            : 'bg-rose-500/10 border-rose-500/25'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-start gap-2">
                            {item.matched ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            ) : (
                              <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                            )}
                            <div>
                              <div className="tnum text-xs font-bold text-[var(--text-primary)]">
                                {item.point.label} ({item.point.weight} คะแนน)
                                {item.overridden && (
                                  <span className="ml-2 px-1.5 py-0.5 rounded-[var(--r-sm)] bg-[var(--bg-card)] text-[10px] font-semibold text-[var(--signal-text)] border border-[var(--border-subtle)]">
                                    Self-Check Override
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-xs text-[var(--text-secondary)] font-legal">
                                {item.point.explanation}
                              </p>
                              {item.matchedKeywords.length > 0 && (
                                <div className="mt-1.5 flex flex-wrap gap-1">
                                  {item.matchedKeywords.map((kw) => (
                                    <span
                                      key={kw}
                                      className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
                                    >
                                      พบ: {kw}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleOverride(item.point.id, !item.matched)
                              }
                              className="px-2.5 py-1 rounded-[var(--r-sm)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-medium)] text-[11px] font-medium text-[var(--text-primary)] cursor-pointer"
                            >
                              {item.matched ? 'เปลี่ยนเป็นไม่ผ่าน' : 'ประเมินตนเอง: ผ่าน'}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Gemini AI Result */}
              {aiResult && (
                <div className="p-5 rounded-[var(--r-panel)] bg-[var(--signal-subtle)]/55 border border-[var(--border-subtle)] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                      <Sparkles className="w-4 h-4 text-[var(--signal-primary)]" />
                      <span>ผลตรวจเชิงลึกโดย AI (Gemini)</span>
                    </div>
                    <span className="tnum px-3 py-1 rounded-full bg-[var(--signal-primary)] text-[var(--text-inverse)] text-xs font-bold">
                      คะแนนรวม {aiResult.totalScore}/100
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 text-center">
                    <div className="p-2.5 rounded-[var(--r-tile)] bg-[var(--bg-card)] border border-[var(--border-subtle)]">
                      <div className="text-[11px] text-[var(--text-muted)]">
                        หลักกฎหมาย
                      </div>
                      <div className="tnum text-base font-bold text-[var(--text-primary)]">
                        {aiResult.lawPrincipleScore}/40
                      </div>
                    </div>
                    <div className="p-2.5 rounded-[var(--r-tile)] bg-[var(--bg-card)] border border-[var(--border-subtle)]">
                      <div className="text-[11px] text-[var(--text-muted)]">
                        การปรับบท
                      </div>
                      <div className="tnum text-base font-bold text-[var(--text-primary)]">
                        {aiResult.applicationScore}/40
                      </div>
                    </div>
                    <div className="p-2.5 rounded-[var(--r-tile)] bg-[var(--bg-card)] border border-[var(--border-subtle)]">
                      <div className="text-[11px] text-[var(--text-muted)]">
                        สรุปฟันธง
                      </div>
                      <div className="tnum text-base font-bold text-[var(--text-primary)]">
                        {aiResult.conclusionScore}/20
                      </div>
                    </div>
                  </div>

                  {aiResult.feedback && (
                    <p className="text-xs sm:text-sm font-legal text-[var(--text-primary)] bg-[var(--bg-card)] p-3.5 rounded-[var(--r-tile)] border border-[var(--border-subtle)]">
                      {aiResult.feedback}
                    </p>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {aiResult.strengths.length > 0 && (
                      <div className="p-3.5 rounded-[var(--r-tile)] bg-emerald-500/10 border border-emerald-500/25 space-y-1.5">
                        <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                          จุดแข็งที่ทำได้ดี
                        </div>
                        <ul className="list-disc list-inside text-xs text-emerald-900 dark:text-emerald-100 space-y-1 font-legal">
                          {aiResult.strengths.map((s, idx) => (
                            <li key={idx}>{s}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {aiResult.missingPoints.length > 0 && (
                      <div className="p-3.5 rounded-[var(--r-tile)] bg-amber-500/10 border border-amber-500/25 space-y-1.5">
                        <div className="text-xs font-bold text-amber-900 dark:text-amber-200">
                          ประเด็นที่ควรเติม
                        </div>
                        <ul className="list-disc list-inside text-xs text-amber-900 dark:text-amber-100 space-y-1 font-legal">
                          {aiResult.missingPoints.map((m, idx) => (
                            <li key={idx}>{m}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {aiResult.improvedSample && (
                    <div className="p-3.5 rounded-[var(--r-tile)] bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-1">
                      <div className="text-xs font-bold text-[var(--signal-text)]">
                        แนวทางเรียบเรียงคำตอบใหม่ให้ได้คะแนนเต็ม
                      </div>
                      <p className="text-xs sm:text-sm font-legal text-[var(--text-primary)] whitespace-pre-line">
                        {aiResult.improvedSample}
                      </p>
                    </div>
                  )}
                </div>
              )}
              </>
              )}

              {/* Collapsible Model Answer with Mark-by-Mark Rubric Sidebar */}
              {showModelAnswer && (
                <div className="grid grid-cols-1 2xl:grid-cols-12 gap-4 items-start">
                  <div className="2xl:col-span-7 p-5 rounded-[var(--r-panel)] bg-amber-500/10 border border-amber-500/25 space-y-2">
                    <div className="text-xs font-bold text-amber-950 dark:text-amber-200">
                      ธงคำตอบมาตรฐาน (Model Answer)
                    </div>
                    <p className="font-legal text-sm sm:text-base text-[var(--text-primary)] whitespace-pre-line leading-relaxed">
                      {activeQuestion.modelAnswer}
                    </p>
                  </div>

                  {activeQuestion.rubric.length > 0 && (
                    <aside className="2xl:col-span-5 p-4 rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] space-y-2.5">
                      <div className="text-xs font-bold text-[var(--text-primary)]">
                        สัดส่วนคะแนนตามประเด็น (Rubric 100%)
                      </div>
                      <ul className="space-y-2">
                        {activeQuestion.rubric.map((point) => (
                          <li
                            key={point.id}
                            className="p-3 rounded-[var(--r-tile)] bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-1"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-xs font-semibold text-[var(--text-primary)]">
                                {point.label}
                              </span>
                              <span className="tnum shrink-0 px-2 py-0.5 rounded-[var(--r-sm)] text-[10px] font-bold bg-[var(--signal-subtle)] text-[var(--signal-text)]">
                                น้ำหนัก {point.weight}%
                              </span>
                            </div>
                            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                              {point.explanation}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </aside>
                  )}
                </div>
              )}
            </div>
          )}

          {/* MCQ MODE */}
          {activeQuestion.type === 'mcq' && (
            <div className="space-y-4">
              <div className="space-y-2.5">
                {(activeQuestion.choices ?? []).map((choice, idx) => {
                  const isChosen = selectedChoice === idx;
                  const isCorrectChoice =
                    mcqResult && mcqResult.correctIndex === idx;
                  const isWrongChosen =
                    mcqResult && isChosen && !mcqResult.isCorrect;

                  let cardStyle =
                    'bg-[var(--bg-card)] border-[var(--border-medium)] hover:border-[var(--signal-primary)] hover:bg-[var(--signal-subtle)]/35 text-[var(--text-primary)]';
                  if (mcqResult) {
                    if (isCorrectChoice) {
                      cardStyle =
                        'bg-emerald-500/12 border-emerald-500/50 text-[var(--text-primary)] ring-1 ring-emerald-500/35';
                    } else if (isWrongChosen) {
                      cardStyle =
                        'bg-rose-500/12 border-rose-500/50 text-[var(--text-primary)] ring-1 ring-rose-500/35';
                    } else {
                      cardStyle =
                        'bg-[var(--bg-tray)] border-[var(--border-subtle)] text-[var(--text-muted)]';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectMcq(idx)}
                      className={`w-full text-left p-4 rounded-[var(--r-panel)] border transition-all flex items-start gap-3 cursor-pointer ${cardStyle}`}
                    >
                      <span className="w-7 h-7 rounded-[var(--r-sm)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] flex items-center justify-center text-xs font-bold shrink-0">
                        {CHOICE_PREFIXES[idx] ?? idx + 1}
                      </span>
                      <span className="font-legal text-sm sm:text-base flex-1">
                        {choice}
                      </span>
                      {mcqResult && isCorrectChoice && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      )}
                      {mcqResult && isWrongChosen && (
                        <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>

              {mcqResult && (
                <div
                  className={`p-5 rounded-[var(--r-panel)] border space-y-2 ${
                    mcqResult.isCorrect
                      ? 'bg-emerald-500/10 border-emerald-500/25'
                      : 'bg-rose-500/10 border-rose-500/25'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-bold">
                    {mcqResult.isCorrect ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-emerald-900 dark:text-emerald-200">
                          ถูกต้อง!
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                        <span className="text-rose-900 dark:text-rose-200">
                          ยังไม่ถูก: คำตอบที่ถูกคือข้อ{' '}
                          {CHOICE_PREFIXES[mcqResult.correctIndex] ??
                            mcqResult.correctIndex + 1}
                        </span>
                      </>
                    )}
                  </div>
                  <p className="font-legal text-sm text-[var(--text-primary)] whitespace-pre-line">
                    {mcqResult.explanation}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
            <FileText className="w-3.5 h-3.5" />
            <span>แหล่งข้อมูลต้นทาง: {activeQuestion.sourceFile}</span>
          </div>
        </article>
      </div>
      </div>
    </div>
  );
}
