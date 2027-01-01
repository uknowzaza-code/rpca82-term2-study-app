import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  CalendarClock,
  ClipboardCheck,
  Clock,
  Flame,
  Layers,
  Play,
  Search,
  Star,
  Target,
} from 'lucide-react';
import {
  MUST_MEMORIZE_COUNT,
  type SubjectCatalogMeta,
} from '../data/subjectCatalog';
import type {
  StudyWorkspaceTab,
  SubjectId,
  UserStudyState,
} from '../types/study';
import { getDaysUntilIsoDate } from '../utils/examHub';
import { isCardDue } from '../utils/spacedRepetition';
import { SpringCounter } from './MotionPrimitives';
import {
  getSubjectCatalogCode,
  getSubjectIcon,
  getSubjectTerminology,
  getSubjectTheme,
  type SubjectTabId,
} from './subjectTheme';

interface DashboardViewProps {
  lawSubjects: SubjectCatalogMeta[];
  theorySubjects: SubjectCatalogMeta[];
  studyState: UserStudyState;
  onSelectSubject: (
    subjectId: SubjectId,
    initialTab?: SubjectTabId,
    itemId?: string,
  ) => void;
  onSelectExamHub: () => void;
  onSelectPo82Hub: () => void;
  onSelectMustMemorize: () => void;
  onSelectExamToolkit: () => void;
  onOpenSearch: () => void;
}

type CatalogFilter = 'all' | 'law' | 'theory' | 'due';

const TAB_LABEL_TH: Record<StudyWorkspaceTab, string> = {
  summary: 'สรุป & โผ 82',
  statutes: 'ตัวบท & ย่อ',
  dikas: 'ฎีกาแบบ FIDS',
  flashcards: 'Flashcard',
  practice: 'ฝึกทำโจทย์',
  sources: 'เอกสารต้นทาง',
};

function getTabLabelForSubject(
  tab: StudyWorkspaceTab,
  subject: SubjectCatalogMeta | undefined,
): string {
  if (!subject) return TAB_LABEL_TH[tab];
  const terms = getSubjectTerminology(subject);
  if (tab === 'statutes') return terms.statuteTabLabel;
  if (tab === 'dikas') return terms.hasRealDikas ? 'ฎีกาแบบ FIDS' : 'กรณีศึกษา (FIDS)';
  return TAB_LABEL_TH[tab];
}

