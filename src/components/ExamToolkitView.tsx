import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  FileSearch,
  Scale,
  Search,
} from 'lucide-react';
import {
  COMMAND_TERMS,
  EXAM_SURVIVAL_CHECKLIST,
  FIDS_METHOD_GUIDE,
} from '../data/examToolkit';
import type {
  SubjectData,
  SubjectId,
  TopicConfidence,
  UserStudyState,
} from '../types/study';
import { normalizeThaiLegalText } from '../utils/thaiText';
import { RubberTabs, SpringCounter } from './MotionPrimitives';
import type { SubjectTabId } from './subjectTheme';

type ToolkitTab = 'commands' | 'self-check' | 'fids';
type DifficultyFilter = 'all' | '1' | '2' | '3';

interface ExamToolkitViewProps {
  allSubjects: SubjectData[];
  studyState: UserStudyState;
  onToggleChecklistItem: (itemId: string) => void;
  onSetTopicConfidence: (sectionId: string, level: TopicConfidence) => void;
  onSelectSubject: (subjectId: SubjectId, initialTab?: SubjectTabId) => void;
}

const CONFIDENCE_OPTIONS: Array<{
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

function DifficultyBars({ level }: { level: 1 | 2 | 3 }) {
  const labels: Record<1 | 2 | 3, string> = {
    1: 'พื้นฐาน',
    2: 'ปานกลาง',
    3: 'วิเคราะห์สูง',
  };
  return (
    <div
      className="inline-flex items-center gap-1.5"
      title={`ระดับความยาก: ${labels[level]}`}
    >
      <div className="flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3].map((step) => (
          <span
            key={step}
            className={`w-3.5 h-1.5 rounded-full ${
              step <= level
                ? 'bg-[var(--signal-primary)]'
                : 'bg-[var(--border-medium)]'
            }`}
          />
        ))}
      </div>
      <span className="text-[11px] font-medium text-[var(--text-muted)]">
        {labels[level]}
      </span>
    </div>
  );
}

