import { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bot,
  CheckCircle2,
  KeyRound,
  Loader2,
  Scale,
  SearchCheck,
  XCircle,
} from 'lucide-react';
import type { LegalProvision, PracticeQuestion } from '../types/study';
import {
  buildAnnotatedPromptSegments,
  evaluateStatuteSpottingOffline,
  evaluateStatuteSpottingWithGemini,
  type StatuteSpottingResult,
} from '../utils/statuteSpotter';

interface StatuteSpottingPanelProps {
  question: PracticeQuestion;
  provisions: LegalProvision[];
  geminiApiKey: string;
  onSaveScore: (questionId: string, scorePercent: number) => void;
  onOpenSettings: () => void;
}

export function StatuteSpottingPanel({
  question,
  provisions,
  geminiApiKey,
  onSaveScore,
  onOpenSettings,
}: StatuteSpottingPanelProps) {
  const [statuteInput, setStatuteInput] = useState('');
  const [result, setResult] = useState<StatuteSpottingResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [missingKeyPrompt, setMissingKeyPrompt] = useState(false);

  useEffect(() => {
    setStatuteInput('');
    setResult(null);
    setAiLoading(false);
    setAiError(null);
    setMissingKeyPrompt(false);
  }, [question.id]);

  const handleCheckOffline = () => {
    setAiError(null);
    setMissingKeyPrompt(false);
    const res = evaluateStatuteSpottingOffline(
      statuteInput,
      question,
      provisions,
    );
    setResult(res);
    if (res.matched.length + res.missed.length > 0) {
      onSaveScore(question.id, res.completenessPercent);
    }
  };

  const handleCheckWithAi = async () => {
    setAiError(null);
    setMissingKeyPrompt(false);
    if (!geminiApiKey.trim()) {
      setMissingKeyPrompt(true);
      return;
    }
    setAiLoading(true);
    try {
      const res = await evaluateStatuteSpottingWithGemini(
        statuteInput,
        question,
        provisions,
        geminiApiKey,
      );
      setResult(res);
      if (res.matched.length + res.missed.length > 0) {
        onSaveScore(question.id, res.completenessPercent);
      }
    } catch (error) {
      setAiError(error instanceof Error ? error.message : String(error));
    } finally {
      setAiLoading(false);
    }
  };

  const annotatedSegments = result
    ? buildAnnotatedPromptSegments(question.prompt, result)
    : null;

  return (
    <div className="space-y-4">
      <div className="p-4 bg-[var(--bg-tray)] border border-[var(--border-medium)] space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-0.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--signal-text)]">
              <Scale className="w-4 h-4 text-[var(--accent-brass)]" />
              <span>โหมดจับมาตราจากโจทย์ตุ๊กตา (Statute Spotting)</span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              พิมพ์เฉพาะเลขมาตราที่คุณคิดว่าเกี่ยวข้องกับโจทย์ด้านบน ระบบจะตรวจว่าครบและถูกต้องหรือไม่ พร้อมชี้ให้เห็นว่าท่อนไหนของโจทย์เข้ากับมาตรานั้นๆ
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <input
            type="text"
            value={statuteInput}
            onChange={(e) => setStatuteInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleCheckOffline();
              }
            }}
            placeholder="พิมพ์เลขมาตราคั่นด้วยเว้นวรรคหรือลูกน้ำ เช่น ม.158(5), 163, 164 หรือ 420 425 438..."
            aria-label="พิมพ์เลขมาตราที่คิดว่าอยู่ในโจทย์"
            className="w-full px-3.5 py-2.5 bg-[var(--bg-input)] border border-[var(--border-medium)] text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-sans"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCheckOffline}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--text-primary)] hover:opacity-90 text-[var(--bg-card)] text-xs sm:text-sm font-bold border border-[var(--border-strong)] cursor-pointer"
            >
              <SearchCheck className="w-4 h-4" />
              <span>ตรวจมาตรา & ชี้ท่อนในโจทย์ (ทันที)</span>
            </button>

            <button
              type="button"
              onClick={handleCheckWithAi}
              disabled={aiLoading}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--signal-primary)] hover:bg-[var(--signal-hover)] disabled:opacity-60 text-[var(--text-inverse)] text-xs sm:text-sm font-bold border border-[var(--border-strong)] cursor-pointer"
            >
              {aiLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Bot className="w-4 h-4" />
              )}
              <span>วิเคราะห์ทุกท่อนเชิงลึก (AI)</span>
            </button>
          </div>
        </div>
      </div>

      {missingKeyPrompt && (
        <div className="p-4 bg-amber-500/12 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2 text-xs text-amber-950 dark:text-amber-100">
            <KeyRound className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">ยังไม่ได้ตั้งค่า Gemini API Key</div>
              <p className="opacity-90">
                สามารถกด "ตรวจมาตรา & ชี้ท่อนในโจทย์ (ทันที)" แบบออฟไลน์ได้เลย หรือใส่ API Key ในหน้าตั้งค่าเพื่อใช้ AI ชี้ท่อนเชิงลึก
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            ตั้งค่า API Key
          </button>
        </div>
      )}

      {aiError && (
        <div className="p-3.5 bg-rose-500/12 border border-rose-500/30 flex items-start gap-2 text-xs text-rose-900 dark:text-rose-200">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>{aiError}</div>
        </div>
      )}

      {result && (
        <div className="space-y-4">
          {/* Summary Banner */}
          <div
            className={`p-4 border-2 space-y-2 ${
              result.isComplete
                ? 'bg-emerald-500/10 border-emerald-500/45'
                : result.completenessPercent >= 60
                  ? 'bg-amber-500/10 border-amber-500/45'
                  : 'bg-rose-500/10 border-rose-500/45'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {result.isComplete ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                )}
                <span className="font-editorial text-lg font-bold text-[var(--text-primary)]">
                  ความครบถ้วน {result.completenessPercent}% (ถูก {result.matched.length}/
                  {result.matched.length + result.missed.length} มาตรา)
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] font-bold">
                <span className="px-2 py-0.5 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border border-emerald-500/30">
                  ถูก {result.matched.length}
                </span>
                <span className="px-2 py-0.5 bg-rose-500/15 text-rose-800 dark:text-rose-200 border border-rose-500/30">
                  ขาด {result.missed.length}
                </span>
                <span className="px-2 py-0.5 bg-amber-500/15 text-amber-900 dark:text-amber-200 border border-amber-500/30">
                  เกิน/ไม่เข้า {result.extra.length}
                </span>
              </div>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {result.summaryFeedback}
            </p>
          </div>

          {/* Annotated Prompt Fact-to-Statute Map */}
          {annotatedSegments &&
            annotatedSegments.some((seg) => seg.status !== 'plain') && (
              <div className="p-4 bg-[var(--bg-card)] border border-[var(--border-strong)] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--accent-brass-text)]">
                    แผนที่โจทย์เข้าข้อกฎหมาย (ชี้ท่อนที่เข้าแต่ละมาตรา)
                  </span>
                  <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 bg-emerald-500/30 border border-emerald-600 inline-block" />
                      <span>จับมาตราได้แล้ว</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 bg-rose-500/30 border border-rose-600 inline-block" />
                      <span>ท่อนที่ยังขาดมาตรา</span>
                    </span>
                  </div>
                </div>
                <div className="font-legal text-[15px] leading-[1.95] text-[var(--text-primary)] whitespace-pre-line">
                  {annotatedSegments.map((seg, idx) => {
                    if (seg.status === 'plain') {
                      return <span key={idx}>{seg.text}</span>;
                    }
                    const isMatched = seg.status === 'matched';
                    return (
                      <span key={idx} className="inline">
                        <mark
                          title={seg.badges?.map((b) => `${b.code}: ${b.reason}`).join('\n')}
                          className={`px-1 py-0.5 rounded-[2px] border-b-2 ${
                            isMatched
                              ? 'bg-emerald-500/18 text-[var(--text-primary)] border-emerald-600 dark:border-emerald-400'
                              : 'bg-rose-500/18 text-[var(--text-primary)] border-rose-600 dark:border-rose-400'
                          }`}
                        >
                          {seg.text}
                        </mark>
                        {seg.badges?.map((badge) => (
                          <span
                            key={badge.code}
                            title={badge.reason}
                            className={`inline-block mx-0.5 px-1.5 py-0.25 align-baseline font-mono text-[10px] font-bold border ${
                              badge.status === 'matched'
                                ? 'bg-emerald-600 text-white border-emerald-700'
                                : 'bg-rose-600 text-white border-rose-700'
                            }`}
                          >
                            {badge.code}
                          </span>
                        ))}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

          {/* Matched Statutes */}
          {result.matched.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>มาตราที่จับได้ถูกต้อง ({result.matched.length})</span>
              </h4>
              <div className="space-y-2">
                {result.matched.map((item, i) => (
                  <div
                    key={`${item.code}-${i}`}
                    className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 space-y-1.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-bold text-emerald-800 dark:text-emerald-200">
                        {item.code}
                      </span>
                      {item.matchedUserInput && (
                        <span className="font-mono text-[10px] text-[var(--text-muted)]">
                          คุณพิมพ์: {item.matchedUserInput}
                        </span>
                      )}
                    </div>
                    <div className="p-2 bg-[var(--bg-card)] border-l-2 border-emerald-500 font-legal text-[13px] text-[var(--text-primary)]">
                      ท่อนในโจทย์: &ldquo;{item.factQuote}&rdquo;
                    </div>
                    <p className="text-[var(--text-secondary)] leading-relaxed">
                      {item.reason}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Missed Statutes */}
          {result.missed.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                <XCircle className="w-4 h-4" />
                <span>มาตราที่ยังขาด (ต้องปรับบทในโจทย์นี้: {result.missed.length})</span>
              </h4>
              <div className="space-y-2">
                {result.missed.map((item, i) => (
                  <div
                    key={`${item.code}-${i}`}
                    className="p-3.5 bg-rose-500/10 border border-rose-500/30 space-y-1.5 text-xs"
                  >
                    <div className="font-mono font-bold text-rose-800 dark:text-rose-200">
                      {item.code}
                    </div>
                    <div className="p-2 bg-[var(--bg-card)] border-l-2 border-rose-500 font-legal text-[13px] text-[var(--text-primary)]">
                      ท่อนในโจทย์ที่เข้ามาตรานี้: &ldquo;{item.factQuote}&rdquo;
                    </div>
                    <p className="text-[var(--text-secondary)] leading-relaxed">
                      {item.reason}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Extra / Trap Statutes */}
          {result.extra.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                <span>มาตราที่เกิน / ไม่เข้ากับโจทย์ข้อนี้ ({result.extra.length})</span>
              </h4>
              <div className="space-y-2">
                {result.extra.map((item, i) => (
                  <div
                    key={`${item.userInput}-${i}`}
                    className="p-3 bg-amber-500/10 border border-amber-500/30 space-y-1 text-xs"
                  >
                    <div className="font-mono font-bold text-amber-900 dark:text-amber-200">
                      {item.userInput}
                    </div>
                    <p className="text-[var(--text-secondary)]">{item.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
