import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  FileText,
  KeyRound,
  Loader2,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type {
  AiGradeResult,
  GradeResult,
  PracticeQuestion,
  UserStudyState,
} from '../types/study';
import {
  gradeEssayOffline,
  gradeMcq,
  gradeWithGemini,
} from '../utils/answerGrader';

interface AnswerCheckerProps {
  questions: PracticeQuestion[];
  studyState: UserStudyState;
  geminiApiKey: string;
  selectedItemId?: string;
  onSaveQuizScore: (questionId: string, scorePercent: number) => void;
  onOpenSettings: () => void;
}

type QuestionTypeFilter = 'all' | 'essay' | 'mcq';

const TIER_META: Record<
  GradeResult['tier'],
  { label: string; badgeClass: string }
> = {
  excellent: {
    label: 'ดีเยี่ยม — พร้อมสอบ',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  pass: {
    label: 'ผ่านเกณฑ์ — ควรเกลาถ้อยคำเพิ่ม',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  review: {
    label: 'ควรทบทวนหลักกฎหมายเพิ่ม',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
  },
};

const CHOICE_PREFIXES = ['ก', 'ข', 'ค', 'ง', 'จ'];

export function AnswerChecker({
  questions,
  studyState,
  geminiApiKey,
  selectedItemId,
  onSaveQuizScore,
  onOpenSettings,
}: AnswerCheckerProps) {
  const [typeFilter, setTypeFilter] = useState<QuestionTypeFilter>('all');
  const [activeId, setActiveId] = useState<string>(
    selectedItemId && questions.some((q) => q.id === selectedItemId)
      ? selectedItemId
      : (questions[0]?.id ?? ''),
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

  useEffect(() => {
    if (selectedItemId && questions.some((q) => q.id === selectedItemId)) {
      setActiveId(selectedItemId);
    } else if (!questions.some((q) => q.id === activeId)) {
      setActiveId(questions[0]?.id ?? '');
    }
  }, [selectedItemId, questions, activeId]);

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

  const filteredQuestions = useMemo(() => {
    if (typeFilter === 'all') {
      return questions;
    }
    return questions.filter((q) => q.type === typeFilter);
  }, [questions, typeFilter]);

  const activeQuestion =
    questions.find((q) => q.id === activeId) ??
    filteredQuestions[0] ??
    questions[0];

  if (!activeQuestion) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Question List */}
      <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 bg-slate-50/60 flex items-center gap-1.5">
          {(
            [
              { id: 'all', label: `ทั้งหมด (${questions.length})` },
              { id: 'essay', label: 'อัตนัย' },
              { id: 'mcq', label: 'ปรนัย' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                typeFilter === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <ul className="max-h-[400px] lg:max-h-[680px] overflow-y-auto divide-y divide-slate-100">
          {filteredQuestions.map((q, index) => {
            const selected = q.id === activeQuestion.id;
            const savedScore = studyState.quizScores[q.id];
            return (
              <li key={q.id}>
                <button
                  type="button"
                  onClick={() => setActiveId(q.id)}
                  className={`w-full text-left p-3.5 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-indigo-50/80 border-l-4 border-l-indigo-600'
                      : 'hover:bg-slate-50 border-l-4 border-l-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                        q.type === 'essay'
                          ? 'bg-purple-50 text-purple-800 border-purple-200'
                          : 'bg-sky-50 text-sky-800 border-sky-200'
                      }`}
                    >
                      {q.type === 'essay' ? 'อัตนัย' : 'ปรนัย'} • ข้อ {index + 1}
                    </span>
                    {typeof savedScore === 'number' && (
                      <span
                        className={`text-[11px] font-bold ${
                          savedScore >= 80
                            ? 'text-emerald-700'
                            : savedScore >= 60
                              ? 'text-amber-700'
                              : 'text-rose-700'
                        }`}
                      >
                        {savedScore}%
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 text-xs font-semibold text-slate-900 line-clamp-2">
                    {q.title}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* Right Question Workspace */}
      <div className="lg:col-span-8 space-y-4">
        <article className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-5">
          {/* Prompt Header */}
          <div className="space-y-2 border-b border-slate-100 pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-2.5 py-0.5 rounded-lg text-xs font-bold border ${
                  activeQuestion.type === 'essay'
                    ? 'bg-purple-50 text-purple-800 border-purple-200'
                    : 'bg-sky-50 text-sky-800 border-sky-200'
                }`}
              >
                {activeQuestion.type === 'essay'
                  ? 'ข้อสอบอัตนัย (Essay)'
                  : 'ข้อสอบปรนัย (MCQ)'}
              </span>
              {activeQuestion.relatedProvisions.map((code) => (
                <span
                  key={code}
                  className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700"
                >
                  {code}
                </span>
              ))}
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              {activeQuestion.title}
            </h3>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 font-legal text-[15px] sm:text-base leading-relaxed text-slate-800 whitespace-pre-line">
              {activeQuestion.prompt}
            </div>
          </div>

          {/* ESSAY MODE */}
          {activeQuestion.type === 'essay' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <label
                  htmlFor={`essay-input-${activeQuestion.id}`}
                  className="text-xs font-bold text-slate-800 block"
                >
                  พิมพ์คำตอบของคุณ (วางหลักกฎหมาย + วินิจฉัยปรับบท + สรุป)
                </label>
                <textarea
                  id={`essay-input-${activeQuestion.id}`}
                  rows={7}
                  value={essayAnswer}
                  onChange={(e) => setEssayAnswer(e.target.value)}
                  placeholder="พิมพ์คำตอบที่ต้องการให้ตรวจที่นี่ (รองรับเลขไทยและเลขฮินดูอารบิก เช่น ม.๑๕๘ หรือ มาตรา 158)..."
                  className="w-full p-4 rounded-2xl border border-slate-300 font-legal text-base leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleGradeOffline}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <ClipboardCheck className="w-4 h-4" />
                  <span>ตรวจคำตอบทันที (Offline Rubric)</span>
                </button>

                <button
                  type="button"
                  onClick={handleGradeWithAi}
                  disabled={aiLoading}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  {aiLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Bot className="w-4 h-4" />
                  )}
                  <span>🤖 ตรวจเชิงลึกด้วย AI (Gemini)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowModelAnswer((prev) => !prev)}
                  className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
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
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 text-xs text-amber-950">
                    <KeyRound className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold">
                        ยังไม่ได้ตั้งค่า Gemini API Key
                      </div>
                      <p className="mt-0.5 text-amber-900/90">
                        เพิ่มคีย์ของคุณในหน้าตั้งค่า (เก็บเฉพาะในเครื่องของคุณ)
                        เพื่อเปิดใช้งานการตรวจเชิงลึกด้วย Gemini 2.5 Flash
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    ไปตั้งค่า API Key
                  </button>
                </div>
              )}

              {aiError && (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-900">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>{aiError}</div>
                </div>
              )}

              {/* Offline Rubric Results */}
              {offlineResult && (
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-500 font-medium">
                        ผลตรวจตามเกณฑ์ Offline Rubric
                      </div>
                      <div className="text-2xl font-bold text-slate-900">
                        {offlineResult.scorePercent}%{' '}
                        <span className="text-sm font-normal text-slate-500">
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
                        className={`p-3.5 rounded-xl border transition-colors ${
                          item.matched
                            ? 'bg-emerald-50/70 border-emerald-200'
                            : 'bg-rose-50/60 border-rose-200'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-start gap-2">
                            {item.matched ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            ) : (
                              <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                            )}
                            <div>
                              <div className="text-xs font-bold text-slate-900">
                                {item.point.label} ({item.point.weight} คะแนน)
                                {item.overridden && (
                                  <span className="ml-2 px-1.5 py-0.5 rounded bg-white text-[10px] font-semibold text-indigo-700 border border-indigo-200">
                                    Self-Check Override
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-xs text-slate-700 font-legal">
                                {item.point.explanation}
                              </p>
                              {item.matchedKeywords.length > 0 && (
                                <div className="mt-1.5 flex flex-wrap gap-1">
                                  {item.matchedKeywords.map((kw) => (
                                    <span
                                      key={kw}
                                      className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-800"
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
                              className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-[11px] font-medium text-slate-700 cursor-pointer"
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
                <div className="p-5 rounded-2xl bg-indigo-50/60 border border-indigo-200 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-indigo-950">
                      <Sparkles className="w-4 h-4 text-indigo-600" />
                      <span>ผลตรวจเชิงลึกโดย AI (Gemini)</span>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-indigo-600 text-white text-xs font-bold">
                      คะแนนรวม {aiResult.totalScore}/100
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 text-center">
                    <div className="p-2.5 rounded-xl bg-white border border-indigo-100">
                      <div className="text-[11px] text-slate-500">
                        หลักกฎหมาย
                      </div>
                      <div className="text-base font-bold text-indigo-900">
                        {aiResult.lawPrincipleScore}/40
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-indigo-100">
                      <div className="text-[11px] text-slate-500">
                        การปรับบท
                      </div>
                      <div className="text-base font-bold text-indigo-900">
                        {aiResult.applicationScore}/40
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-indigo-100">
                      <div className="text-[11px] text-slate-500">
                        สรุปฟันธง
                      </div>
                      <div className="text-base font-bold text-indigo-900">
                        {aiResult.conclusionScore}/20
                      </div>
                    </div>
                  </div>

                  {aiResult.feedback && (
                    <p className="text-xs sm:text-sm font-legal text-slate-800 leading-relaxed bg-white p-3.5 rounded-xl border border-indigo-100">
                      {aiResult.feedback}
                    </p>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {aiResult.strengths.length > 0 && (
                      <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1.5">
                        <div className="text-xs font-bold text-emerald-900">
                          จุดแข็งที่ทำได้ดี
                        </div>
                        <ul className="list-disc list-inside text-xs text-emerald-900 space-y-1 font-legal">
                          {aiResult.strengths.map((s, idx) => (
                            <li key={idx}>{s}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {aiResult.missingPoints.length > 0 && (
                      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
                        <div className="text-xs font-bold text-amber-900">
                          ประเด็นที่ควรเติม
                        </div>
                        <ul className="list-disc list-inside text-xs text-amber-900 space-y-1 font-legal">
                          {aiResult.missingPoints.map((m, idx) => (
                            <li key={idx}>{m}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {aiResult.improvedSample && (
                    <div className="p-3.5 rounded-xl bg-white border border-indigo-100 space-y-1">
                      <div className="text-xs font-bold text-indigo-900">
                        แนวทางเรียบเรียงคำตอบใหม่ให้ได้คะแนนเต็ม
                      </div>
                      <p className="text-xs sm:text-sm font-legal text-slate-800 leading-relaxed whitespace-pre-line">
                        {aiResult.improvedSample}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Collapsible Model Answer */}
              {showModelAnswer && (
                <div className="p-5 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-2">
                  <div className="text-xs font-bold text-amber-950">
                    ธงคำตอบมาตรฐาน (Model Answer)
                  </div>
                  <p className="font-legal text-sm sm:text-base leading-relaxed text-slate-800 whitespace-pre-line">
                    {activeQuestion.modelAnswer}
                  </p>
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
                    'bg-white border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 text-slate-800';
                  if (mcqResult) {
                    if (isCorrectChoice) {
                      cardStyle =
                        'bg-emerald-50 border-emerald-400 text-emerald-950 ring-1 ring-emerald-300';
                    } else if (isWrongChosen) {
                      cardStyle =
                        'bg-rose-50 border-rose-400 text-rose-950 ring-1 ring-rose-300';
                    } else {
                      cardStyle = 'bg-slate-50 border-slate-200 text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectMcq(idx)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all flex items-start gap-3 cursor-pointer ${cardStyle}`}
                    >
                      <span className="w-7 h-7 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-xs font-bold shrink-0">
                        {CHOICE_PREFIXES[idx] ?? idx + 1}
                      </span>
                      <span className="font-legal text-sm sm:text-base leading-relaxed flex-1">
                        {choice}
                      </span>
                      {mcqResult && isCorrectChoice && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      )}
                      {mcqResult && isWrongChosen && (
                        <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>

              {mcqResult && (
                <div
                  className={`p-5 rounded-2xl border space-y-2 ${
                    mcqResult.isCorrect
                      ? 'bg-emerald-50/70 border-emerald-200'
                      : 'bg-rose-50/70 border-rose-200'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-bold">
                    {mcqResult.isCorrect ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span className="text-emerald-900">ถูกต้อง!</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4 text-rose-600" />
                        <span className="text-rose-900">
                          ยังไม่ถูก — คำตอบที่ถูกคือข้อ{' '}
                          {CHOICE_PREFIXES[mcqResult.correctIndex] ??
                            mcqResult.correctIndex + 1}
                        </span>
                      </>
                    )}
                  </div>
                  <p className="font-legal text-sm leading-relaxed text-slate-800 whitespace-pre-line">
                    {mcqResult.explanation}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 pt-2 border-t border-slate-100">
            <FileText className="w-3.5 h-3.5" />
            <span>แหล่งข้อมูลต้นทาง: {activeQuestion.sourceFile}</span>
          </div>
        </article>
      </div>
    </div>
  );
}
