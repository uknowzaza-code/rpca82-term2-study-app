import {
  ArrowRight,
  BookMarked,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Layers,
  Scale,
  Search,
  Star,
} from 'lucide-react';
import type { SubjectData, SubjectId, UserStudyState } from '../types/study';
import { isCardDue } from '../utils/spacedRepetition';
import { getSubjectIcon, getSubjectTheme, type SubjectTabId } from './subjectTheme';

interface DashboardViewProps {
  lawSubjects: SubjectData[];
  theorySubjects: SubjectData[];
  studyState: UserStudyState;
  onSelectSubject: (subjectId: SubjectId, initialTab?: SubjectTabId) => void;
  onOpenSearch: () => void;
}

export function DashboardView({
  lawSubjects,
  theorySubjects,
  studyState,
  onSelectSubject,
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
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-900 text-white">
              {badgeLabel}
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              {heading}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">{subheading}</p>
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

          return (
            <article
              key={subject.id}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${theme.badgeBg} ${theme.border} ${theme.iconText}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-slate-900 truncate">
                        {subject.shortName}
                      </h3>
                      <p className="text-xs text-slate-500 truncate">
                        {subject.name}
                      </p>
                    </div>
                  </div>
                  {dueCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
                      ครบกำหนด {dueCount}
                    </span>
                  )}
                </div>

                <p className="mt-3 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {subject.description}
                </p>

                {/* Metrics Strip */}
                <div className="mt-4 grid grid-cols-4 gap-1.5 text-center">
                  <div className="rounded-lg bg-slate-50 px-1.5 py-1.5 border border-slate-100">
                    <div className="text-xs font-bold text-slate-800">
                      {subject.provisions.length}
                    </div>
                    <div className="text-[10px] text-slate-500">ตัวบท</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 px-1.5 py-1.5 border border-slate-100">
                    <div className="text-xs font-bold text-slate-800">
                      {subject.dikas.length}
                    </div>
                    <div className="text-[10px] text-slate-500">ฎีกา</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 px-1.5 py-1.5 border border-slate-100">
                    <div className="text-xs font-bold text-slate-800">
                      {subject.flashcards.length}
                    </div>
                    <div className="text-[10px] text-slate-500">การ์ด</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 px-1.5 py-1.5 border border-slate-100">
                    <div className="text-xs font-bold text-slate-800">
                      {subject.questions.length}
                    </div>
                    <div className="text-[10px] text-slate-500">โจทย์</div>
                  </div>
                </div>

                {/* Mastery Progress */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-500 font-medium">
                      ความคืบหน้าตัวบท
                    </span>
                    <span className="font-semibold text-slate-800">
                      {masteredCount}/{totalCount} ({percent}%)
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${theme.progressBar}`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectSubject(subject.id, 'statutes')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>เข้าเรียน</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSubject(subject.id, 'flashcards')}
                  className="px-2.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors cursor-pointer"
                  title="ทบทวน Flashcard"
                >
                  <Layers className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSubject(subject.id, 'practice')}
                  className="px-2.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors cursor-pointer"
                  title="ฝึกทำโจทย์"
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
      {/* Hero Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 text-white p-6 sm:p-8 shadow-lg border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-medium border border-white/10">
              <Scale className="w-3.5 h-3.5" />
              <span>Royal Police Cadet Academy — Class 82</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              RPCA 82 Study Hub — นรต.82 ปี 2 เทอม 2
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              คลังเตรียมสอบครบทั้ง 11 วิชา: ตัวบทเต็ม-ตัวบทย่อแบบ Cloze ท่องจำไว,
              ฎีกาและกรณีศึกษา, Flashcard ระบบ SM-2 และระบบตรวจคำตอบอัตนัย/ปรนัย
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium border border-white/15 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>ค้นหาด่วน (Ctrl+K)</span>
            </button>
            {nextDueSubject && (
              <button
                type="button"
                onClick={() => onSelectSubject(nextDueSubject.id, 'flashcards')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-semibold transition-colors shadow-sm cursor-pointer"
              >
                <span>ทบทวน Flashcard ({dueFlashcards})</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Summary Stats */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-white/8 border border-white/10 p-4">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>ความจำตัวบททั้งหมด</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="mt-2 text-2xl font-bold">{masteryPercent}%</div>
            <div className="mt-1 text-xs text-slate-400">
              {masteredProvisions} จาก {totalProvisions} ตัวบท/หลัก
            </div>
          </div>

          <div className="rounded-2xl bg-white/8 border border-white/10 p-4">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Flashcard ถึงกำหนดวันนี้</span>
              <Layers className="w-4 h-4 text-amber-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-amber-300">
              {dueFlashcards}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              จากทั้งหมด {totalFlashcards} การ์ด
            </div>
          </div>

          <div className="rounded-2xl bg-white/8 border border-white/10 p-4">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>โจทย์ฝึกหัดที่ทำแล้ว</span>
              <BookMarked className="w-4 h-4 text-sky-400" />
            </div>
            <div className="mt-2 text-2xl font-bold">
              {answeredQuestionCount}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              จากคลังข้อสอบ {totalQuestions} ข้อ
            </div>
          </div>

          <div className="rounded-2xl bg-white/8 border border-white/10 p-4">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>รายการที่ปักดาวไว้</span>
              <Star className="w-4 h-4 text-yellow-400" />
            </div>
            <div className="mt-2 text-2xl font-bold">
              {studyState.starredIds.length}
            </div>
            <div className="mt-1 text-xs text-slate-400">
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