export function DashboardView({
  lawSubjects,
  theorySubjects,
  studyState,
  onSelectSubject,
  onSelectExamHub,
  onSelectPo82Hub,
  onSelectMustMemorize,
  onSelectExamToolkit,
  onOpenSearch,
}: DashboardViewProps) {
  const [catalogFilter, setCatalogFilter] = useState<CatalogFilter>('all');

  const allSubjects = useMemo(
    () => [...lawSubjects, ...theorySubjects],
    [lawSubjects, theorySubjects],
  );
  const masteredSet = useMemo(
    () => new Set(studyState.masteredIds),
    [studyState.masteredIds],
  );
  const now = Date.now();

  const totalProvisions = allSubjects.reduce(
    (sum, subject) => sum + subject.provisionIds.length,
    0,
  );
  const masteredProvisions = allSubjects.reduce(
    (sum, subject) =>
      sum + subject.provisionIds.filter((id) => masteredSet.has(id)).length,
    0,
  );
  const masteryPercent =
    totalProvisions > 0
      ? Math.round((masteredProvisions / totalProvisions) * 100)
      : 0;

  const totalFlashcards = allSubjects.reduce(
    (sum, subject) => sum + subject.flashcardIds.length,
    0,
  );
  const dueFlashcards = allSubjects.reduce(
    (sum, subject) =>
      sum +
      subject.flashcardIds.filter((cardId) =>
        isCardDue(studyState.cardProgress[cardId], now),
      ).length,
    0,
  );

  const totalPo82Topics = allSubjects.reduce(
    (sum, subject) => sum + subject.po82Count,
    0,
  );
  const totalQuestions = allSubjects.reduce(
    (sum, subject) => sum + subject.questionCount,
    0,
  );
  const answeredQuestionCount = Object.keys(studyState.quizScores).length;

  const totalReadingMinutes = allSubjects.reduce(
    (sum, subject) => sum + subject.readingTimeMinutes,
    0,
  );
  const totalReadingHoursText = useMemo(() => {
    const hours = Math.floor(totalReadingMinutes / 60);
    const mins = totalReadingMinutes % 60;
    return hours > 0 ? `${hours} ชม. ${mins} นาที` : `${mins} นาที`;
  }, [totalReadingMinutes]);

  const dueSubjectCount = allSubjects.filter((s) =>
    s.flashcardIds.some((cardId) => isCardDue(studyState.cardProgress[cardId], now)),
  ).length;

  const nextDueSubject =
    allSubjects.find((s) =>
      s.flashcardIds.some((cardId) => isCardDue(studyState.cardProgress[cardId], now)),
    ) ?? allSubjects[0];

  const nextUpcomingExam = useMemo(() => {
    const examDates = studyState.examDates ?? {};
    let best: { subject: SubjectCatalogMeta; daysLeft: number } | null = null;
    for (const subject of allSubjects) {
      const iso = examDates[subject.id];
      if (!iso) continue;
      const daysLeft = getDaysUntilIsoDate(iso, now);
      if (daysLeft === null || daysLeft < 0) continue;
      if (!best || daysLeft < best.daysLeft) {
        best = { subject, daysLeft };
      }
    }
    return best;
  }, [allSubjects, studyState.examDates, now]);

  const resumeSubject = studyState.lastVisited
    ? allSubjects.find((s) => s.id === studyState.lastVisited?.subjectId)
    : undefined;
  const resumeTab: StudyWorkspaceTab = studyState.lastVisited?.tab ?? 'summary';

  const filterTabs = useMemo(
    () => [
      { id: 'all' as const, label: 'ทั้งหมด', count: allSubjects.length },
      { id: 'law' as const, label: 'กฎหมาย & สอบสวน', count: lawSubjects.length },
      { id: 'theory' as const, label: 'ทฤษฎี & งานตำรวจ', count: theorySubjects.length },
      { id: 'due' as const, label: 'มีการ์ดค้างทวน', count: dueSubjectCount },
    ],
    [allSubjects.length, lawSubjects.length, theorySubjects.length, dueSubjectCount],
  );

  const visibleLawSubjects = useMemo(() => {
    if (catalogFilter === 'theory') return [];
    if (catalogFilter === 'due') {
      return lawSubjects.filter((s) =>
        s.flashcardIds.some((cardId) => isCardDue(studyState.cardProgress[cardId], now)),
      );
    }
    return lawSubjects;
  }, [catalogFilter, lawSubjects, studyState.cardProgress, now]);

  const visibleTheorySubjects = useMemo(() => {
    if (catalogFilter === 'law') return [];
    if (catalogFilter === 'due') {
      return theorySubjects.filter((s) =>
        s.flashcardIds.some((cardId) => isCardDue(studyState.cardProgress[cardId], now)),
      );
    }
    return theorySubjects;
  }, [catalogFilter, theorySubjects, studyState.cardProgress, now]);

  const renderSubjectSection = (
    partCode: string,
    heading: string,
    subheading: string,
    subjects: SubjectCatalogMeta[],
    indexOffset: number,
    featureLeadSubject: boolean,
  ) => {
    if (subjects.length === 0) return null;
    return (
      <section className="space-y-4">
        {/* Editorial Monograph Section Header */}
        <div className="border-t-2 border-[var(--border-strong)] pt-3.5 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-xs font-bold tracking-widest uppercase px-2 py-0.5 bg-[#0D1620] text-[#DFBA64] border border-[var(--border-strong)]">
                {partCode}
              </span>
              <h2 className="font-editorial text-2xl sm:text-[28px] font-bold text-[var(--text-primary)] leading-tight">
                {heading}
              </h2>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">
              {subheading}
            </p>
          </div>
          <div className="tnum font-mono text-xs font-bold text-[var(--text-primary)] shrink-0">
            {subjects.length} รายวิชา
          </div>
        </div>

        {/* Asymmetric Editorial Course Grid (2+1 Lead Feature on Part I) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map((subject, idx) => {
            const isLeadFeature = featureLeadSubject && idx === 0 && subjects.length >= 2;
            const theme = getSubjectTheme(subject);
            const terms = getSubjectTerminology(subject);
            const Icon = getSubjectIcon(subject.id);
            const catalogCode = getSubjectCatalogCode(subject.id);
            const plateNum = String(indexOffset + idx + 1).padStart(2, '0');
            const readingMins = subject.readingTimeMinutes;
            const masteredCount = subject.provisionIds.filter((id) =>
              masteredSet.has(id),
            ).length;
            const totalCount = subject.provisionIds.length;
            const percent =
              totalCount > 0 ? Math.round((masteredCount / totalCount) * 100) : 0;
            const dueCount = subject.flashcardIds.filter((cardId) =>
              isCardDue(studyState.cardProgress[cardId], now),
            ).length;
            const po82Count = subject.po82Count;
            const hotPreview = subject.hotTopicPreviews;

            if (isLeadFeature) {
              return (
                <article
                  key={subject.id}
                  className={`md:col-span-2 surface-card border-t-[4px] ${theme.spineColor} hover:border-[var(--border-strong)] transition-colors flex flex-col justify-between overflow-hidden`}
                >
                  <div className={`px-5 pt-4 pb-3.5 border-b border-[var(--border-subtle)] ${theme.softBg}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-bold tracking-wider px-2 py-0.5 bg-[#0D1620] text-[#DFBA64]">
                          {catalogCode} · วิชาหลักข้อเขียน
                        </span>
                        <span className="tnum inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-secondary)]">
                          <Clock className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                          <span>~{readingMins} นาที</span>
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        {dueCount > 0 && (
                          <span className="tnum font-mono px-2 py-0.5 text-[11px] font-bold bg-[var(--accent-crimson-subtle)] text-[var(--accent-crimson-text)] border border-[var(--accent-crimson)]/45">
                            ค้างทวน {dueCount}
                          </span>
                        )}
                        <span
                          aria-hidden="true"
                          className="select-none font-editorial italic text-2xl font-bold opacity-35 text-[var(--text-primary)] leading-none"
                        >
                          {plateNum}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div
                        className={`mt-0.5 w-10 h-10 flex items-center justify-center shrink-0 border ${theme.badgeBg} ${theme.border} ${theme.iconText}`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-editorial text-2xl font-bold text-[var(--text-primary)] leading-tight">
                          {subject.shortName}
                        </h3>
                        <p className="text-xs sm:text-sm font-semibold text-[var(--text-secondary)] mt-0.5 truncate">
                          {subject.name}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Balanced 2-Column Feature Body (Fits cleanly above the fold) */}
                  <div className="px-5 py-4 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center flex-1">
                    <div className="sm:col-span-7 space-y-2.5">
                      <p className="font-legal text-sm text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                        {subject.description}
                      </p>
                      {hotPreview.length > 0 && (
                        <div className="space-y-1">
                          <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--accent-crimson-text)]">
                            ประเด็นโผ 82 ออกบ่อย
                          </div>
                          <ul className="space-y-0.5 text-xs text-[var(--text-primary)]">
                            {hotPreview.map((topic) => (
                              <li key={topic.id} className="flex items-baseline gap-2 truncate">
                                <span className="text-[var(--accent-crimson)] font-bold">·</span>
                                <span className="truncate font-medium">{topic.title}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    <div className="sm:col-span-5 sm:border-l sm:border-[var(--border-subtle)] sm:pl-5 space-y-3">
                      <dl className="grid grid-cols-2 gap-y-2 gap-x-3 text-left">
                        <div>
                          <dt className="text-[11px] text-[var(--text-muted)]">ประเด็นโผ 82</dt>
                          <dd className="tnum font-mono text-base font-bold text-[var(--accent-crimson-text)]">
                            {po82Count}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-[var(--text-muted)]">{terms.statuteTabLabel}</dt>
                          <dd className="tnum font-mono text-base font-bold text-[var(--text-primary)]">
                            {subject.provisionIds.length}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-[var(--text-muted)]">Flashcard</dt>
                          <dd className="tnum font-mono text-base font-bold text-[var(--text-primary)]">
                            {subject.flashcardIds.length}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-[var(--text-muted)]">โจทย์ซ้อม</dt>
                          <dd className="tnum font-mono text-base font-bold text-[var(--text-primary)]">
                            {subject.questionCount}
                          </dd>
                        </div>
                      </dl>

                      <div>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-[var(--text-secondary)] font-semibold">
                            {terms.progressLabel}
                          </span>
                          <span className="tnum font-mono font-bold text-[var(--text-primary)]">
                            {masteredCount}/{totalCount} ({percent}%)
                          </span>
                        </div>
                        <div className="h-1.5 bg-[var(--bg-tray)] overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${theme.progressBar}`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Feature Footer */}
                  <div className="px-5 py-3 bg-[var(--bg-tray)]/55 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => onSelectSubject(subject.id, 'summary')}
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--signal-text)] hover:text-[var(--accent-crimson)] transition-colors cursor-pointer group"
                      >
                        <span>เข้าเรียนบทนี้</span>
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                      </button>
                      <button
                        type="button"
                        onClick={onSelectMustMemorize}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-crimson-text)] hover:underline cursor-pointer"
                      >
                        <Flame className="w-3.5 h-3.5" />
                        <span>ชุดท่อง 32 มาตราแน่ๆ</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectSubject(subject.id, 'statutes')}
                        className="px-2.5 py-1 bg-[var(--bg-card)] border border-[var(--border-medium)] hover:border-[var(--border-strong)] text-[var(--text-primary)] text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1"
                        title={`อ่าน${terms.statuteTabLabel}`}
                        aria-label={`${terms.statuteShortLabel} ${subject.shortName}`}
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>{terms.statuteShortLabel}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectSubject(subject.id, 'flashcards')}
                        className="px-2.5 py-1 bg-[var(--bg-card)] border border-[var(--border-medium)] hover:border-[var(--border-strong)] text-[var(--text-primary)] text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1"
                        title="ทบทวน Flashcard"
                        aria-label={`Flashcard ${subject.shortName}`}
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>การ์ด</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectSubject(subject.id, 'practice')}
                        className="px-2.5 py-1 bg-[var(--bg-card)] border border-[var(--border-medium)] hover:border-[var(--border-strong)] text-[var(--text-primary)] text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1"
                        title="ฝึกทำโจทย์"
                        aria-label={`ฝึกทำโจทย์ ${subject.shortName}`}
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" />
                        <span>โจทย์</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            }

            return (
              <article
                key={subject.id}
                className={`surface-card border-t-[4px] ${theme.spineColor} hover:border-[var(--border-strong)] transition-colors flex flex-col justify-between overflow-hidden`}
              >
                {/* Tinted Bookplate Header Band */}
                <div className={`px-5 pt-4 pb-3.5 border-b border-[var(--border-subtle)] ${theme.softBg}`}>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold tracking-wider px-1.5 py-0.5 bg-[var(--bg-card)] border border-[var(--border-medium)] text-[var(--text-primary)]">
                        {catalogCode}
                      </span>
                      <span className="tnum inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-secondary)]">
                        <Clock className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                        <span>~{readingMins} นาที</span>
                      </span>
                    </div>
                    {dueCount > 0 && (
                      <span className="tnum font-mono px-2 py-0.5 text-[11px] font-bold bg-[var(--accent-crimson-subtle)] text-[var(--accent-crimson-text)] border border-[var(--accent-crimson)]/45 shrink-0">
                        ค้างทวน {dueCount}
                      </span>
                    )}
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`mt-0.5 w-9 h-9 flex items-center justify-center shrink-0 border ${theme.badgeBg} ${theme.border} ${theme.iconText}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-editorial text-[21px] font-bold text-[var(--text-primary)] leading-snug truncate">
                          {subject.shortName}
                        </h3>
                        <p className="text-xs font-semibold text-[var(--text-secondary)] truncate mt-0.5">
                          {subject.name}
                        </p>
                      </div>
                    </div>
                    <span
                      aria-hidden="true"
                      className="select-none font-editorial italic text-2xl font-bold opacity-35 text-[var(--text-primary)] leading-none shrink-0 pt-1"
                    >
                      {plateNum}
                    </span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="px-5 py-4 flex-1 flex flex-col justify-between gap-3.5">
                  <div className="space-y-3.5">
                    <p className="font-legal text-sm text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                      {subject.description}
                    </p>

                    <dl className="py-2 border-y border-[var(--border-subtle)] grid grid-cols-4 divide-x divide-[var(--border-subtle)] text-center">
                      <div className="px-1">
                        <dt className="text-[11px] font-medium text-[var(--text-muted)]">โผ 82</dt>
                        <dd className="tnum font-mono text-sm font-bold text-[var(--accent-crimson-text)] mt-0.5">
                          {po82Count}
                        </dd>
                      </div>
                      <div className="px-1">
                        <dt className="text-[11px] font-medium text-[var(--text-muted)]">
                          {terms.statuteShortLabel}
                        </dt>
                        <dd className="tnum font-mono text-sm font-bold text-[var(--text-primary)] mt-0.5">
                          {subject.provisionIds.length}
                        </dd>
                      </div>
                      <div className="px-1">
                        <dt className="text-[11px] font-medium text-[var(--text-muted)]">การ์ด</dt>
                        <dd className="tnum font-mono text-sm font-bold text-[var(--text-primary)] mt-0.5">
                          {subject.flashcardIds.length}
                        </dd>
                      </div>
                      <div className="px-1">
                        <dt className="text-[11px] font-medium text-[var(--text-muted)]">โจทย์</dt>
                        <dd className="tnum font-mono text-sm font-bold text-[var(--text-primary)] mt-0.5">
                          {subject.questionCount}
                        </dd>
                      </div>
                    </dl>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-[var(--text-secondary)] font-semibold">
                          {terms.progressLabel}
                        </span>
                        <span className="tnum font-mono font-bold text-[var(--text-primary)]">
                          {masteredCount}/{totalCount} ({percent}%)
                        </span>
                      </div>
                      <div className="h-1.5 bg-[var(--bg-tray)] overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${theme.progressBar}`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Crisp Tinted Footer Strip */}
                <div className="px-5 py-3 bg-[var(--bg-tray)]/55 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectSubject(subject.id, 'summary')}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--signal-text)] hover:text-[var(--accent-crimson)] transition-colors cursor-pointer group"
                  >
                    <span>เข้าเรียนบทนี้</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSelectSubject(subject.id, 'statutes')}
                      className="px-2.5 py-1 bg-[var(--bg-card)] border border-[var(--border-medium)] hover:border-[var(--border-strong)] text-[var(--text-primary)] text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1"
                      title={`อ่าน${terms.statuteTabLabel}`}
                      aria-label={`${terms.statuteShortLabel} ${subject.shortName}`}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{terms.statuteShortLabel}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectSubject(subject.id, 'flashcards')}
                      className="px-2.5 py-1 bg-[var(--bg-card)] border border-[var(--border-medium)] hover:border-[var(--border-strong)] text-[var(--text-primary)] text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1"
                      title="ทบทวน Flashcard"
                      aria-label={`Flashcard ${subject.shortName}`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>การ์ด</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectSubject(subject.id, 'practice')}
                      className="p-1.5 bg-[var(--bg-card)] border border-[var(--border-medium)] hover:border-[var(--border-strong)] text-[var(--text-primary)] transition-colors cursor-pointer"
                      title="ฝึกทำโจทย์"
                      aria-label={`ฝึกทำโจทย์ ${subject.shortName}`}
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div>
      {/* FULL-BLEED Theme-Aware Editorial Broadsheet Masthead */}
      <section className="relative overflow-hidden bg-[var(--bg-tray)] dark:bg-[#0E151E] text-[var(--text-primary)] border-b border-[var(--border-medium)] editorial-grain">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-7 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
          {/* Left 7 Columns: Commanding Typographic Scale + Weighted Primary Actions */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--accent-brass-text)]">
              <span>ROYAL POLICE CADET ACADEMY</span>
              <span className="opacity-40">/</span>
              <span>นรต.82 · ปี 2 เทอม 2</span>
              <span className="opacity-40 hidden sm:inline">/</span>
              <span className="tnum hidden sm:inline-flex items-center gap-1 text-[var(--text-secondary)] font-semibold normal-case tracking-normal">
                <Clock className="w-3.5 h-3.5 text-[var(--accent-brass)]" />
                <span>เวลาอ่านรวม ~{totalReadingHoursText}</span>
              </span>
            </div>

            <div className="space-y-1.5">
              <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-tight text-[var(--text-primary)] leading-[1.05]">
                คลังอ่านสอบ นรต.82
              </h1>
              <p className="font-legal text-sm sm:text-[15px] text-[var(--text-secondary)] max-w-xl leading-relaxed">
                สรุปความเข้าใจครบ 11 วิชา แยก นอบอ ออกจากละเมิดชัดเจน พร้อมโผข้อสอบ 82
                ตัวบทแบบปิดคำ ฎีกาแยกโครงสร้าง FIDS และห้องฝึกจับเวลาทำโจทย์
              </p>
            </div>

            {/* Exactly 2 Standardized Primary Actions (Consistent Height & Sharp Bevel Geometry) */}
            <div className="flex flex-wrap items-center gap-3 pt-0.5">
              {resumeSubject ? (
                <button
                  type="button"
                  onClick={() => onSelectSubject(resumeSubject.id, resumeTab)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--signal-primary)] hover:bg-[var(--signal-hover)] text-[var(--text-inverse)] dark:bg-[#FAF6EC] dark:hover:bg-white dark:text-[#0F1924] border border-[var(--border-strong)] text-sm font-bold shadow-[2px_2px_0_var(--accent-brass)] transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>
                    อ่านต่อ: {resumeSubject.shortName} ({getTabLabelForSubject(resumeTab, resumeSubject)})
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSelectPo82Hub}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--signal-primary)] hover:bg-[var(--signal-hover)] text-[var(--text-inverse)] dark:bg-[#FAF6EC] dark:hover:bg-white dark:text-[#0F1924] border border-[var(--border-strong)] text-sm font-bold shadow-[2px_2px_0_var(--accent-brass)] transition-colors cursor-pointer"
                >
                  <Target className="w-4 h-4" />
                  <span>เริ่มอ่านสรุป & โผ 82</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={onSelectMustMemorize}
                className="tnum inline-flex items-center gap-2 px-5 py-2.5 bg-[#94232A] hover:bg-[#7A1C22] text-[#FAF6EC] border border-[#DFBA64]/70 text-sm font-bold shadow-[2px_2px_0_rgba(0,0,0,0.28)] transition-colors cursor-pointer"
              >
                <Flame className="w-4 h-4 text-[#F3D382]" />
                <span>ท่องมาตราออกสอบแน่ๆ ({MUST_MEMORIZE_COUNT})</span>
              </button>
            </div>

            {/* Quiet Underlined Academic Utility Links */}
            <div className="pt-2.5 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-[13px] font-semibold text-[var(--text-secondary)]">
              {resumeSubject && (
                <button
                  type="button"
                  onClick={onSelectPo82Hub}
                  className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] underline underline-offset-4 decoration-[var(--border-medium)] hover:decoration-[var(--accent-brass)] transition-colors cursor-pointer"
                >
                  <Target className="w-3.5 h-3.5 text-[var(--accent-brass)]" />
                  <span>คลังสรุป & โผ 82</span>
                </button>
              )}

              <button
                type="button"
                onClick={onSelectExamToolkit}
                className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] underline underline-offset-4 decoration-[var(--border-medium)] hover:decoration-[var(--accent-brass)] transition-colors cursor-pointer"
              >
                <BookOpenCheck className="w-3.5 h-3.5 text-[var(--accent-brass)]" />
                <span>คู่มือทำข้อสอบ & FIDS</span>
              </button>

              {nextDueSubject && (
                <button
                  type="button"
                  onClick={onSelectExamHub}
                  className="tnum inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] underline underline-offset-4 decoration-[var(--border-medium)] hover:decoration-[var(--accent-brass)] transition-colors cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5 text-[var(--accent-brass)]" />
                  <span>ศูนย์ฝึกสอบ & ทวนวันนี้ ({dueFlashcards})</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenSearch}
                className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] underline underline-offset-4 decoration-[var(--border-medium)] hover:decoration-[var(--accent-brass)] transition-colors cursor-pointer"
              >
                <Search className="w-3.5 h-3.5 text-[var(--accent-brass)]" />
                <span>ค้นหาด่วน</span>
              </button>
            </div>
          </div>

          {/* Right 5 Columns: Dense Archival Police Legal Docket */}
          <div className="lg:col-span-5 bg-[var(--bg-card)] border-2 border-[var(--border-strong)] p-1 shadow-[3px_3px_0_var(--accent-brass)]">
            <div className="border border-[var(--accent-brass)]/55 p-4 space-y-2.5">
              <div className="flex items-baseline justify-between border-b border-[var(--border-strong)] pb-1.5">
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[var(--accent-brass-text)]">
                  § DOCKET · RPCA-82-T2
                </span>
                <span className="tnum font-mono text-[11px] font-bold text-[var(--text-primary)]">
                  {masteredProvisions}/{totalProvisions} ตัวบท/หลัก
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-3 py-0.5">
                <div className="flex items-baseline gap-2.5">
                  <div className="font-editorial text-4xl font-bold text-[var(--text-primary)] leading-none">
                    <SpringCounter value={masteryPercent} suffix="%" />
                  </div>
                  <div className="text-xs font-semibold text-[var(--text-secondary)]">
                    ความจำตัวบท/หลัก
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onSelectExamHub}
                  className="tnum inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[var(--accent-brass-text)] hover:text-[var(--accent-crimson)] transition-colors cursor-pointer"
                  title="เปิดศูนย์ฝึกสอบและตั้งวันสอบ"
                >
                  <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {nextUpcomingExam
                      ? `${nextUpcomingExam.subject.shortName} (${nextUpcomingExam.daysLeft === 0 ? 'วันนี้' : `${nextUpcomingExam.daysLeft} วัน`})`
                      : 'ตั้งวันสอบ · ศูนย์ฝึกสอบ'}
                  </span>
                </button>
              </div>

              <div className="h-1.5 bg-[var(--bg-tray)] border border-[var(--border-subtle)] overflow-hidden">
                <div
                  className="h-full bg-[var(--signal-primary)] transition-all duration-500"
                  style={{ width: `${masteryPercent}%` }}
                />
              </div>

              <dl className="grid grid-cols-2 divide-x divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] py-2 text-xs">
                <div className="pr-3">
                  <dt className="text-[11px] text-[var(--text-secondary)]">Flashcard ค้างทวน</dt>
                  <dd className="tnum font-mono text-lg font-bold text-[var(--text-primary)] mt-0.5">
                    <SpringCounter value={dueFlashcards} />
                    <span className="text-xs font-normal text-[var(--text-muted)]">
                      {' '}/ {totalFlashcards}
                    </span>
                  </dd>
                </div>

                <div className="pl-3">
                  <dt className="text-[11px] text-[var(--text-secondary)]">ประเด็นโผข้อสอบ 82</dt>
                  <dd className="tnum font-mono text-lg font-bold text-[var(--accent-crimson-text)] mt-0.5">
                    <SpringCounter value={totalPo82Topics} />
                  </dd>
                </div>
              </dl>

              <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                <span className="tnum inline-flex items-center gap-1.5">
                  <ClipboardCheck className="w-3.5 h-3.5 text-[var(--signal-primary)]" />
                  <span>
                    โจทย์{' '}
                    <strong className="font-mono text-[var(--text-primary)]">
                      {answeredQuestionCount}/{totalQuestions}
                    </strong>
                  </span>
                </span>
                <span className="tnum inline-flex items-center gap-1.5">
                  <Star className="w-3.5 h-3.5 text-[var(--accent-brass)]" />
                  <span>
                    ปักดาว{' '}
                    <strong className="font-mono text-[var(--text-primary)]">
                      {studyState.starredIds.length}
                    </strong>
                  </span>
                </span>
                <button
                  type="button"
                  onClick={onSelectExamHub}
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[var(--signal-text)] hover:text-[var(--accent-crimson)] transition-colors cursor-pointer"
                >
                  <span>จำลองสอบ</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FULL-BLEED Broadsheet Editorial Filter Index Rule */}
      <div className="bg-[var(--bg-card)] border-b-2 border-[var(--border-strong)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1 sm:gap-2" role="tablist" aria-label="กรองหมวดรายวิชา">
            {filterTabs.map((tab) => {
              const active = catalogFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCatalogFilter(tab.id)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs sm:text-[13px] font-semibold border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--accent-crimson)] text-[var(--text-primary)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-medium)]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`tnum font-mono text-[11px] font-bold px-1.5 py-0.25 ${
                      active
                        ? 'bg-[var(--signal-subtle)] text-[var(--signal-text)]'
                        : 'bg-[var(--bg-tray)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
          <span className="tnum font-mono text-xs font-bold text-[var(--text-secondary)]">
            แสดง {visibleLawSubjects.length + visibleTheorySubjects.length} จาก {allSubjects.length} รายวิชา
          </span>
        </div>
      </div>

      {/* Main Academic Course Catalog */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-9">
        {renderSubjectSection(
          'PART I',
          '7 วิชากฎหมายและงานสอบสวน (แยก นอบอ ต่างหาก)',
          'ป.วิ.อาญา 2, กฎหมายอาญาพิเศษ, ละเมิด (ป.พ.พ.), นิรโทษกรรมและค่าสินไหมทดแทน (นอบอ), การสอบสวนคดีอาญา, จราจร 2 และ พ.ร.บ.คอมพิวเตอร์',
          visibleLawSubjects,
          0,
          true,
        )}

        {renderSubjectSection(
          'PART II',
          '4 วิชาทฤษฎีและงานตำรวจ',
          'ทะเบียนประวัติอาชญากร, ประวัติศาสตร์กฎหมายไทย, จิตวิทยาและการสื่อสาร และเศรษฐกิจพอเพียง/การเงินการคลัง ตร.',
          visibleTheorySubjects,
          lawSubjects.length,
          false,
        )}

        {visibleLawSubjects.length === 0 && visibleTheorySubjects.length === 0 && (
          <section className="surface-card p-8 text-center space-y-2">
            <p className="font-editorial text-lg font-bold text-[var(--text-primary)]">
              ไม่มีรายวิชาที่ค้างทบทวนในขณะนี้
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              กดสลับกลับไปที่แท็บ "ทั้งหมด" เพื่อเลือกอ่านรายวิชาอื่น
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
