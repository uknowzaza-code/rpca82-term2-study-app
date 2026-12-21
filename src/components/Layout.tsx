import { useState, type ReactNode } from 'react';
import {
  Flame,
  LayoutDashboard,
  Menu,
  Search,
  Settings,
  Shield,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { MUST_MEMORIZE_STATUTES } from '../data/mustMemorize';
import type { ThemeMode } from '../hooks/useTheme';
import type { SubjectData, SubjectId, UserStudyState } from '../types/study';
import { isCardDue } from '../utils/spacedRepetition';
import { FocusToggle, ThemeToggle } from './MotionPrimitives';
import { getSubjectIcon, getSubjectTheme } from './subjectTheme';

interface LayoutProps {
  lawSubjects: SubjectData[];
  theorySubjects: SubjectData[];
  globalView: 'dashboard' | 'po82-hub' | 'must-memorize';
  selectedSubjectId: SubjectId | null;
  studyState: UserStudyState;
  hasGeminiKey: boolean;
  theme: ThemeMode;
  isFocusMode: boolean;
  onToggleTheme: () => void;
  onToggleFocusMode: () => void;
  onSelectDashboard: () => void;
  onSelectPo82Hub: () => void;
  onSelectMustMemorize: () => void;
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
  globalView,
  selectedSubjectId,
  studyState,
  hasGeminiKey,
  theme,
  isFocusMode,
  onToggleTheme,
  onToggleFocusMode,
  onSelectDashboard,
  onSelectPo82Hub,
  onSelectMustMemorize,
  onSelectSubject,
  onOpenSearch,
  onOpenSettings,
  children,
}: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const masteredSet = new Set(studyState.masteredIds);

  const activeSubject = [...lawSubjects, ...theorySubjects].find(
    (s) => s.id === selectedSubjectId,
  );

  const handleNavDashboard = () => {
    onSelectDashboard();
    setMobileMenuOpen(false);
  };

  const handleNavPo82Hub = () => {
    onSelectPo82Hub();
    setMobileMenuOpen(false);
  };

  const handleNavMustMemorize = () => {
    onSelectMustMemorize();
    setMobileMenuOpen(false);
  };

  const handleNavSubject = (id: SubjectId) => {
    onSelectSubject(id);
    setMobileMenuOpen(false);
  };

  const renderSubjectGroup = (title: string, subjects: SubjectData[]) => (
    <div className="space-y-1">
      <div className="px-2.5 pt-2 pb-1 flex items-center justify-between">
        <span className="text-[11px] font-semibold text-[var(--text-muted)]">
          {title}
        </span>
        <span className="tnum text-[11px] font-medium text-[var(--text-muted)]">
          {subjects.length} วิชา
        </span>
      </div>
      <ul className="space-y-0.5">
        {subjects.map((subject) => {
          const isActive = selectedSubjectId === subject.id;
          const themeTokens = getSubjectTheme(subject);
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
                className={`w-full text-left px-2.5 py-2 rounded-[var(--r-tile)] border transition-colors flex items-center gap-2.5 group cursor-pointer ${
                  isActive
                    ? `${themeTokens.activeNav} font-medium`
                    : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span
                  className={`p-1.5 rounded-[var(--r-sm)] shrink-0 border transition-colors ${
                    isActive
                      ? `${themeTokens.badgeBg} ${themeTokens.border} ${themeTokens.iconText}`
                      : 'bg-[var(--bg-tray)] border-transparent text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[13px] truncate">{subject.shortName}</span>
                    <span
                      className={`tnum text-[10px] px-1.5 py-0.5 rounded-full font-semibold shrink-0 ${
                        percent === 100
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : isActive
                            ? 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                            : 'bg-[var(--bg-tray)] text-[var(--text-muted)]'
                      }`}
                      title={`จำตัวบทได้แล้ว ${mastered}/${total}`}
                    >
                      {mastered}/{total}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="h-1 flex-1 bg-[var(--bg-tray)] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300 bg-[var(--signal-primary)]"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    {dueCount > 0 && (
                      <span className="tnum text-[10px] text-amber-700 dark:text-amber-300 font-medium shrink-0">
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
    <div className="flex flex-col h-full bg-[var(--bg-card)] border-r border-[var(--border-subtle)]">
      {/* Brand Header */}
      <div className="p-4 border-b border-[var(--border-subtle)]">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleNavDashboard}
            className="flex items-center gap-2.5 text-left group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-[var(--r-tile)] bg-[var(--signal-primary)] text-[var(--text-inverse)] flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-[var(--text-primary)] leading-tight group-hover:text-[var(--signal-primary)] transition-colors">
                RPCA 82 Study Hub
              </div>
              <div className="tnum text-[11px] text-[var(--text-muted)] font-medium">
                นรต.82 ปี 2 เทอม 2 • 11 วิชา
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-[var(--r-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] cursor-pointer"
            aria-label="ปิดเมนู"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Global Search Trigger */}
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            onOpenSearch();
          }}
          className="mt-3.5 w-full flex items-center justify-between px-3 py-2 rounded-[var(--r-tile)] bg-[var(--bg-tray)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            <span>ค้นหาสรุป ตัวบท ฎีกา...</span>
          </span>
          <kbd className="tnum px-1.5 py-0.5 text-[10px] font-semibold bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)] rounded-[var(--r-sm)]">
            Ctrl+K
          </kbd>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-4" aria-label="รายวิชาทั้งหมด">
        <div className="space-y-1">
          <button
            type="button"
            onClick={handleNavDashboard}
            aria-current={
              selectedSubjectId === null && globalView === 'dashboard'
                ? 'page'
                : undefined
            }
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-[var(--r-tile)] text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
              selectedSubjectId === null && globalView === 'dashboard'
                ? 'bg-[var(--signal-primary)] text-[var(--text-inverse)] border-transparent'
                : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <LayoutDashboard className="w-4 h-4 shrink-0" />
            <span>หน้าหลัก (ภาพรวม)</span>
          </button>

          <button
            type="button"
            onClick={handleNavPo82Hub}
            aria-current={
              selectedSubjectId === null && globalView === 'po82-hub'
                ? 'page'
                : undefined
            }
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-[var(--r-tile)] text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
              selectedSubjectId === null && globalView === 'po82-hub'
                ? 'bg-[var(--signal-primary)] text-[var(--text-inverse)] border-transparent'
                : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Target className="w-4 h-4 shrink-0" />
            <span>คลังสรุป & โผ 82</span>
          </button>

          <button
            type="button"
            onClick={handleNavMustMemorize}
            aria-current={
              selectedSubjectId === null && globalView === 'must-memorize'
                ? 'page'
                : undefined
            }
            className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-[var(--r-tile)] text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
              selectedSubjectId === null && globalView === 'must-memorize'
                ? 'bg-[var(--signal-primary)] text-[var(--text-inverse)] border-transparent'
                : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Flame className="w-4 h-4 shrink-0 text-amber-500" />
              <span className="truncate">มาตราออกสอบแน่ๆ</span>
            </span>
            <span
              className={`tnum px-1.5 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                selectedSubjectId === null && globalView === 'must-memorize'
                  ? 'bg-white/20 text-white'
                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
              }`}
            >
              {MUST_MEMORIZE_STATUTES.length}
            </span>
          </button>
        </div>

        {renderSubjectGroup('กฎหมาย & สอบสวน (7)', lawSubjects)}
        {renderSubjectGroup('ทฤษฎี & งานตำรวจ (4)', theorySubjects)}
      </nav>

      {/* Footer Settings */}
      <div className="p-3 border-t border-[var(--border-subtle)] bg-[var(--bg-tray)]/50">
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            onOpenSettings();
          }}
          className="w-full flex items-center justify-between px-3 py-2 rounded-[var(--r-tile)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] border border-transparent hover:border-[var(--border-subtle)] transition-all cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-[var(--text-muted)]" />
            <span>ตั้งค่า & สำรองข้อมูล</span>
          </span>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
              hasGeminiKey
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-[var(--bg-tray)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
            }`}
          >
            <Sparkles className="w-2.5 h-2.5" />
            {hasGeminiKey ? 'AI พร้อม' : 'Offline'}
          </span>
        </button>
      </div>
    </div>
  );

  const pageLabel = activeSubject
    ? activeSubject.shortName
    : globalView === 'must-memorize'
      ? 'มาตราออกสอบแน่ๆ'
      : globalView === 'po82-hub'
        ? 'คลังสรุป & โผ 82'
        : 'หน้าหลัก';

  return (
    <div className="min-h-screen flex bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Desktop Sidebar (collapses smoothly in Focus Mode without trapping focus) */}
      <aside
        aria-hidden={isFocusMode}
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-300 ease-out ${
          isFocusMode
            ? 'w-0 opacity-0 invisible pointer-events-none overflow-hidden'
            : 'w-76 opacity-100 visible'
        }`}
      >
        <div className="w-76 h-full">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-40 w-80 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Bar */}
        <header
          className={`sticky top-0 z-30 border-b border-[var(--border-subtle)] px-3 sm:px-6 py-2.5 flex items-center justify-between gap-3 transition-opacity duration-200 bg-[var(--bg-app)]/90 backdrop-blur-md ${
            isFocusMode ? 'opacity-85 hover:opacity-100' : 'opacity-100'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-[var(--r-sm)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
              aria-label="เปิดเมนูรายวิชา"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={handleNavDashboard}
                className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors hidden sm:inline cursor-pointer"
              >
                RPCA 82
              </button>
              <span className="text-[var(--text-muted)] hidden sm:inline">/</span>
              <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                {pageLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-[var(--r-tile)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs transition-colors cursor-pointer"
              aria-label="ค้นหา (Ctrl+K)"
            >
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              <span className="hidden md:inline">ค้นหา</span>
              <kbd className="tnum hidden sm:inline px-1.5 py-0.5 text-[10px] font-semibold bg-[var(--bg-tray)] text-[var(--text-muted)] rounded-[var(--r-sm)]">
                Ctrl+K
              </kbd>
            </button>

            <FocusToggle
              isFocusMode={isFocusMode}
              onToggle={onToggleFocusMode}
              compact={false}
              className="hidden sm:inline-flex"
            />
            <FocusToggle
              isFocusMode={isFocusMode}
              onToggle={onToggleFocusMode}
              compact
              className="sm:hidden"
            />

            <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />

            <button
              type="button"
              onClick={onOpenSettings}
              className="relative p-2 rounded-[var(--r-tile)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              aria-label="ตั้งค่าและสำรองข้อมูล"
              title="ตั้งค่าและสำรองข้อมูล"
            >
              <Settings className="w-4 h-4" />
              {hasGeminiKey && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500"
                />
              )}
            </button>
          </div>
        </header>

        <main
          className={`flex-1 p-4 sm:p-6 lg:p-8 w-full mx-auto transition-all duration-300 ${
            isFocusMode ? 'max-w-5xl' : 'max-w-7xl'
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
