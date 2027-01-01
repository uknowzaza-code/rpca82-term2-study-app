import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  BookOpen,
  Check,
  CheckSquare,
  ClipboardCheck,
  Clock,
  Compass,
  FileText,
  Flame,
  GitBranch,
  Layers,
  ListChecks,
  Sparkles,
  Target,
} from 'lucide-react';
import { useThaiTts, type TtsPlaylistItem } from '../hooks/useThaiTts';
import type {
  LegalProvision,
  Po82HotTopic,
  SubjectData,
  TopicConfidence,
} from '../types/study';
import { normalizeThaiLegalText } from '../utils/thaiText';
import { RubberTabs } from './MotionPrimitives';
import { SubjectMindMap } from './SubjectMindMap';
import { TtsPlayerBar } from './TtsPlayerBar';
import { getSubjectTerminology, type SubjectTabId } from './subjectTheme';

interface SummaryStudioProps {
  subject: SubjectData;
  selectedItemId?: string;
  masteredIds?: string[];
  topicConfidence?: Record<string, TopicConfidence>;
  onToggleMastered?: (id: string) => void;
  onSetTopicConfidence?: (sectionId: string, level: TopicConfidence) => void;
  onJumpToTab: (tab: SubjectTabId, itemId?: string) => void;
}

const CONFIDENCE_LEVELS: Array<{
  id: TopicConfidence;
  label: string;
  activeClass: string;
}> = [
  {
    id: 'unknown',
    label: 'ยังไม่เข้าใจ',
    activeClass:
      'bg-rose-500/15 border-rose-500/35 text-rose-700 dark:text-rose-300',
  },
  {
    id: 'learning',
    label: 'พอเข้าใจ',
    activeClass:
      'bg-amber-500/15 border-amber-500/35 text-amber-800 dark:text-amber-300',
  },
  {
    id: 'teachable',
    label: 'อธิบายต่อได้',
    activeClass:
      'bg-emerald-500/15 border-emerald-500/35 text-emerald-700 dark:text-emerald-300',
  },
];

type SummaryMode = 'concept' | 'mindmap' | 'po82';
type Po82FreqFilter = 'all' | 'high' | 'medium';

const FORMAT_LABELS: Record<Po82HotTopic['examFormat'], string> = {
  essay: 'อัตนัย',
  mcq: 'ปรนัย',
  both: 'อัตนัย + ปรนัย',
};

function loadChecklist(subjectId: string): number[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return [];
    }
    const raw = window.localStorage.getItem(`rpca82-checklist-${subjectId}`);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((v): v is number => typeof v === 'number')
      : [];
  } catch {
    return [];
  }
}

function saveChecklist(subjectId: string, indices: number[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(
      `rpca82-checklist-${subjectId}`,
      JSON.stringify(indices),
    );
  } catch {
    // Ignore storage write errors in restricted contexts.
  }
}

function findMatchingProvision(
  codeRef: string,
  provisions: LegalProvision[],
): LegalProvision | undefined {
  const normRef = normalizeThaiLegalText(codeRef);
  if (!normRef) {
    return undefined;
  }
  return provisions.find((p) => {
    const normCode = normalizeThaiLegalText(p.code);
    const normTitle = normalizeThaiLegalText(p.title);
    return (
      normCode === normRef ||
      normCode.includes(normRef) ||
      normRef.includes(normCode) ||
      normTitle.includes(normRef)
    );
  });
}