export function ExamToolkitView({
  allSubjects,
  studyState,
  onToggleChecklistItem,
  onSetTopicConfidence,
  onSelectSubject,
}: ExamToolkitViewProps) {
  const [activeTab, setActiveTab] = useState<ToolkitTab>('commands');
  const [difficultyFilter, setDifficultyFilter] =
    useState<DifficultyFilter>('all');
  const [termQuery, setTermQuery] = useState('');
  const [showWeakOnly, setShowWeakOnly] = useState(false);

  const checkedSet = useMemo(
    () => new Set(studyState.examChecklistIds ?? []),
    [studyState.examChecklistIds],
  );
  const confidenceMap = studyState.topicConfidence ?? {};

  const filteredTerms = useMemo(() => {
    const q = normalizeThaiLegalText(termQuery);
    return COMMAND_TERMS.filter((term) => {
      if (difficultyFilter !== 'all' && String(term.difficulty) !== difficultyFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = normalizeThaiLegalText(
        `${term.english} ${term.thai} ${term.meaning} ${term.examTip}`,
      );
      return haystack.includes(q);
    });
  }, [difficultyFilter, termQuery]);

  const allSections = useMemo(() => {
    return allSubjects.flatMap((subject) =>
      (subject.conceptSummary?.sections ?? []).map((sec) => ({
        subjectId: subject.id,
        subjectName: subject.shortName,
        sectionId: sec.id,
        title: sec.title,
        level: confidenceMap[sec.id] as TopicConfidence | undefined,
      })),
    );
  }, [allSubjects, confidenceMap]);

  const confidenceStats = useMemo(() => {
    let unknown = 0;
    let learning = 0;
    let teachable = 0;
    for (const row of allSections) {
      if (row.level === 'unknown') unknown += 1;
      else if (row.level === 'learning') learning += 1;
      else if (row.level === 'teachable') teachable += 1;
    }
    return {
      total: allSections.length,
      unknown,
      learning,
      teachable,
      unrated: allSections.length - unknown - learning - teachable,
    };
  }, [allSections]);

  const visibleSections = useMemo(() => {
    if (!showWeakOnly) return allSections;
    return allSections.filter((row) => row.level === 'unknown' || !row.level);
  }, [allSections, showWeakOnly]);

  const checklistDone = EXAM_SURVIVAL_CHECKLIST.filter((c) =>
    checkedSet.has(c.id),
  ).length;

  const tabItems = [
    {
      id: 'commands' as ToolkitTab,
      label: 'คำสั่งโจทย์ (17 คำ)',
      icon: Scale,
    },
    {
      id: 'self-check' as ToolkitTab,
      label: 'เช็กลิสต์ & ประเมินตนเอง',
      icon: ClipboardCheck,
    },
    {
      id: 'fids' as ToolkitTab,
      label: 'วิธีจดฎีกา FIDS & เกณฑ์คะแนน',
      icon: FileSearch,
    },
  ];

  const diffTabs = [
    { id: 'all' as DifficultyFilter, label: 'ทุกระดับ' },
    { id: '1' as DifficultyFilter, label: 'พื้นฐาน' },
    { id: '2' as DifficultyFilter, label: 'ปานกลาง' },
    { id: '3' as DifficultyFilter, label: 'วิเคราะห์สูง' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="surface-dossier p-6 sm:p-7 space-y-5">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[var(--r-sm)] bg-[var(--signal-subtle)] text-[var(--signal-text)] border border-[var(--border-medium)] font-mono text-[11px] font-bold uppercase tracking-wider">
            <BookOpenCheck className="w-3.5 h-3.5" />
            <span>Legal Exam Toolkit</span>
          </div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight">
            คู่มือทำข้อสอบกฎหมายและประเมินความพร้อม
          </h1>
          <p className="font-legal text-sm text-[var(--text-secondary)]">
            ถอดรหัสคำสั่งโจทย์ 17 คำ เช็กลิสต์เตรียมสอบ 12 ข้อ ตัวประเมินความเข้าใจรายหัวข้อ 3 ระดับ และโครงสร้างจดฎีกาแบบ FIDS สำหรับห้องสอบจริง
          </p>
        </div>

        {/* Summary Metrics (Horizontal Academic Ledger Strip) */}
        <div className="border-y border-[var(--border-subtle)] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
          <div className="py-3 lg:px-4 first:lg:pl-0">
            <div className="text-xs text-[var(--text-secondary)]">เช็กลิสต์เตรียมสอบ</div>
            <div className="mt-1 font-editorial text-2xl font-bold text-[var(--text-primary)]">
              <SpringCounter value={checklistDone} />
              <span className="tnum font-mono text-xs font-normal text-[var(--text-muted)]">
                {' '}/ {EXAM_SURVIVAL_CHECKLIST.length} ข้อ
              </span>
            </div>
          </div>

          <div className="py-3 lg:px-4">
            <div className="text-xs text-[var(--text-secondary)]">อธิบายต่อได้แล้ว</div>
            <div className="mt-1 font-editorial text-2xl font-bold text-emerald-700 dark:text-emerald-400">
              <SpringCounter value={confidenceStats.teachable} />
              <span className="tnum font-mono text-xs font-normal text-[var(--text-muted)]">
                {' '}/ {confidenceStats.total} หัวข้อ
              </span>
            </div>
          </div>

          <div className="py-3 lg:px-4">
            <div className="text-xs text-[var(--text-secondary)]">พอเข้าใจ (ควรทวน)</div>
            <div className="mt-1 font-editorial text-2xl font-bold text-[var(--accent-brass-text)]">
              <SpringCounter value={confidenceStats.learning} />
            </div>
          </div>

          <div className="py-3 lg:px-4">
            <div className="text-xs text-[var(--text-secondary)]">ยังไม่เข้าใจ (เร่งเก็บ)</div>
            <div className="mt-1 font-editorial text-2xl font-bold text-[var(--accent-crimson-text)]">
              <SpringCounter value={confidenceStats.unknown} />
            </div>
          </div>
        </div>

        <RubberTabs<ToolkitTab>
          tabs={tabItems}
          activeTab={activeTab}
          onChange={setActiveTab}
          ariaLabel="หมวดเครื่องมือเตรียมสอบ"
          size="sm"
        />
      </section>

      {/* TAB 1: COMMAND TERMS DECODER */}
      {activeTab === 'commands' && (
        <section className="space-y-4">
          <div className="surface-panel p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <RubberTabs<DifficultyFilter>
              tabs={diffTabs}
              activeTab={difficultyFilter}
              onChange={setDifficultyFilter}
              ariaLabel="กรองตามระดับความยากของคำสั่ง"
              size="sm"
            />
            <label className="relative sm:w-64">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={termQuery}
                onChange={(e) => setTermQuery(e.target.value)}
                placeholder="ค้นหาคำสั่ง เช่น วิเคราะห์, Compare..."
                className="w-full pl-8 pr-3 py-1.5 rounded-[var(--r-tile)] bg-[var(--bg-input)] border border-[var(--border-medium)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </label>
          </div>

          <div className="surface-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[var(--bg-tray)] border-b border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                    <th className="px-4 py-3 font-semibold w-48">คำสั่งโจทย์</th>
                    <th className="px-4 py-3 font-semibold">ความหมายและวิธีเขียนตอบ</th>
                    <th className="px-4 py-3 font-semibold w-36">ความยาก</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                  {filteredTerms.map((term) => (
                    <tr
                      key={term.id}
                      className="hover:bg-[var(--bg-hover)] transition-colors align-top"
                    >
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-[var(--text-primary)]">
                          {term.thai}
                        </div>
                        <div className="text-xs font-mono text-[var(--text-muted)] mt-0.5">
                          {term.english}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 space-y-1">
                        <p className="text-[var(--text-primary)] leading-relaxed">
                          {term.meaning}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          แนวตอบ: {term.examTip}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <DifficultyBars level={term.difficulty} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: SURVIVAL CHECKLIST + 3-LEVEL SELF-RATING MATRIX */}
      {activeTab === 'self-check' && (
        <div className="space-y-6">
          {/* 12-item Survival Checklist */}
          <section className="surface-card p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">
                  เช็กลิสต์เตรียมสอบ 12 ข้อ
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  ไล่ติ๊กสิ่งที่ทำแล้วก่อนวันสอบเพื่อลดจุดบอดในห้องสอบ
                </p>
              </div>
              <span className="tnum text-xs font-semibold text-[var(--signal-text)]">
                ทำแล้ว {checklistDone} / {EXAM_SURVIVAL_CHECKLIST.length} ข้อ
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {(
                [
                  { key: 'core', title: '1. สร้างฐานความรู้และเตรียมตัวสอบ' },
                  { key: 'cases', title: '2. ปรับใช้กฎหมายกับฎีกาและคดีจริง' },
                ] as const
              ).map((group) => (
                <div
                  key={group.key}
                  className="rounded-[var(--r-panel)] bg-[var(--bg-tray)]/70 border border-[var(--border-subtle)] p-4 space-y-2.5"
                >
                  <h3 className="text-xs font-bold text-[var(--text-secondary)] px-1">
                    {group.title}
                  </h3>
                  <ul className="space-y-2">
                    {EXAM_SURVIVAL_CHECKLIST.filter(
                      (item) => item.category === group.key,
                    ).map((item) => {
                      const done = checkedSet.has(item.id);
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => onToggleChecklistItem(item.id)}
                            aria-pressed={done}
                            className={`w-full text-left p-3 rounded-[var(--r-tile)] border transition-colors flex items-start gap-2.5 cursor-pointer ${
                              done
                                ? 'bg-[var(--bg-card)]/60 border-emerald-500/30 opacity-75'
                                : 'bg-[var(--bg-card)] border-[var(--border-subtle)] hover:border-[var(--border-medium)]'
                            }`}
                          >
                            <CheckCircle2
                              className={`w-4 h-4 shrink-0 mt-0.5 ${
                                done
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-[var(--text-muted)]'
                              }`}
                            />
                            <div className="space-y-0.5">
                              <div
                                className={`text-xs sm:text-sm font-medium ${
                                  done
                                    ? 'line-through text-[var(--text-muted)]'
                                    : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {item.label}
                              </div>
                              <p className="text-[11px] text-[var(--text-secondary)]">
                                {item.detail}
                              </p>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* 3-Level Self-Rating Matrix */}
          <section className="surface-card p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">
                  ประเมินความเข้าใจรายหัวข้อครบ 11 วิชา
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  ให้คะแนนความมั่นใจของตัวเองทุกบท เพื่อรู้ว่าบทไหนต้องกลับไปทบทวนก่อนสอบ
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowWeakOnly((prev) => !prev)}
                aria-pressed={showWeakOnly}
                className={`px-3 py-1.5 rounded-[var(--r-tile)] text-xs font-medium border transition-colors cursor-pointer ${
                  showWeakOnly
                    ? 'bg-rose-500/12 border-rose-500/35 text-rose-700 dark:text-rose-300'
                    : 'bg-[var(--bg-tray)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                เฉพาะที่ยังไม่เข้าใจหรือยังไม่ประเมิน
              </button>
            </div>

            <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-[var(--r-panel)] overflow-hidden">
              {visibleSections.map((row) => (
                <div
                  key={row.sectionId}
                  className="p-3.5 sm:px-4 bg-[var(--bg-card)] flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-[11px] font-semibold text-[var(--signal-text)]">
                      {row.subjectName}
                    </div>
                    <div className="text-xs sm:text-sm font-medium text-[var(--text-primary)]">
                      {row.title}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <div className="inline-flex items-center gap-1 p-1 rounded-[var(--r-tile)] bg-[var(--bg-tray)] border border-[var(--border-subtle)]">
                      {CONFIDENCE_OPTIONS.map((opt) => {
                        const active = row.level === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              onSetTopicConfidence(row.sectionId, opt.id)
                            }
                            aria-pressed={active}
                            className={`px-2.5 py-1 rounded-[var(--r-sm)] text-[11px] font-semibold border transition-colors cursor-pointer ${
                              active
                                ? opt.activeClass
                                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectSubject(row.subjectId, 'summary')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[var(--r-sm)] bg-[var(--bg-tray)] hover:bg-[var(--bg-hover)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <span>ทบทวน</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: FIDS CASE NOTE METHOD & RUBRIC MARKING GUIDE */}
      {activeTab === 'fids' && (
        <div className="space-y-6">
          <section className="surface-card p-6 space-y-5">
            <div className="space-y-1.5 max-w-2xl">
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                โครงสร้างจดฎีกาแบบ FIDS (Facts, Issues, Decision, Significance)
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                แทนที่จะจำคำพิพากษายาวๆ ทั้งหน้า ให้แยกออกเป็น 4 ช่องสั้นๆ ในหน้าฎีกาของทุกวิชา เพื่อให้ดึงไปปรับกับข้อเท็จจริงในห้องสอบได้ทันที
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {FIDS_METHOD_GUIDE.map((step) => (
                <article
                  key={step.letter}
                  className="rounded-[var(--r-panel)] bg-[var(--bg-tray)]/70 border border-[var(--border-subtle)] p-5 space-y-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-[var(--r-sm)] bg-[var(--signal-primary)] text-[var(--text-inverse)] font-bold text-sm flex items-center justify-center shrink-0">
                      {step.letter}
                    </span>
                    <div>
                      <div className="text-sm font-bold text-[var(--text-primary)]">
                        {step.thai}
                      </div>
                      <div className="text-[11px] font-mono text-[var(--text-muted)]">
                        {step.english}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {step.prompt}
                  </p>
                  <div className="font-legal text-xs sm:text-sm text-[var(--text-primary)] rounded-[var(--r-tile)] bg-[var(--bg-card)] border border-[var(--border-subtle)] p-3 leading-relaxed">
                    ตัวอย่าง: {step.sample}
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="surface-card p-6 space-y-4">
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              โครงสร้างเก็บคะแนนเต็มในข้อสอบอัตนัย (Mark-by-Mark)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] p-4 space-y-1.5">
                <div className="tnum text-xs font-bold text-[var(--signal-text)]">
                  ส่วนที่ 1 (ประมาณ 35-40%)
                </div>
                <div className="text-sm font-bold text-[var(--text-primary)]">
                  วางหลักกฎหมายให้ครบคำหลัก
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  ระบุชื่อกฎหมาย เลขมาตรา และสาระสำคัญให้ครบองค์ประกอบ อย่าข้ามข้อยกเว้นตอนท้ายวรรค
                </p>
              </div>
              <div className="rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] p-4 space-y-1.5">
                <div className="tnum text-xs font-bold text-[var(--signal-text)]">
                  ส่วนที่ 2 (ประมาณ 40-45%)
                </div>
                <div className="text-sm font-bold text-[var(--text-primary)]">
                  ปรับข้อเท็จจริงเข้ากับหลักทีละจุด
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  ดึงข้อเท็จจริงจากโจทย์มาเทียบกับองค์ประกอบแต่ละข้อโดยตรง ชี้ว่าเข้าหรือไม่เข้าเกณฑ์เพราะเหตุใด
                </p>
              </div>
              <div className="rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] p-4 space-y-1.5">
                <div className="tnum text-xs font-bold text-[var(--signal-text)]">
                  ส่วนที่ 3 (ประมาณ 15-20%)
                </div>
                <div className="text-sm font-bold text-[var(--text-primary)]">
                  สรุปฟันธงตอบคำถามให้ครบทุกข้อย่อย
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  ทวนคำถามท้ายโจทย์อีกครั้ง (เช่น รับอุทธรณ์หรือไม่ ฟังขึ้นหรือไม่) แล้วสรุปชัดเจน 2 บรรทัดสุดท้าย
                </p>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
