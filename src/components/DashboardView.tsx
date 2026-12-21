import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Flame,
  Layers,
  Scale,
  Search,
  Star,
  Target,
} from 'lucide-react';
import { MUST_MEMORIZE_STATUTES } from '../data/mustMemorize';
import type { SubjectData, SubjectId, UserStudyState } from '../types/study';
import { isCardDue } from '../utils/spacedRepetition';
import { SpringCounter } from './MotionPrimitives';
import {
  getSubjectIcon,
  getSubjectTheme,
  type SubjectTabId,
} from './subjectTheme';

interface DashboardViewProps {
  lawSubjects: SubjectData[];
  theorySubjects: SubjectData[];
  studyState: UserStudyState;
  onSelectSubject: (
    subjectId: SubjectId,
    initialTab?: SubjectTabId,
    itemId?: string,
  ) => void;
  onSelectPo82Hub: () => void;
  onSelectMustMemorize: () => void;
  onOpenSearch: () => void;
}

export function DashboardView({
  lawSubjects,
  theorySubjects,
  studyState,
  onSelectSubject,
  onSelectPo82Hub,
  onSelectMustMemorize,
  onOpenSearch,
}: DashboardViewProps) {
  const allSubjects = [...lawSubjects, ...theorySubjects];
  const masteredSet = new Set(studyState.masteredIds);
  const now = Date.now();

  const totalProvisions = allSubjects.reduce(
    (sum, subject) => sum + subject.provisions.length,
    0,
  );
  const masteredProvisions = allSubjects.reduce(
    (sum, subject) =>
      sum + subject.provisions.filter((p) => masteredSet.has(p.id)).length,
    0,
  );
  const masteryPercent =
    totalProvisions > 0
      ? Math.round((masteredProvisions / totalProvisions) * 100)
      : 0;

  const totalFlashcards = allSubjects.reduce(
    (sum, subject) => sum + subject.flashcards.length,
    0,
  );
  const dueFlashcards = allSubjects.reduce(
    (sum, subject) =>
      sum +
      subject.flashcards.filter((card) =>
        isCardDue(studyState.cardProgress[card.id], now),
      ).length,
    0,
  );

  const totalPo82Topics = allSubjects.reduce(
    (sum, subject) => sum + (subject.po82Guide?.hotTopics.length ?? 0),
    0,
  );
  const totalQuestions = allSubjects.reduce(
    (sum, subject) => sum + subject.questions.length,
    0,
  );
  const answeredQuestionCount = Object.keys(studyState.quizScores).length;

  const nextDueSubject =
    allSubjects.find((s) =>
      s.flashcards.some((c) => isCardDue(studyState.cardProgress[c.id], now)),
    ) ?? allSubjects[0];

  const renderSubjectCards = (
    heading: string,
    subheading: string,
    subjects: SubjectData[],
    badgeLabel: string,
  ) => (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--bg-tray)] text-[var(--text-primary)] border border-[var(--border-subtle)]">
              {badgeLabel}
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">
              {heading}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
            {subheading}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {subjects.map((subject) => {
          const theme = getSubjectTheme(subject);
          const Icon = getSubjectIcon(subject.id);
          const masteredCount = subject.provisions.filter((p) =>
            masteredSet.has(p.id),
          ).length;
          const totalCount = subject.provisions.length;
          const percent =
            totalCount > 0 ? Math.round((masteredCount / totalCount) * 100) : 0;
          const dueCount = subject.flashcards.filter((card) =>
            isCardDue(studyState.cardProgress[card.id], now),
          ).length;
          const po82Count = subject.po82Guide?.hotTopics.length ?? 0;

          return (
            <article
              key={subject.id}
              className="surface-card hover:border-[var(--border-medium)] transition-colors flex flex-col justify-between p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-[var(--r-tile)] flex items-center justify-center shrink-0 border ${theme.badgeBg} ${theme.border} ${theme.iconText}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-[var(--text-primary)] truncate">
                        {subject.shortName}
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] truncate">
                        {subject.name}
                      </p>
                    </div>
                  </div>
                  {dueCount > 0 && (
                    <span className="tnum px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/12 text-amber-800 dark:text-amber-300 border border-amber-500/25 shrink-0">
                      ครบกำหนด {dueCount}
                    </span>
                  )}
                </div>

                <p className="mt-3 text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                  {subject.description}
                </p>

                {/* Metrics Strip */}
                <div className="mt-4 grid grid-cols-4 gap-1.5 text-center">
                  <div className="rounded-[var(--r-sm)] bg-[var(--bg-tray)] px-1.5 py-1.5 border border-[var(--border-subtle)]">
                    <div className="tnum text-xs font-bold text-[var(--text-primary)]">
                      {po82Count}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">โผ 82</div>
                  </div>
                  <div className="rounded-[var(--r-sm)] bg-[var(--bg-tray)] px-1.5 py-1.5 border border-[var(--border-subtle)]">
                    <div className="tnum text-xs font-bold text-[var(--text-primary)]">
                      {subject.provisions.length}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">ตัวบท</div>
                  </div>
                  <div className="rounded-[var(--r-sm)] bg-[var(--bg-tray)] px-1.5 py-1.5 border border-[var(--border-subtle)]">
                    <div className="tnum text-xs font-bold text-[var(--text-primary)]">
                      {subject.flashcards.length}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">การ์ด</div>
                  </div>
                  <div className="rounded-[var(--r-sm)] bg-[var(--bg-tray)] px-1.5 py-1.5 border border-[var(--border-subtle)]">
                    <div className="tnum text-xs font-bold text-[var(--text-primary)]">
                      {subject.questions.length}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">โจทย์</div>
                  </div>
                </div>

                {/* Mastery Progress */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-[var(--text-secondary)] font-medium">
                      ความคืบหน้าตัวบท
                    </span>
                    <span className="tnum font-semibold text-[var(--text-primary)]">
                      {masteredCount}/{totalCount} ({percent}%)
                    </span>
                  </div>
                  <div className="h-1.5 bg-[var(--bg-tray)] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300 bg-[var(--signal-primary)]"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectSubject(subject.id, 'summary')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[var(--r-tile)] bg-[var(--signal-primary)] hover:bg-[var(--signal-hover)] text-[var(--text-inverse)] text-xs font-medium transition-colors cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>สรุป & โผ 82</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSubject(subject.id, 'statutes')}
                  className="px-2.5 py-2 rounded-[var(--r-tile)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-medium transition-colors cursor-pointer"
                  title="อ่านตัวบท & ตัวบทย่อ"
                  aria-label={`ตัวบท ${subject.shortName}`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSubject(subject.id, 'flashcards')}
                  className="px-2.5 py-2 rounded-[var(--r-tile)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-medium transition-colors cursor-pointer"
                  title="ทบทวน Flashcard"
                  aria-label={`Flashcard ${subject.shortName}`}
                >
                  <Layers className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSubject(subject.id, 'practice')}
                  className="px-2.5 py-2 rounded-[var(--r-tile)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-medium transition-colors cursor-pointer"
                  title="ฝึกทำโจทย์"
                  aria-label={`ฝึกทำโจทย์ ${subject.shortName}`}
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );

  return (
    <div className="space-y-8">
      {/* Calm Editorial Overview (Warm Paper / Studio Charcoal) */}
      <section className="surface-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--signal-subtle)] text-[var(--signal-text)] text-xs font-semibold">
              <Scale className="w-3.5 h-3.5" />
              <span>Royal Police Cadet Academy — Class 82</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight">
              RPCA 82 Study Hub — นรต.82 ปี 2 เทอม 2
            </h1>
            <p className="font-legal text-sm sm:text-[15px] text-[var(--text-secondary)]">
              พื้นที่เตรียมสอบครบ 11 วิชา: สรุปความเข้าใจเชิงระบบ เจาะโผข้อสอบ 82
              ตัวบทเต็ม–ย่อแบบ Cloze ฎีกาสำคัญ Flashcard SM-2 และระบบตรวจคำตอบอัตนัย/ปรนัย
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onSelectPo82Hub}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[var(--r-tile)] bg-[var(--signal-primary)] hover:bg-[var(--signal-hover)] text-[var(--text-inverse)] text-sm font-semibold transition-colors cursor-pointer"
            >
              <Target className="w-4 h-4" />
              <span>เริ่มอ่านสรุป & โผ 82</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onSelectMustMemorize}
              className="tnum inline-flex items-center gap-2 px-4 py-2.5 rounded-[var(--r-tile)] bg-amber-500/12 hover:bg-amber-500/20 text-amber-900 dark:text-amber-200 text-sm font-semibold border border-amber-500/30 transition-colors cursor-pointer"
            >
              <Flame className="w-4 h-4 text-amber-500" />
              <span>ท่องมาตราออกสอบแน่ๆ ({MUST_MEMORIZE_STATUTES.length})</span>
            </button>

            {nextDueSubject && (
              <button
                type="button"
                onClick={() => onSelectSubject(nextDueSubject.id, 'flashcards')}
                className="tnum inline-flex items-center gap-2 px-4 py-2.5 rounded-[var(--r-tile)] bg-[var(--bg-tray)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] text-sm font-medium border border-[var(--border-subtle)] transition-colors cursor-pointer"
              >
                <Layers className="w-4 h-4 text-[var(--signal-primary)]" />
                <span>ทบทวน Flashcard ({dueFlashcards})</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenSearch}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-[var(--r-tile)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] text-sm font-medium border border-[var(--border-medium)] transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>ค้นหาด่วน</span>
            </button>
          </div>
        </div>

        {/* Summary Stats (SpringCounter + .tnum) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] p-4">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>ความจำตัวบททั้งหมด</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[var(--text-primary)] heading-display">
              <SpringCounter value={masteryPercent} suffix="%" />
            </div>
            <div className="tnum mt-1 text-xs text-[var(--text-muted)]">
              {masteredProvisions} จาก {totalProvisions} ตัวบท/หลัก
            </div>
          </div>

          <div className="rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] p-4">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>Flashcard ถึงกำหนด</span>
              <Layers className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[var(--text-primary)] heading-display">
              <SpringCounter value={dueFlashcards} />
            </div>
            <div className="tnum mt-1 text-xs text-[var(--text-muted)]">
              จากทั้งหมด {totalFlashcards} การ์ด
            </div>
          </div>

          <div className="rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] p-4">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>ประเด็นโผข้อสอบ 82</span>
              <Flame className="w-4 h-4 text-[var(--signal-primary)]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[var(--signal-primary)] heading-display">
              <SpringCounter value={totalPo82Topics} />
            </div>
            <div className="tnum mt-1 text-xs text-[var(--text-muted)]">
              ทำโจทย์แล้ว {answeredQuestionCount}/{totalQuestions} ข้อ
            </div>
          </div>

          <div className="rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] p-4">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>รายการที่ปักดาวไว้</span>
              <Star className="w-4 h-4 text-amber-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[var(--text-primary)] heading-display">
              <SpringCounter value={studyState.starredIds.length} />
            </div>
            <div className="mt-1 text-xs text-[var(--text-muted)]">
              ตัวบทและฎีกาที่เน้นทบทวน
            </div>
          </div>
        </div>
      </section>

      {/* Group 1: 7 Law & Investigation Subjects (including separate nobor) */}
      {renderSubjectCards(
        '7 วิชากฎหมายและงานสอบสวน (รวม นอบอ แยกต่างหาก)',
        'ป.วิ.อาญา 2, กฎหมายอาญาพิเศษ, ละเมิด (ป.พ.พ.), นิรโทษกรรมและค่าสินไหมทดแทน (นอบอ), การสอบสวนคดีอาญา, จราจร 2 และ พ.ร.บ.คอมพิวเตอร์',
        lawSubjects,
        'กลุ่มกฎหมาย & สอบสวน',
      )}

      {/* Group 2: 4 Theory & Police Work Subjects */}
      {renderSubjectCards(
        '4 วิชาทฤษฎี/งานตำรวจ',
        'ทะเบียนประวัติอาชญากร, ประวัติศาสตร์กฎหมายไทย, จิตวิทยาและการสื่อสาร และเศรษฐกิจพอเพียง/การเงินการคลัง ตร.',
        theorySubjects,
        'กลุ่มทฤษฎี & งานตำรวจ',
      )}
    </div>
  );
}