export function SummaryStudio({
  subject,
  selectedItemId,
  masteredIds = [],
  topicConfidence = {},
  onToggleMastered,
  onSetTopicConfidence,
  onJumpToTab,
}: SummaryStudioProps) {
  const concept = subject.conceptSummary;
  const po82 = subject.po82Guide;
  const tts = useThaiTts();

  const summaryTtsItems: TtsPlaylistItem[] = useMemo(() => {
    if (!concept) return [];
    return [
      {
        id: `${subject.id}-overview`,
        label: `ภาพรวมวิชา ${subject.shortName}`,
        text: `${concept.overview}\nกรอบคิดหลัก: ${concept.mentalModel}`,
      },
      ...concept.sections.map((sec, idx) => ({
        id: sec.id,
        label: `หัวข้อที่ ${idx + 1}: ${sec.title}`,
        text: `${sec.summary}\n${sec.keyPoints.join('\n')}`,
      })),
    ];
  }, [concept, subject.id, subject.shortName]);
  const terms = getSubjectTerminology(subject);

  const isPo82Target = useMemo(() => {
    if (!selectedItemId) {
      return false;
    }
    if (selectedItemId === 'po82') {
      return true;
    }
    return Boolean(po82?.hotTopics.some((t) => t.id === selectedItemId));
  }, [selectedItemId, po82]);

  const [mode, setMode] = useState<SummaryMode>(() =>
    selectedItemId === 'mindmap'
      ? 'mindmap'
      : isPo82Target
        ? 'po82'
        : 'concept',
  );
  const [freqFilter, setFreqFilter] = useState<Po82FreqFilter>('all');
  const [checkedIndices, setCheckedIndices] = useState<number[]>(() =>
    loadChecklist(subject.id),
  );

  useEffect(() => {
    setCheckedIndices(loadChecklist(subject.id));
    setFreqFilter('all');
  }, [subject.id]);

  useEffect(() => {
    if (selectedItemId === 'mindmap') {
      setMode('mindmap');
    } else if (isPo82Target) {
      setMode('po82');
    } else if (
      selectedItemId &&
      concept?.sections.some((s) => s.id === selectedItemId)
    ) {
      setMode('concept');
    }
  }, [isPo82Target, selectedItemId, concept]);

  const po82Questions = useMemo(
    () => subject.questions.filter((q) => q.examTag === 'po82'),
    [subject.questions],
  );

  const filteredHotTopics = useMemo(() => {
    if (!po82) {
      return [];
    }
    if (freqFilter === 'all') {
      return po82.hotTopics;
    }
    return po82.hotTopics.filter((t) => t.frequency === freqFilter);
  }, [po82, freqFilter]);

  const toggleChecklistItem = (idx: number) => {
    setCheckedIndices((prev) => {
      const exists = prev.includes(idx);
      const next = exists ? prev.filter((i) => i !== idx) : [...prev, idx];
      saveChecklist(subject.id, next);
      return next;
    });
  };

  const resetChecklist = () => {
    setCheckedIndices([]);
    saveChecklist(subject.id, []);
  };

  const jumpToProvision = (ref: string) => {
    const matched = findMatchingProvision(ref, subject.provisions);
    onJumpToTab('statutes', matched?.id);
  };

  const subTabs = useMemo(
    () => [
      {
        id: 'concept' as const,
        label: 'สรุปเพื่อความเข้าใจ',
        icon: BookOpen,
        count: concept?.sections.length,
      },
      {
        id: 'mindmap' as const,
        label: 'แผนผัง Mind Map',
        icon: GitBranch,
        count: subject.provisions.length,
      },
      {
        id: 'po82' as const,
        label: 'เจาะโผข้อสอบ 82',
        icon: Target,
        count: po82?.hotTopics.length,
      },
    ],
    [concept?.sections.length, subject.provisions.length, po82?.hotTopics.length],
  );

  const totalChecklist = concept?.quickChecklist.length ?? 0;
  const doneChecklist = checkedIndices.filter((i) => i < totalChecklist).length;

  return (
    <div className="space-y-5">
      {/* Sub-mode switcher + Quick jump strip */}
      <div className="surface-panel p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <RubberTabs
          tabs={subTabs}
          activeTab={mode}
          onChange={setMode}
          ariaLabel="สลับระหว่างสรุปเพื่อความเข้าใจและเจาะโผข้อสอบ 82"
          size="sm"
        />

        <div className="flex flex-wrap items-center gap-2">
          {concept && mode === 'concept' && (
            <span className="tnum inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[var(--bg-tray)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
              <Clock className="w-3.5 h-3.5 text-[var(--signal-primary)]" />
              <span>อ่านจบใน ~{concept.readingTimeMinutes} นาที</span>
            </span>
          )}
          <button
            type="button"
            onClick={() => onJumpToTab('statutes')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--r-tile)] text-xs font-medium bg-[var(--bg-tray)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-subtle)] transition-colors cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            <span>{terms.hasStatutes ? 'เปิดดูตัวบท' : 'เปิดดูหลักสำคัญ'}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onJumpToTab('practice', po82Questions[0]?.id ?? subject.questions[0]?.id)
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--r-tile)] text-xs font-medium bg-[var(--signal-subtle)] hover:opacity-90 text-[var(--signal-text)] border border-[var(--border-subtle)] transition-opacity cursor-pointer"
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>
              ฝึกทำโจทย์{po82Questions.length > 0 ? ` (โผ 82: ${po82Questions.length})` : ''}
            </span>
          </button>
        </div>
      </div>

      {/* MODE 2: INTERACTIVE MIND MAP */}
      {mode === 'mindmap' && (
        <SubjectMindMap
          subject={subject}
          masteredIds={masteredIds}
          onToggleMastered={onToggleMastered}
          onJumpToTab={onJumpToTab}
        />
      )}

      {/* MODE 1: CONCEPT SUMMARY */}
      {mode === 'concept' && (
        <>
          {!concept ? (
            <div className="surface-card p-8 text-center space-y-3">
              <BookOpen className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
              <p className="text-sm font-medium text-[var(--text-primary)]">
                กำลังจัดทำสรุปเชิงลึกสำหรับวิชา {subject.shortName}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                {terms.hasStatutes
                  ? 'สามารถอ่านตัวบทและฝึกทำโจทย์ได้ทันทีจากแท็บด้านบน'
                  : 'สามารถอ่านหลักสำคัญและฝึกทำโจทย์ได้ทันทีจากแท็บด้านบน'}
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Overview & Mental Model Card */}
              <section className="surface-card p-5 sm:p-7 space-y-5">
                <div className="max-w-3xl space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--signal-subtle)] text-[var(--signal-text)]">
                      ภาพรวมบทเรียน
                    </span>
                    <span className="tnum text-xs text-[var(--text-muted)]">
                      {concept.sections.length} หัวข้อหลัก • {concept.readingTimeMinutes} นาที
                    </span>
                  </div>
                  <p className="font-legal text-base sm:text-[17px] text-[var(--text-primary)]">
                    {concept.overview}
                  </p>
                </div>

                {/* Mental Model Highlight */}
                <div className="max-w-3xl rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] p-4 sm:p-5 flex items-start gap-3">
                  <div className="p-2 rounded-[var(--r-tile)] bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--signal-primary)] shrink-0">
                    <Compass className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      แก่นความคิดหลัก (Mental Model): มองภาพใหญ่ก่อนลงรายละเอียด
                    </div>
                    <p className="font-legal text-sm sm:text-[15px] text-[var(--text-secondary)]">
                      {concept.mentalModel}
                    </p>
                  </div>
                </div>
              </section>

              {/* Calm Reading Column: Concept Sections */}
              <div className="max-w-3xl space-y-5">
                {concept.sections.map((section, idx) => {
                  const isFocused = selectedItemId === section.id;
                  return (
                    <article
                      key={section.id}
                      id={`concept-${section.id}`}
                      className={`surface-card p-5 sm:p-7 space-y-4 transition-shadow ${
                        isFocused
                          ? 'ring-2 ring-[var(--signal-primary)]'
                          : ''
                      }`}
                    >
                      {/* Section Header */}
                      <div className="flex items-start gap-3">
                        <span className="tnum w-8 h-8 rounded-[var(--r-tile)] bg-[var(--signal-subtle)] text-[var(--signal-text)] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                            <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                              {section.title}
                            </h3>
                            {onSetTopicConfidence && (
                              <div
                                className="inline-flex items-center gap-1 p-1 rounded-[var(--r-tile)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] shrink-0 self-start"
                                role="group"
                                aria-label="ประเมินความเข้าใจหัวข้อนี้"
                              >
                                {CONFIDENCE_LEVELS.map((opt) => {
                                  const isActive =
                                    topicConfidence[section.id] === opt.id;
                                  return (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      onClick={() =>
                                        onSetTopicConfidence(section.id, opt.id)
                                      }
                                      aria-pressed={isActive}
                                      className={`px-2 py-0.5 rounded-[var(--r-sm)] text-[11px] font-semibold border transition-colors cursor-pointer ${
                                        isActive
                                          ? opt.activeClass
                                          : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                      }`}
                                    >
                                      {opt.label}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                          <p className="font-legal text-[15px] sm:text-base text-[var(--text-secondary)]">
                            {section.summary}
                          </p>
                          {topicConfidence[section.id] === 'unknown' && (
                            <div className="pt-1">
                              <button
                                type="button"
                                onClick={() => onJumpToTab('statutes')}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:underline cursor-pointer"
                              >
                                <span>
                                  {terms.hasStatutes
                                    ? 'กลับไปทบทวนตัวบทที่เกี่ยวข้อง'
                                    : 'กลับไปทบทวนหลักสำคัญที่เกี่ยวข้อง'}
                                </span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Key Points */}
                      {section.keyPoints.length > 0 && (
                        <div className="rounded-[var(--r-panel)] bg-[var(--bg-tray)]/70 border border-[var(--border-subtle)] p-4 space-y-2">
                          <div className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-[var(--signal-primary)]" />
                            <span>ประเด็นสำคัญที่ต้องเข้าใจ</span>
                          </div>
                          <ul className="space-y-2">
                            {section.keyPoints.map((pt, pIdx) => (
                              <li
                                key={pIdx}
                                className="flex items-start gap-2.5 font-legal text-sm sm:text-[15px] text-[var(--text-primary)]"
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--signal-primary)] shrink-0 mt-2.5" />
                                <span>{pt}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Flow Steps Diagram */}
                      {section.flowSteps && section.flowSteps.length > 0 && (
                        <div className="space-y-2.5 pt-1">
                          <div className="text-xs font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5 text-[var(--signal-primary)]" />
                            <span>ลำดับขั้นตอน / กลไกการทำงาน</span>
                          </div>
                          <div className="space-y-2">
                            {section.flowSteps.map((step, sIdx) => (
                              <div key={sIdx} className="space-y-2">
                                <div className="flex items-start gap-3 p-3.5 rounded-[var(--r-tile)] bg-[var(--bg-card)] border border-[var(--border-medium)]">
                                  <span className="tnum w-6 h-6 rounded-full bg-[var(--signal-primary)] text-[var(--text-inverse)] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                                    {sIdx + 1}
                                  </span>
                                  <div className="min-w-0 flex-1 space-y-0.5">
                                    <div className="text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
                                      {step.label}
                                    </div>
                                    <p className="font-legal text-xs sm:text-sm text-[var(--text-secondary)]">
                                      {step.detail}
                                    </p>
                                  </div>
                                </div>
                                {sIdx < section.flowSteps!.length - 1 && (
                                  <div className="flex justify-center text-[var(--text-muted)]">
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Exam Traps Callout */}
                      {section.examTraps && section.examTraps.length > 0 && (
                        <div className="rounded-[var(--r-panel)] bg-amber-50/80 dark:bg-amber-950/25 border border-amber-300/70 dark:border-amber-700/50 p-4 space-y-2">
                          <div className="text-xs font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                            <span>จุดหลอก / ข้อควรระวังในห้องสอบ</span>
                          </div>
                          <ul className="space-y-1.5">
                            {section.examTraps.map((trap, tIdx) => (
                              <li
                                key={tIdx}
                                className="flex items-start gap-2 font-legal text-xs sm:text-sm text-amber-950 dark:text-amber-100"
                              >
                                <span className="font-sans font-bold text-amber-600 dark:text-amber-400">
                                  •
                                </span>
                                <span>{trap}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Related Provisions Jump Chips */}
                      {section.relatedProvisions &&
                        section.relatedProvisions.length > 0 && (
                          <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-medium text-[var(--text-muted)] mr-1">
                              {terms.hasStatutes ? 'อ้างอิงตัวบท:' : 'หัวข้อที่เกี่ยวข้อง:'}
                            </span>
                            {section.relatedProvisions.map((ref) => (
                              <button
                                key={ref}
                                type="button"
                                onClick={() => jumpToProvision(ref)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--r-sm)] text-[11px] font-medium bg-[var(--bg-tray)] hover:bg-[var(--signal-subtle)] text-[var(--text-secondary)] hover:text-[var(--signal-text)] border border-[var(--border-subtle)] transition-colors cursor-pointer"
                              >
                                <span>{ref}</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            ))}
                          </div>
                        )}
                    </article>
                  );
                })}
              </div>

              {/* Comparison Tables */}
              {concept.comparisons && concept.comparisons.length > 0 && (
                <div className="max-w-4xl space-y-4">
                  {concept.comparisons.map((table, tIdx) => (
                    <section
                      key={tIdx}
                      className="surface-card p-5 sm:p-6 space-y-3 overflow-hidden"
                    >
                      <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                        {table.title}
                      </h3>
                      <div className="overflow-x-auto rounded-[var(--r-panel)] border border-[var(--border-subtle)]">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-[var(--bg-tray)] border-b border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)]">
                              <th className="py-3 px-4 w-1/4">ประเด็นเทียบ</th>
                              <th className="py-3 px-4 w-[37.5%]">
                                {table.leftHeader}
                              </th>
                              <th className="py-3 px-4 w-[37.5%]">
                                {table.rightHeader}
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--border-subtle)] font-legal text-xs sm:text-sm">
                            {table.rows.map((row, rIdx) => (
                              <tr
                                key={rIdx}
                                className="hover:bg-[var(--bg-hover)] transition-colors"
                              >
                                <td className="py-3 px-4 font-sans font-semibold text-[var(--text-primary)] align-top">
                                  {row.topic}
                                </td>
                                <td className="py-3 px-4 text-[var(--text-secondary)] align-top">
                                  {row.left}
                                </td>
                                <td className="py-3 px-4 text-[var(--text-secondary)] align-top">
                                  {row.right}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  ))}
                </div>
              )}

              {/* Interactive Pre-Exam Checklist */}
              {concept.quickChecklist.length > 0 && (
                <section className="max-w-3xl surface-card p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckSquare className="w-4 h-4 text-[var(--signal-primary)]" />
                      <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                        เช็กลิสต์ก่อนเข้าห้องสอบ
                      </h3>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="tnum text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--bg-tray)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                        {doneChecklist}/{totalChecklist} พร้อมสอบ
                      </span>
                      {doneChecklist > 0 && (
                        <button
                          type="button"
                          onClick={resetChecklist}
                          className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] underline cursor-pointer"
                        >
                          ล้างเช็ก
                        </button>
                      )}
                    </div>
                  </div>

                  <ul className="space-y-2">
                    {concept.quickChecklist.map((item, idx) => {
                      const checked = checkedIndices.includes(idx);
                      return (
                        <li key={idx}>
                          <button
                            type="button"
                            onClick={() => toggleChecklistItem(idx)}
                            aria-pressed={checked}
                            className={`w-full text-left p-3.5 rounded-[var(--r-tile)] border transition-all flex items-start gap-3 cursor-pointer ${
                              checked
                                ? 'bg-[var(--bg-tray)]/70 border-[var(--border-subtle)]'
                                : 'bg-[var(--bg-card)] border-[var(--border-medium)] hover:bg-[var(--bg-hover)]'
                            }`}
                          >
                            <span
                              className={`w-5 h-5 rounded-[6px] border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                                checked
                                  ? 'bg-[var(--signal-primary)] border-[var(--signal-primary)] text-[var(--text-inverse)]'
                                  : 'border-[var(--border-medium)] bg-[var(--bg-card)]'
                              }`}
                            >
                              <Check
                                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                  checked ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
                                }`}
                              />
                            </span>
                            <span
                              className={`relative font-legal text-sm sm:text-[15px] transition-opacity duration-200 ${
                                checked
                                  ? 'opacity-55 line-through decoration-[var(--text-muted)] text-[var(--text-secondary)]'
                                  : 'opacity-100 text-[var(--text-primary)]'
                              }`}
                            >
                              {item}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}
            </div>
          )}
        </>
      )}

      {/* MODE 2: PO 82 EXAM GUIDE */}
      {mode === 'po82' && (
        <>
          {!po82 ? (
            <div className="surface-card p-8 text-center space-y-3">
              <Target className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
              <p className="text-sm font-medium text-[var(--text-primary)]">
                ยังไม่มีข้อมูลเจาะโผข้อสอบ 82 สำหรับวิชา {subject.shortName}
              </p>
              <button
                type="button"
                onClick={() => onJumpToTab('practice')}
                className="px-4 py-2 rounded-[var(--r-tile)] bg-[var(--signal-primary)] text-[var(--text-inverse)] text-xs font-medium cursor-pointer"
              >
                ไปที่คลังฝึกทำโจทย์
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <TtsPlayerBar
                tts={tts}
                items={summaryTtsItems}
                idleLabel={`ฟังเสียงสรุปวิชา (${summaryTtsItems.length} ตอน)`}
              />
              {/* Exam Pattern & Study Priority */}
              <section className="surface-card p-5 sm:p-7 space-y-5">
                <div className="max-w-3xl space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/12 text-rose-800 dark:text-rose-300 border border-rose-500/25">
                      <Flame className="w-3 h-3" />
                      <span>รวมโผเพื่อ 82</span>
                    </span>
                    <span className="tnum text-xs text-[var(--text-muted)]">
                      {po82.hotTopics.length} ประเด็นสำคัญ
                    </span>
                  </div>
                  <p className="font-legal text-base sm:text-[17px] text-[var(--text-primary)]">
                    {po82.overview}
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] p-4 space-y-1.5">
                    <div className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                      <Target className="w-4 h-4 text-[var(--signal-primary)]" />
                      <span>รูปแบบและแนวโน้มข้อสอบ</span>
                    </div>
                    <p className="font-legal text-sm text-[var(--text-secondary)]">
                      {po82.examPattern}
                    </p>
                  </div>

                  <div className="rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] p-4 space-y-2">
                    <div className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                      <ListChecks className="w-4 h-4 text-[var(--signal-primary)]" />
                      <span>ลำดับความสำคัญในการเก็บคะแนน</span>
                    </div>
                    <ol className="space-y-1.5">
                      {po82.studyPriority.map((priority, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 font-legal text-xs sm:text-sm text-[var(--text-secondary)]"
                        >
                          <span className="tnum font-sans font-bold text-[var(--signal-primary)] shrink-0">
                            {idx + 1}.
                          </span>
                          <span>{priority}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </section>

              {/* Frequency Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 p-1 rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)]">
                  {(
                    [
                      { id: 'all', label: `ทั้งหมด (${po82.hotTopics.length})` },
                      {
                        id: 'high',
                        label: `ออกบ่อยมาก (${po82.hotTopics.filter((t) => t.frequency === 'high').length})`,
                      },
                      {
                        id: 'medium',
                        label: `น่าออก (${po82.hotTopics.filter((t) => t.frequency === 'medium').length})`,
                      },
                    ] as const
                  ).map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setFreqFilter(pill.id)}
                      className={`tnum px-3 py-1.5 rounded-[var(--r-tile)] text-xs font-medium transition-colors cursor-pointer ${
                        freqFilter === pill.id
                          ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-2xs border border-[var(--border-medium)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Hot Topics List */}
              <div className="space-y-4">
                {filteredHotTopics.map((topic, idx) => {
                  const isFocused = selectedItemId === topic.id;
                  const isHigh = topic.frequency === 'high';
                  return (
                    <article
                      key={topic.id}
                      id={`po82-${topic.id}`}
                      className={`surface-card p-5 sm:p-6 space-y-4 ${
                        isFocused ? 'ring-2 ring-[var(--signal-primary)]' : ''
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="tnum text-xs font-semibold text-[var(--text-muted)]">
                              #{String(idx + 1).padStart(2, '0')}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                                isHigh
                                  ? 'bg-rose-500/12 text-rose-800 dark:text-rose-300 border-rose-500/25'
                                  : 'bg-[var(--signal-subtle)] text-[var(--signal-text)] border-[var(--border-subtle)]'
                              }`}
                            >
                              {isHigh && <Flame className="w-3 h-3" />}
                              <span>{isHigh ? 'ออกบ่อยมาก' : 'น่าออก'}</span>
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[var(--bg-tray)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                              {FORMAT_LABELS[topic.examFormat]}
                            </span>
                          </div>
                          <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                            {topic.title}
                          </h3>
                        </div>
                      </div>

                      <p className="font-legal text-sm sm:text-[15px] text-[var(--text-secondary)] max-w-3xl">
                        {topic.summary}
                      </p>

                      {topic.keyPoints.length > 0 && (
                        <ul className="space-y-1.5 max-w-3xl">
                          {topic.keyPoints.map((kp, kIdx) => (
                            <li
                              key={kIdx}
                              className="flex items-start gap-2 font-legal text-sm text-[var(--text-primary)]"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-[var(--signal-primary)] shrink-0 mt-2.5" />
                              <span>{kp}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {topic.answerFramework && (
                        <div className="max-w-3xl rounded-[var(--r-panel)] bg-[var(--signal-subtle)]/75 border border-[var(--border-subtle)] p-4 space-y-1.5">
                          <div className="text-xs font-semibold text-[var(--signal-text)]">
                            โครงสร้างการเขียนตอบ / แนวฟันธงในห้องสอบ
                          </div>
                          <p className="font-legal text-sm text-[var(--text-primary)] whitespace-pre-line">
                            {topic.answerFramework}
                          </p>
                        </div>
                      )}

                      <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {topic.relatedProvisions.map((ref) => (
                            <button
                              key={ref}
                              type="button"
                              onClick={() => jumpToProvision(ref)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--r-sm)] text-[11px] font-medium bg-[var(--bg-tray)] hover:bg-[var(--signal-subtle)] text-[var(--text-secondary)] hover:text-[var(--signal-text)] border border-[var(--border-subtle)] transition-colors cursor-pointer"
                            >
                              <span>{ref}</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          ))}
                        </div>

                        {topic.sourceFiles.length > 0 && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                            <FileText className="w-3 h-3" />
                            <span className="truncate max-w-xs">
                              {topic.sourceFiles.join(', ')}
                            </span>
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Direct Jump to Po82 Practice Questions */}
              {po82Questions.length > 0 && (
                <section className="surface-card p-5 sm:p-6 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ClipboardCheck className="w-4 h-4 text-[var(--signal-primary)]" />
                      <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                        ข้อสอบฝึกหัดจากคลังโผ 82 ({po82Questions.length} ข้อ)
                      </h3>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {po82Questions.map((q) => (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => onJumpToTab('practice', q.id)}
                        className="text-left p-3.5 rounded-[var(--r-panel)] bg-[var(--bg-tray)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <span className="text-[10px] font-semibold uppercase text-[var(--signal-text)]">
                            {q.type === 'essay' ? 'อัตนัย • โผ 82' : 'ปรนัย • โผ 82'}
                          </span>
                          <div className="text-xs sm:text-sm font-medium text-[var(--text-primary)] truncate mt-0.5">
                            {q.title}
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Source Files Footer */}
              {po82.sourceFiles.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)] px-1">
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span>เอกสารโผ 82 อ้างอิง: {po82.sourceFiles.join(' • ')}</span>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
