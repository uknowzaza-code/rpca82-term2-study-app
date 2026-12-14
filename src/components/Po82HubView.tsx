import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Clock,
  Flame,
  Search,
  Target,
} from 'lucide-react';
import type { Po82HotTopic, SubjectData, SubjectId, UserStudyState } from '../types/study';
import { normalizeThaiLegalText } from '../utils/thaiText';
import { RubberTabs, SpringCounter } from './MotionPrimitives';
import { getSubjectIcon, getSubjectTheme, type SubjectTabId } from './subjectTheme';

interface Po82HubViewProps {
  lawSubjects: SubjectData[];
  theorySubjects: SubjectData[];
  studyState: UserStudyState;
  onSelectSubject: (
    subjectId: SubjectId,
    tab?: SubjectTabId,
    itemId?: string,
  ) => void;
}

type GroupFilter = 'all' | 'law' | 'theory';

const FORMAT_LABELS: Record<Po82HotTopic['examFormat'], string> = {
  essay: 'อัตนัย',
  mcq: 'ปรนัย',
  both: 'อัตนัย + ปรนัย',
};

export function Po82HubView({
  lawSubjects,
  theorySubjects,
  studyState,
  onSelectSubject,
}: Po82HubViewProps) {
  const [groupFilter, setGroupFilter] = useState<GroupFilter>('all');
  const [highOnly, setHighOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const allSubjects = useMemo(
    () => [...lawSubjects, ...theorySubjects],
    [lawSubjects, theorySubjects],
  );

  const stats = useMemo(() => {
    const subjectsWithGuide = allSubjects.filter(
      (s) => Boolean(s.conceptSummary) || Boolean(s.po82Guide),
    ).length;
    const totalHotTopics = allSubjects.reduce(
      (sum, s) => sum + (s.po82Guide?.hotTopics.length ?? 0),
      0,
    );
    const highHotTopics = allSubjects.reduce(
      (sum, s) =>
        sum +
        (s.po82Guide?.hotTopics.filter((t) => t.frequency === 'high').length ??
          0),
      0,
    );
    const po82Questions = allSubjects.reduce(
      (sum, s) => sum + s.questions.filter((q) => q.examTag === 'po82').length,
      0,
    );
    return {
      subjectsWithGuide,
      totalHotTopics,
      highHotTopics,
      po82Questions,
    };
  }, [allSubjects]);

  const filteredSubjects = useMemo(() => {
    const base =
      groupFilter === 'all'
        ? allSubjects
        : groupFilter === 'law'
          ? lawSubjects
          : theorySubjects;
    const q = normalizeThaiLegalText(searchQuery);

    return base.filter((subject) => {
      const topics = subject.po82Guide?.hotTopics ?? [];
      const matchingTopics = topics.filter((t) => {
        if (highOnly && t.frequency !== 'high') {
          return false;
        }
        if (!q) {
          return true;
        }
        const hay = normalizeThaiLegalText(
          `${subject.name} ${subject.shortName} ${subject.po82Guide?.examPattern ?? ''} ${t.title} ${t.summary} ${t.keyPoints.join(' ')}`,
        );
        return hay.includes(q);
      });

      if (q) {
        const subjectHay = normalizeThaiLegalText(
          `${subject.name} ${subject.shortName} ${subject.po82Guide?.overview ?? ''} ${subject.po82Guide?.examPattern ?? ''}`,
        );
        return matchingTopics.length > 0 || subjectHay.includes(q);
      }

      if (highOnly) {
        return matchingTopics.length > 0;
      }

      return true;
    });
  }, [allSubjects, lawSubjects, theorySubjects, groupFilter, highOnly, searchQuery]);

  const flatHotTopics = useMemo(() => {
    const q = normalizeThaiLegalText(searchQuery);
    const items: Array<{ subject: SubjectData; topic: Po82HotTopic }> = [];

    for (const subject of filteredSubjects) {
      const topics = subject.po82Guide?.hotTopics ?? [];
      for (const topic of topics) {
        if (highOnly && topic.frequency !== 'high') {
          continue;
        }
        if (q) {
          const hay = normalizeThaiLegalText(
            `${subject.shortName} ${topic.title} ${topic.summary} ${topic.keyPoints.join(' ')}`,
          );
          if (!hay.includes(q)) {
            continue;
          }
        }
        items.push({ subject, topic });
      }
    }

    return items.sort((a, b) => {
      if (a.topic.frequency === b.topic.frequency) {
        return 0;
      }
      return a.topic.frequency === 'high' ? -1 : 1;
    });
  }, [filteredSubjects, highOnly, searchQuery]);

  const groupTabs = useMemo(
    () => [
      { id: 'all' as const, label: 'ทั้งหมด', count: allSubjects.length },
      { id: 'law' as const, label: 'กฎหมาย 7 วิชา', count: lawSubjects.length },
      { id: 'theory' as const, label: 'ทฤษฎี 4 วิชา', count: theorySubjects.length },
    ],
    [allSubjects.length, lawSubjects.length, theorySubjects.length],
  );

  const answeredCount = Object.keys(studyState.quizScores).length;

  return (
    <div className="space-y-6">
      {/* Editorial Header + Bento KPIs */}
      <section className="surface-card p-6 sm:p-7 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--signal-subtle)] text-[var(--signal-text)]">
              <Target className="w-3.5 h-3.5" />
              <span>คลังสรุป & รวมโผเพื่อ 82</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight">
              ศูนย์รวมสรุปความเข้าใจ & เจาะโผข้อสอบ 82
            </h1>
            <p className="font-legal text-sm sm:text-[15px] text-[var(--text-secondary)]">
              สแกนแนวข้อสอบ โครงสร้างการตอบ และประเด็นออกบ่อยทั้ง 11 วิชาในหน้าเดียว
              เพื่อจัดลำดับความสำคัญก่อนเข้าห้องสอบ
            </p>
          </div>
          <div className="tnum text-xs text-[var(--text-muted)]">
            ทำโจทย์แล้ว {answeredCount} ข้อในระบบ
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] p-4">
            <div className="text-xs text-[var(--text-secondary)]">วิชาที่พร้อมสรุป</div>
            <div className="mt-1.5 text-2xl font-bold text-[var(--text-primary)] heading-display">
              <SpringCounter value={stats.subjectsWithGuide} />
              <span className="tnum text-sm font-normal text-[var(--text-muted)]">
                {' '}
                / {allSubjects.length}
              </span>
            </div>
          </div>

          <div className="rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] p-4">
            <div className="text-xs text-[var(--text-secondary)]">ประเด็นโผ 82 ทั้งหมด</div>
            <div className="mt-1.5 text-2xl font-bold text-[var(--text-primary)] heading-display">
              <SpringCounter value={stats.totalHotTopics} />
            </div>
          </div>

          <div className="rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] p-4">
            <div className="text-xs text-[var(--text-secondary)] flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-rose-500" />
              <span>ออกบ่อยมาก</span>
            </div>
            <div className="mt-1.5 text-2xl font-bold text-rose-700 dark:text-rose-300 heading-display">
              <SpringCounter value={stats.highHotTopics} />
            </div>
          </div>

          <div className="rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] p-4">
            <div className="text-xs text-[var(--text-secondary)]">โจทย์ซ้อมโผ 82</div>
            <div className="mt-1.5 text-2xl font-bold text-[var(--signal-primary)] heading-display">
              <SpringCounter value={stats.po82Questions} />
            </div>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="surface-panel p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <RubberTabs
            tabs={groupTabs}
            activeTab={groupFilter}
            onChange={setGroupFilter}
            ariaLabel="กรองตามกลุ่มวิชา"
            size="sm"
          />

          <button
            type="button"
            onClick={() => setHighOnly((prev) => !prev)}
            aria-pressed={highOnly}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--r-tile)] text-xs font-semibold border transition-colors cursor-pointer ${
              highOnly
                ? 'bg-rose-600 text-white border-rose-600'
                : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-medium)] hover:bg-[var(--bg-hover)]'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>เฉพาะออกบ่อยมาก</span>
          </button>
        </div>

        <div className="relative lg:w-72">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="กรองชื่อวิชา หรือประเด็นโผ 82..."
            className="w-full pl-9 pr-3 py-2 rounded-[var(--r-tile)] bg-[var(--bg-input)] border border-[var(--border-medium)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
        </div>
      </section>

      {/* Bento Subject Exam Pattern Cards */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text-secondary)] uppercase tracking-wider px-1">
          ภาพรวมแนวข้อสอบรายวิชา ({filteredSubjects.length} วิชา)
        </h2>

        {filteredSubjects.length === 0 ? (
          <div className="surface-card p-10 text-center text-sm text-[var(--text-muted)]">
            ไม่พบวิชาหรือประเด็นโผ 82 ที่ตรงกับตัวกรอง
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredSubjects.map((subject) => {
              const Icon = getSubjectIcon(subject.id);
              const theme = getSubjectTheme(subject);
              const guide = subject.po82Guide;
              const summary = subject.conceptSummary;
              const topics = (guide?.hotTopics ?? []).filter((t) =>
                highOnly ? t.frequency === 'high' : true,
              );
              const po82Count = subject.questions.filter(
                (q) => q.examTag === 'po82',
              ).length;
              const firstPo82Q = subject.questions.find(
                (q) => q.examTag === 'po82',
              );

              return (
                <article
                  key={subject.id}
                  className="surface-card p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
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
                          <p className="text-[11px] text-[var(--text-muted)] truncate">
                            {subject.group === 'law' ? 'กฎหมาย & สอบสวน' : 'ทฤษฎี & งานตำรวจ'}
                          </p>
                        </div>
                      </div>

                      {summary && (
                        <span className="tnum inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--bg-tray)] text-[var(--text-secondary)] border border-[var(--border-subtle)] shrink-0">
                          <Clock className="w-3 h-3" />
                          {summary.readingTimeMinutes} นาที
                        </span>
                      )}
                    </div>

                    {guide ? (
                      <div className="rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] p-3 space-y-1">
                        <div className="text-[11px] font-semibold text-[var(--text-muted)]">
                          รูปแบบข้อสอบ
                        </div>
                        <p className="font-legal text-xs text-[var(--text-primary)] line-clamp-2">
                          {guide.examPattern}
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-[var(--text-muted)]">
                        {subject.description}
                      </p>
                    )}

                    {/* Top Hot Topics Preview */}
                    {topics.length > 0 && (
                      <ul className="space-y-1.5">
                        {topics.slice(0, 3).map((topic) => (
                          <li key={topic.id}>
                            <button
                              type="button"
                              onClick={() =>
                                onSelectSubject(subject.id, 'summary', topic.id)
                              }
                              className="w-full text-left px-2.5 py-2 rounded-[var(--r-sm)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                            >
                              <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                                {topic.title}
                              </span>
                              <span
                                className={`shrink-0 px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
                                  topic.frequency === 'high'
                                    ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                                    : 'bg-[var(--signal-subtle)] text-[var(--signal-text)]'
                                }`}
                              >
                                {topic.frequency === 'high' ? 'ออกบ่อย' : 'น่าออก'}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Direct Jump Buttons */}
                  <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectSubject(subject.id, 'summary')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[var(--r-tile)] bg-[var(--signal-primary)] hover:bg-[var(--signal-hover)] text-[var(--text-inverse)] text-xs font-medium transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>อ่านสรุป</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectSubject(subject.id, 'summary', 'po82')}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[var(--r-tile)] bg-[var(--bg-tray)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-subtle)] text-xs font-medium transition-colors cursor-pointer"
                    >
                      <Target className="w-3.5 h-3.5 text-[var(--signal-primary)]" />
                      <span>โผ 82</span>
                    </button>
                    {po82Count > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          onSelectSubject(subject.id, 'practice', firstPo82Q?.id)
                        }
                        title={`ฝึกทำโจทย์โผ 82 (${po82Count} ข้อ)`}
                        className="tnum inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-[var(--r-tile)] bg-[var(--bg-tray)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-[var(--border-subtle)] text-xs font-medium transition-colors cursor-pointer"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" />
                        <span>{po82Count}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Unified Hot Topics Feed */}
      {flatHotTopics.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
              รวมประเด็นโผ 82 ({flatHotTopics.length} หัวข้อ)
            </h2>
          </div>

          <div className="space-y-3">
            {flatHotTopics.map(({ subject, topic }) => {
              const isHigh = topic.frequency === 'high';
              return (
                <article
                  key={`${subject.id}-${topic.id}`}
                  className="surface-panel p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-[var(--r-sm)] text-[11px] font-semibold bg-[var(--bg-tray)] text-[var(--text-primary)] border border-[var(--border-subtle)]">
                        {subject.shortName}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          isHigh
                            ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                            : 'bg-[var(--signal-subtle)] text-[var(--signal-text)]'
                        }`}
                      >
                        {isHigh && <Flame className="w-3 h-3" />}
                        <span>{isHigh ? 'ออกบ่อยมาก' : 'น่าออก'}</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--bg-tray)] text-[var(--text-muted)]">
                        {FORMAT_LABELS[topic.examFormat]}
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                      {topic.title}
                    </h3>
                    <p className="font-legal text-xs sm:text-sm text-[var(--text-secondary)] line-clamp-2 max-w-3xl">
                      {topic.summary}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onSelectSubject(subject.id, 'summary', topic.id)
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[var(--r-tile)] bg-[var(--bg-tray)] hover:bg-[var(--signal-subtle)] text-[var(--text-primary)] hover:text-[var(--signal-text)] border border-[var(--border-subtle)] text-xs font-medium shrink-0 transition-colors cursor-pointer"
                  >
                    <span>เจาะประเด็นนี้</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
