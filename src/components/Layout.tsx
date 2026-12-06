import { useState, type ReactNode } from 'react';
import {
  LayoutDashboard,
  Menu,
  Scale,
  Search,
  Settings,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import type { SubjectData, SubjectId, UserStudyState } from '../types/study';
import { isCardDue } from '../utils/spacedRepetition';
import { getSubjectIcon, getSubjectTheme } from './subjectTheme';

interface LayoutProps {
  lawSubjects: SubjectData[];
  theorySubjects: SubjectData[];
  selectedSubjectId: SubjectId | null;
  studyState: UserStudyState;
  hasGeminiKey: boolean;
  onSelectDashboard: () => void;
  onSelectSubject: (subjectId: SubjectId) => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
  children: ReactNode;
}

function computeSubjectMastery(subject: SubjectData, masteredIds: Set<string>) {
  const total = subject.provisions.length;
  const mastered = subject.provisions.filter((p) => masteredIds.has(p.id)).length;
  const percent = total > 0 ? Math.round((mastered / total) * 100) : 0;
  return { mastered, total, percent };
}

function countDueCards(subject: SubjectData, studyState: UserStudyState): number {
  const now = Date.now();
  return subject.flashcards.filter((card) =>
    isCardDue(studyState.cardProgress[card.id], now),
  ).length;
}

export function Layout({
  lawSubjects,
  theorySubjects,
  selectedSubjectId,
  studyState,
  hasGeminiKey,
  onSelectDashboard,
  onSelectSubject,
  onOpenSearch,
  onOpenSettings,
  children,
}: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const masteredSet = new Set(studyState.masteredIds);

  const handleNavDashboard = () => {
    onSelectDashboard();
    setMobileMenuOpen(false);
  };

  const handleNavSubject = (id: SubjectId) => {
    onSelectSubject(id);
    setMobileMenuOpen(false);
  };

  const renderSubjectGroup = (title: string, subjects: SubjectData[]) => (
    <div className="space-y-1.5">
      <div className="px-3 pt-2 pb-1 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {title}
        </span>
        <span className="text-[11px] font-medium text-slate-400">
          {subjects.length} วิชา
        </span>
      </div>
      <ul className="space-y-1">
        {subjects.map((subject) => {
          const isActive = selectedSubjectId === subject.id;
          const theme = getSubjectTheme(subject);
          const Icon = getSubjectIcon(subject.id);
          const { mastered, total, percent } = computeSubjectMastery(
            subject,
            masteredSet,
          );
          const dueCount = countDueCards(subject, studyState);

          return (
            <li key={subject.id}>
              <button
                type="button"
                onClick={() => handleNavSubject(subject.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full text-left px-3 py-2.5 rounded-xl border transition-all flex items-center gap-2.5 group cursor-pointer ${
                  isActive
                    ? `${theme.activeNav} shadow-xs font-medium`
                    : 'border-transparent text-slate-700 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <span
                  className={`p-1.5 rounded-lg shrink-0 ${
                    isActive
                      ? `${theme.badgeBg} ${theme.iconText}`
                      : 'bg-slate-100 text-slate-500 group-hover:bg-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-sm truncate">{subject.shortName}</span>
                    <span
                      className={`text-[11px] px-1.5 py-0.5 rounded-full font-medium shrink-0 ${
                        percent === 100
                          ? 'bg-emerald-100 text-emerald-800'
                          : isActive
                            ? `${theme.badgeBg} ${theme.badgeText}`
                            : 'bg-slate-100 text-slate-600'
                      }`}
                      title={`จำตัวบทได้แล้ว ${mastered}/${total}`}
                    >
                      {mastered}/{total}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="h-1 flex-1 bg-slate-200/80 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${theme.progressBar}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    {dueCount > 0 && (
                      <span className="text-[10px] text-amber-700 font-medium shrink-0">
                        {dueCount} การ์ด
                      </span>
                    )}
                  </div>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80">
      {/* Brand Header */}
      <div className="p-4 border-b border-slate-200/80">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleNavDashboard}
            className="flex items-center gap-2.5 text-left group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center shadow-xs shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 leading-tight group-hover:text-indigo-700 transition-colors">
                RPCA 82 Study Hub
              </div>
              <div className="text-[11px] text-slate-500 font-medium">
                นรต.82 ปี 2 เทอม 2 (11 วิชา)
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="ปิดเมนู"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Global Search Button */}
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            onOpenSearch();
          }}
          className="mt-3.5 w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-100/80 hover:bg-slate-200/70 border border-slate-200/80 text-slate-600 text-xs transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-slate-500" />
            <span>ค้นหาตัวบท ฎีกา ข้อสอบ...</span>
          </span>
          <kbd className="px-1.5 py-0.5 text-[10px] font-semibold bg-white text-slate-500 border border-slate-200 rounded">
            Ctrl+K
          </kbd>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-4" aria-label="รายวิชาทั้งหมด">
        <button
          type="button"
          onClick={handleNavDashboard}
          aria-current={selectedSubjectId === null ? 'page' : undefined}
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
            selectedSubjectId === null
              ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
              : 'border-transparent text-slate-700 hover:bg-slate-100'
          }`}
        >
          <LayoutDashboard className="w-4 h-4 shrink-0" />
          <span>ภาพรวมทั้งหมด (Dashboard)</span>
        </button>

        {renderSubjectGroup('7 วิชากฎหมายและงานสอบสวน (รวม นอบอ แยกต่างหาก)', lawSubjects)}
        {renderSubjectGroup('4 วิชาทฤษฎี/งานตำรวจ', theorySubjects)}
      </nav>

      {/* Footer Settings */}
      <div className="p-3 border-t border-slate-200/80 bg-slate-50/60">
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            onOpenSettings();
          }}
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-white hover:shadow-2xs border border-transparent hover:border-slate-200 transition-all cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-slate-500" />
            <span>ตั้งค่า & สำรองข้อมูล</span>
          </span>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
              hasGeminiKey
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-slate-200/70 text-slate-600'
            }`}
          >
            <Sparkles className="w-2.5 h-2.5" />
            {hasGeminiKey ? 'AI พร้อม' : 'Offline'}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-76 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-80 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-3 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 rounded-lg text-slate-700 hover:bg-slate-100"
              aria-label="เปิดเมนูรายวิชา"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNavDashboard}
              className="flex items-center gap-2 min-w-0 text-left"
            >
              <Scale className="w-4 h-4 text-slate-900 shrink-0" />
              <span className="text-sm font-bold text-slate-900 truncate">
                RPCA 82 Study Hub
              </span>
            </button>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="ค้นหา (Ctrl+K)"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="ตั้งค่า"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
