import { useState, type ReactNode } from 'react';
import {
  BookOpenCheck,
  Flame,
  LayoutGrid,
  Menu,
  Search,
  Settings,
  Sparkles,
  Target,
  Timer,
  X,
} from 'lucide-react';
import { MUST_MEMORIZE_COUNT, type SubjectCatalogMeta } from '../data/subjectCatalog';
import type { CloudSyncStatus } from '../hooks/useCloudSync';
import type { ThemeMode } from '../hooks/useTheme';
import type { SubjectId, UserStudyState } from '../types/study';
import type { GlobalViewId } from '../utils/router';
import { isCardDue } from '../utils/spacedRepetition';
import { FocusToggle, RpcaSealMark, ThemeToggle } from './MotionPrimitives';
import { getSubjectCatalogCode } from './subjectTheme';

interface LayoutProps {
  lawSubjects: SubjectCatalogMeta[];
  theorySubjects: SubjectCatalogMeta[];
  globalView: GlobalViewId;
  selectedSubjectId: SubjectId | null;
  studyState: UserStudyState;
  hasGeminiKey: boolean;
  cloudSyncStatus?: CloudSyncStatus;
  theme: ThemeMode;
  isFocusMode: boolean;
  fullBleed?: boolean;
  onToggleTheme: () => void;
  onToggleFocusMode: () => void;
  onSelectDashboard: () => void;
  onSelectExamHub: () => void;
  onSelectPo82Hub: () => void;
  onSelectMustMemorize: () => void;
  onSelectExamToolkit: () => void;
  onSelectSubject: (subjectId: SubjectId) => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
  children: ReactNode;
}

function computeSubjectMastery(subject: SubjectCatalogMeta, masteredIds: Set<string>) {
  const total = subject.provisionIds.length;
  const mastered = subject.provisionIds.filter((id) => masteredIds.has(id)).length;
  const percent = total > 0 ? Math.round((mastered / total) * 100) : 0;
  return { mastered, total, percent };
}

function countDueCards(subject: SubjectCatalogMeta, studyState: UserStudyState): number {
  const now = Date.now();
  return subject.flashcardIds.filter((cardId) =>
    isCardDue(studyState.cardProgress[cardId], now),
  ).length;
}

export function Layout({
  lawSubjects,
  theorySubjects,
  globalView,
  selectedSubjectId,
  studyState,
  hasGeminiKey,
  cloudSyncStatus,
  theme,
  isFocusMode,
  fullBleed = false,
  onToggleTheme,
  onToggleFocusMode,
  onSelectDashboard,
  onSelectExamHub,
  onSelectPo82Hub,
  onSelectMustMemorize,
  onSelectExamToolkit,
  onSelectSubject,
  onOpenSearch,
  onOpenSettings,
  children,
}: LayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const masteredSet = new Set(studyState.masteredIds);

  const activeSubject = [...lawSubjects, ...theorySubjects].find(
    (s) => s.id === selectedSubjectId,
  );

  const handleNavDashboard = () => {
    onSelectDashboard();
    setDrawerOpen(false);
  };

  const handleNavExamHub = () => {
    onSelectExamHub();
    setDrawerOpen(false);
  };

  const handleNavPo82Hub = () => {
    onSelectPo82Hub();
    setDrawerOpen(false);
  };

  const handleNavMustMemorize = () => {
    onSelectMustMemorize();
    setDrawerOpen(false);
  };

  const handleNavExamToolkit = () => {
    onSelectExamToolkit();
    setDrawerOpen(false);
  };

  const handleNavSubject = (id: SubjectId) => {
    onSelectSubject(id);
    setDrawerOpen(false);
  };

  const renderDrawerGroup = (
    partLabel: string,
    title: string,
    subjects: SubjectCatalogMeta[],
  ) => (
    <div className="space-y-1.5">
      <div className="px-2 pt-2 pb-1.5 border-b border-[var(--border-medium)] flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2 min-w-0">
          <span className="font-mono text-[11px] font-bold tracking-wider uppercase text-[var(--accent-crimson-text)]">
            {partLabel}
          </span>
          <span className="text-xs font-bold text-[var(--text-primary)] truncate">
            {title}
          </span>
        </div>
        <span className="tnum font-mono text-[11px] text-[var(--text-muted)] shrink-0">
          {subjects.length} วิชา
        </span>
      </div>
      <ul className="space-y-1">
        {subjects.map((subject) => {
          const isActive = selectedSubjectId === subject.id;
          const catalogCode = getSubjectCatalogCode(subject.id);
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
                className={`w-full text-left px-3 py-2 rounded-[var(--r-tile)] border transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                  isActive
                    ? 'bg-[var(--bg-card)] border-[var(--border-strong)] border-l-[3px] border-l-[var(--signal-primary)] text-[var(--text-primary)] font-semibold'
                    : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                <div className="min-w-0 flex items-baseline gap-2">
                  <span className="font-mono text-[11px] font-semibold text-[var(--signal-text)] shrink-0">
                    {catalogCode}
                  </span>
                  <span className="text-sm truncate">{subject.shortName}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {dueCount > 0 && (
                    <span className="tnum font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-[var(--r-sm)] bg-[var(--accent-crimson-subtle)] text-[var(--accent-crimson-text)]">
                      {dueCount}
                    </span>
                  )}
                  <span
                    className={`tnum font-mono text-xs ${
                      percent === 100
                        ? 'text-emerald-700 dark:text-emerald-400 font-bold'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {mastered}/{total}
                  </span>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );

  const isDashboardActive =
    selectedSubjectId === null && globalView === 'dashboard';
  const isExamHubActive =
    selectedSubjectId === null && globalView === 'exam-hub';
  const isPo82Active = selectedSubjectId === null && globalView === 'po82-hub';
  const isMustMemorizeActive =
    selectedSubjectId === null && globalView === 'must-memorize';
  const isExamToolkitActive =
    selectedSubjectId === null && globalView === 'exam-toolkit';

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Theme-Aware Classical Editorial Publication Header (Light Ivory / Dark Obsidian) */}
      <header
        className={`sticky top-0 z-30 bg-[var(--bg-card)] text-[var(--text-primary)] border-b-2 border-[var(--border-strong)] shadow-[0_1px_0_var(--accent-brass)] transition-colors duration-200 ${
          isFocusMode ? 'opacity-90 hover:opacity-100' : 'opacity-100'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Left: Catalog Drawer + Editorial Publication Nameplate */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[var(--accent-brass)]/65 bg-[var(--bg-app)] hover:border-[var(--border-strong)] text-[var(--text-primary)] text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0"
              aria-label="เปิดสารบัญ 11 วิชา"
              title="เปิดสารบัญ 11 วิชา"
            >
              <Menu className="w-3.5 h-3.5 text-[var(--accent-brass)]" />
              <span className="hidden xl:inline">§ สารบัญ 11 วิชา</span>
            </button>

            <button
              type="button"
              onClick={handleNavDashboard}
              className="flex items-center gap-2 sm:gap-2.5 text-left group cursor-pointer shrink-0"
            >
              <RpcaSealMark className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
              <div className="whitespace-nowrap">
                <div className="font-editorial text-base sm:text-lg font-bold tracking-wide text-[var(--text-primary)] leading-none group-hover:text-[var(--signal-primary)] transition-colors">
                  <span className="sm:hidden">RPCA 82</span>
                  <span className="hidden sm:inline">RPCA LXXXII</span>
                </div>
                <div className="hidden sm:block font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--accent-brass-text)] mt-0.5">
                  LEGAL CODEX · TERM II
                </div>
              </div>
            </button>

            {activeSubject && isFocusMode && (
              <div className="hidden md:flex items-center gap-2 pl-3 border-l border-[var(--border-subtle)] whitespace-nowrap">
                <span className="font-mono text-xs font-bold text-[var(--accent-brass-text)]">
                  {getSubjectCatalogCode(activeSubject.id)}
                </span>
                <span className="text-sm font-semibold text-[var(--text-primary)] max-w-[180px] truncate">
                  {activeSubject.shortName}
                </span>
              </div>
            )}
          </div>

          {/* Center: Classical Wide-Spaced Editorial Section Index */}
          {!isFocusMode && (
            <nav
              className="hidden lg:flex items-center gap-4"
              aria-label="เมนูหลัก"
            >
              <button
                type="button"
                onClick={handleNavDashboard}
                aria-current={isDashboardActive ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 py-2 text-[13px] font-semibold tracking-wide whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  isDashboardActive
                    ? 'border-[var(--signal-primary)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-medium)]'
                }`}
              >
                <span>รายวิชา</span>
              </button>

              <button
                type="button"
                onClick={handleNavExamHub}
                aria-current={isExamHubActive ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 py-2 text-[13px] font-semibold tracking-wide whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  isExamHubActive
                    ? 'border-[var(--signal-primary)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-medium)]'
                }`}
              >
                <span>ศูนย์ฝึกสอบ</span>
              </button>

              <button
                type="button"
                onClick={handleNavPo82Hub}
                aria-current={isPo82Active ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 py-2 text-[13px] font-semibold tracking-wide whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  isPo82Active
                    ? 'border-[var(--signal-primary)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-medium)]'
                }`}
              >
                <span>คลังโผ 82</span>
              </button>

              <button
                type="button"
                onClick={handleNavMustMemorize}
                aria-current={isMustMemorizeActive ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 py-2 text-[13px] font-semibold tracking-wide whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  isMustMemorizeActive
                    ? 'border-[var(--accent-crimson)] text-[var(--accent-crimson-text)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--accent-crimson-text)] hover:border-[var(--accent-crimson)]/50'
                }`}
              >
                <span>มาตราออกสอบแน่ๆ</span>
                <span className="tnum font-mono text-[11px] font-bold px-1.5 py-0.25 bg-[var(--accent-crimson-subtle)] text-[var(--accent-crimson-text)] border border-[var(--accent-crimson)]/45">
                  {MUST_MEMORIZE_COUNT}
                </span>
              </button>

              <button
                type="button"
                onClick={handleNavExamToolkit}
                aria-current={isExamToolkitActive ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 py-2 text-[13px] font-semibold tracking-wide whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  isExamToolkitActive
                    ? 'border-[var(--signal-primary)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-medium)]'
                }`}
              >
                <span>คู่มือสอบ</span>
              </button>
            </nav>
          )}

          {/* Right: Quiet Editorial Utility Actions */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              className="inline-flex items-center gap-1.5 px-2 py-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] text-xs font-medium whitespace-nowrap transition-colors cursor-pointer"
              aria-label="ค้นหา (Ctrl+K)"
            >
              <Search className="w-3.5 h-3.5 text-[var(--accent-brass)]" />
              <span className="hidden xl:inline">ค้นหา</span>
            </button>

            <span className="hidden md:inline-block h-4 w-px bg-[var(--border-subtle)]" aria-hidden="true" />

            <div className="hidden md:block">
              <FocusToggle
                isFocusMode={isFocusMode}
                onToggle={onToggleFocusMode}
                compact={false}
                className="!bg-transparent hover:!bg-[var(--bg-hover)] !border-transparent whitespace-nowrap"
              />
            </div>
            <div className="md:hidden">
              <FocusToggle
                isFocusMode={isFocusMode}
                onToggle={onToggleFocusMode}
                compact
                className="!bg-transparent hover:!bg-[var(--bg-hover)] !border-transparent !px-1.5"
              />
            </div>

            <span className="hidden sm:inline-block h-4 w-px bg-[var(--border-subtle)]" aria-hidden="true" />

            <div className="hidden sm:block">
              <ThemeToggle
                theme={theme}
                onToggle={onToggleTheme}
                compact={false}
                className="!bg-[var(--bg-app)] hover:!bg-[var(--bg-hover)] !border-[var(--border-medium)] !text-[var(--text-primary)] whitespace-nowrap"
              />
            </div>
            <div className="sm:hidden">
              <ThemeToggle
                theme={theme}
                onToggle={onToggleTheme}
                compact
                className="!bg-[var(--bg-app)] hover:!bg-[var(--bg-hover)] !border-[var(--border-medium)] !text-[var(--text-primary)] !px-1.5"
              />
            </div>

            <button
              type="button"
              onClick={onOpenSettings}
              className="relative p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              aria-label="ตั้งค่าและสำรองข้อมูล"
              title="ตั้งค่าและสำรองข้อมูล"
            >
              <Settings className="w-4 h-4" />
              {(hasGeminiKey || cloudSyncStatus === 'synced') && (
                <span
                  aria-hidden="true"
                  className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-500"
                />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Slide-Over Academic Syllabus Drawer (Desktop & Mobile) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/55"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside
            className="relative z-50 w-88 max-w-[88vw] h-full bg-[var(--bg-tray)] border-r-2 border-[var(--border-strong)] flex flex-col"
            aria-label="สารบัญรายวิชาทั้งหมด"
          >
            <div className="p-4 bg-[#0D1620] text-[#FAF6EC] border-b border-[#C8A24A]/40 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <RpcaSealMark className="w-8 h-8 shrink-0" />
                <div>
                  <div className="font-editorial text-base font-bold text-[#FAF6EC]">
                    สารบัญหลักสูตร นรต.82
                  </div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#DFBA64]">
                    ปี 2 เทอม 2 · 11 รายวิชา
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 border border-white/20 text-[#CBD5E1] hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="ปิดสารบัญ"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={handleNavExamHub}
                  className={`col-span-2 px-2.5 py-2 border text-xs font-bold text-left flex items-center gap-1.5 cursor-pointer ${
                    isExamHubActive
                      ? 'bg-[var(--signal-subtle)] border-[var(--signal-primary)] text-[var(--signal-text)]'
                      : 'bg-[var(--bg-card)]/85 border-[var(--border-medium)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <Timer className="w-3.5 h-3.5 shrink-0 text-[var(--signal-primary)]" />
                  <span>ศูนย์ฝึกสอบ (ทวนวันนี้ · จำลองสอบ · นับถอยหลัง)</span>
                </button>
                <button
                  type="button"
                  onClick={handleNavDashboard}
                  className={`px-2.5 py-2 border text-xs font-semibold text-left flex items-center gap-1.5 cursor-pointer ${
                    isDashboardActive
                      ? 'bg-[var(--bg-card)] border-[var(--border-strong)] text-[var(--signal-text)]'
                      : 'bg-[var(--bg-card)]/70 border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                  <span>หน้าหลัก</span>
                </button>
                <button
                  type="button"
                  onClick={handleNavPo82Hub}
                  className={`px-2.5 py-2 border text-xs font-semibold text-left flex items-center gap-1.5 cursor-pointer ${
                    isPo82Active
                      ? 'bg-[var(--bg-card)] border-[var(--border-strong)] text-[var(--signal-text)]'
                      : 'bg-[var(--bg-card)]/70 border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Target className="w-3.5 h-3.5 shrink-0" />
                  <span>คลังโผ 82</span>
                </button>
                <button
                  type="button"
                  onClick={handleNavMustMemorize}
                  className={`px-2.5 py-2 border text-xs font-semibold text-left flex items-center gap-1.5 cursor-pointer ${
                    isMustMemorizeActive
                      ? 'bg-[var(--accent-crimson-subtle)] border-[var(--accent-crimson)] text-[var(--accent-crimson-text)]'
                      : 'bg-[var(--bg-card)]/70 border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-crimson-text)]'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5 shrink-0 text-[var(--accent-crimson)]" />
                  <span>32 มาตราแน่ๆ</span>
                </button>
                <button
                  type="button"
                  onClick={handleNavExamToolkit}
                  className={`px-2.5 py-2 border text-xs font-semibold text-left flex items-center gap-1.5 cursor-pointer ${
                    isExamToolkitActive
                      ? 'bg-[var(--bg-card)] border-[var(--border-strong)] text-[var(--signal-text)]'
                      : 'bg-[var(--bg-card)]/70 border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <BookOpenCheck className="w-3.5 h-3.5 shrink-0 text-[var(--accent-brass)]" />
                  <span>คู่มือข้อสอบ</span>
                </button>
              </div>

              {renderDrawerGroup('PART I', 'กฎหมาย & สอบสวน', lawSubjects)}
              {renderDrawerGroup('PART II', 'ทฤษฎี & งานตำรวจ', theorySubjects)}
            </div>

            <div className="p-3 bg-[var(--bg-card)] border-t border-[var(--border-medium)]">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onOpenSettings();
                }}
                className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Settings className="w-3.5 h-3.5" />
                  <span>ตั้งค่า & สำรองข้อมูล</span>
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 font-mono text-[10px] font-bold border ${
                    hasGeminiKey
                      ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-600/30'
                      : 'bg-[var(--bg-tray)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                  }`}
                >
                  <Sparkles className="w-2.5 h-2.5" />
                  {hasGeminiKey ? 'AI' : 'LOCAL'}
                </span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Canvas */}
      {fullBleed ? (
        <main className="flex-1 w-full">{children}</main>
      ) : (
        <main
          className={`flex-1 w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 transition-all duration-300 ${
            isFocusMode ? 'max-w-4xl' : 'max-w-7xl'
          }`}
        >
          {children}
        </main>
      )}
    </div>
  );
}
