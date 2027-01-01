import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ClipboardCheck,
  Compass,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Layers,
  Scale,
  Search,
} from 'lucide-react';
import type {
  CardProgress,
  PracticeQuestion,
  SubjectData,
  TopicConfidence,
  UserStudyState,
} from '../types/study';
import { isCardDue } from '../utils/spacedRepetition';
import { AnswerChecker } from './AnswerChecker';
import { DikaExplorer } from './DikaExplorer';
import { FlashcardStudio } from './FlashcardStudio';
import { RubberTabs, SpringCounter } from './MotionPrimitives';
import { StatuteViewer } from './StatuteViewer';
import { SummaryStudio } from './SummaryStudio';
import {
  getSubjectCatalogCode,
  getSubjectIcon,
  getSubjectTerminology,
  getSubjectTheme,
  type SubjectTabId,
} from './subjectTheme';

interface SubjectWorkspaceProps {
  subject: SubjectData;
  activeTab: SubjectTabId;
  selectedItemId?: string;
  studyState: UserStudyState;
  geminiApiKey: string;
  isModalOpen: boolean;
  onBackDashboard: () => void;
  onChangeTab: (tab: SubjectTabId, itemId?: string) => void;
  onToggleMastered: (id: string) => void;
  onToggleStarred: (id: string) => void;
  onSaveNote: (id: string, note: string) => void;
  onAddCustomHighlight: (id: string, phrase: string) => void;
  onRemoveCustomHighlight: (id: string, phrase: string) => void;
  onSaveCardProgress: (cardId: string, progress: CardProgress) => void;
  onSaveQuizScore: (questionId: string, scorePercent: number) => void;
  onSaveCustomQuestion: (question: PracticeQuestion) => void;
  onDeleteCustomQuestion: (questionId: string) => void;
  onSetTopicConfidence: (sectionId: string, level: TopicConfidence) => void;
  onOpenSettings: () => void;
}

function getFileExtensionBadge(filename: string): {
  ext: string;
  badgeClass: string;
} {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.pdf')) {
    return {
      ext: 'PDF',
      badgeClass:
        'bg-rose-500/12 text-rose-800 dark:text-rose-300 border-rose-500/25',
    };
  }
  if (lower.endsWith('.pptx') || lower.endsWith('.ppt')) {
    return {
      ext: 'PPTX',
      badgeClass:
        'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/25',
    };
  }
  if (lower.endsWith('.docx') || lower.endsWith('.doc')) {
    return {
      ext: 'DOC',
      badgeClass:
        'bg-blue-500/12 text-blue-800 dark:text-blue-300 border-blue-500/25',
    };
  }
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    return {
      ext: 'XLSX',
      badgeClass:
        'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-500/25',
    };
  }
  return {
    ext: 'FILE',
    badgeClass:
      'bg-[var(--bg-tray)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
  };
}

export function SubjectWorkspace({
  subject,
  activeTab,
  selectedItemId,
  studyState,
  geminiApiKey,
  isModalOpen,
  onBackDashboard,
  onChangeTab,
  onToggleMastered,
  onToggleStarred,
  onSaveNote,
  onAddCustomHighlight,
  onRemoveCustomHighlight,
  onSaveCardProgress,
  onSaveQuizScore,
  onSaveCustomQuestion,
  onDeleteCustomQuestion,
  onSetTopicConfidence,
  onOpenSettings,
}: SubjectWorkspaceProps) {
  const [sourceFilter, setSourceFilter] = useState('');
  const theme = getSubjectTheme(subject);
  const terms = getSubjectTerminology(subject);
  const Icon = getSubjectIcon(subject.id);

  const masteredSet = new Set(studyState.masteredIds);
  const masteredCount = subject.provisions.filter((p) =>
    masteredSet.has(p.id),
  ).length;
  const totalCount = subject.provisions.length;
  const masteryPercent =
    totalCount > 0 ? Math.round((masteredCount / totalCount) * 100) : 0;

  const dueCount = subject.flashcards.filter((card) =>
    isCardDue(studyState.cardProgress[card.id]),
  ).length;

  const summaryBadgeCount =
    (subject.conceptSummary?.sections.length ?? 0) +
    (subject.po82Guide?.hotTopics.length ?? 0);

  const tabs = useMemo(
    () => [
      {
        id: 'summary' as const,
        label: 'สรุป & โผ 82',
        icon: Compass,
        count: summaryBadgeCount > 0 ? summaryBadgeCount : undefined,
      },
      {
        id: 'statutes' as const,
        label: terms.statuteTabLabel,
        icon: BookOpen,
        count: subject.provisions.length,
      },
      {
        id: 'dikas' as const,
        label: terms.dikaTabLabel,
        icon: Scale,
        count: subject.dikas.length,
      },
      {
        id: 'flashcards' as const,
        label: 'Flashcard',
        icon: Layers,
        count: subject.flashcards.length,
        badge: dueCount > 0 ? `ถึงกำหนด ${dueCount}` : undefined,
      },
      {
        id: 'practice' as const,
        label: 'ฝึกทำโจทย์',
        icon: ClipboardCheck,
        count: subject.questions.length,
      },
      {
        id: 'sources' as const,
        label: 'เอกสารต้นทาง',
        icon: FolderOpen,
        count: subject.sourceFiles.length,
      },
    ],
    [
      summaryBadgeCount,
      terms.statuteTabLabel,
      terms.dikaTabLabel,
      subject.provisions.length,
      subject.dikas.length,
      subject.flashcards.length,
      subject.questions.length,
      subject.sourceFiles.length,
      dueCount,
    ],
  );

  const filteredSourceFiles = subject.sourceFiles.filter((file) =>
    sourceFilter.trim()
      ? file.toLowerCase().includes(sourceFilter.trim().toLowerCase())
      : true,
  );

  return (
    <div className="space-y-5">
      {/* Subject Header Card */}
      <header className={`surface-card border-t-[3px] ${theme.spineColor} p-5 sm:p-6 space-y-4`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <button
              type="button"
              onClick={onBackDashboard}
              className="mt-0.5 p-2 rounded-[var(--r-tile)] bg-[var(--bg-tray)] border border-[var(--border-medium)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
              aria-label="กลับหน้าภาพรวม"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div
              className={`w-12 h-12 rounded-[var(--r-panel)] flex items-center justify-center shrink-0 border ${theme.badgeBg} ${theme.border} ${theme.iconText}`}
            >
              <Icon className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-bold tracking-wider px-2 py-0.5 rounded-[var(--r-sm)] bg-[var(--bg-tray)] border border-[var(--border-medium)] text-[var(--text-primary)]">
                  {getSubjectCatalogCode(subject.id)}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-[var(--r-sm)] text-[11px] font-semibold border ${theme.badgeBg} ${theme.badgeText} ${theme.border}`}
                >
                  {subject.group === 'law'
                    ? 'กลุ่มกฎหมาย & งานสอบสวน'
                    : 'กลุ่มทฤษฎี & งานตำรวจ'}
                </span>
                {subject.conceptSummary && (
                  <span className="tnum font-mono text-[11px] text-[var(--text-muted)]">
                    ~{subject.conceptSummary.readingTimeMinutes} นาที
                  </span>
                )}
              </div>
              <h1 className="font-editorial text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                {subject.name}
              </h1>
              <p className="font-legal text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                {subject.description}
              </p>
            </div>
          </div>

          {/* Mastery Mini Ledger */}
          <div className="md:w-64 p-3.5 rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-medium)] shrink-0 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--text-secondary)] font-medium">
                {terms.masteredLabel}
              </span>
              <span className="tnum font-mono font-bold text-[var(--text-primary)]">
                {masteredCount}/{totalCount} (
                <SpringCounter value={masteryPercent} suffix="%" />)
              </span>
            </div>
            <div className="h-1.5 bg-[var(--bg-card)] border border-[var(--border-subtle)] overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${theme.progressBar}`}
                style={{ width: `${masteryPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* 6 Tabs with D3 Motion RubberTabs */}
        <div className="pt-2 border-t border-[var(--border-subtle)]">
          <RubberTabs
            tabs={tabs}
            activeTab={activeTab}
            onChange={(tabId) => onChangeTab(tabId)}
            ariaLabel="เครื่องมือเรียนประจำวิชา"
          />
        </div>
      </header>

      {/* Tab Content */}
      {activeTab === 'summary' && (
        <SummaryStudio
          subject={subject}
          selectedItemId={selectedItemId}
          masteredIds={studyState.masteredIds}
          topicConfidence={studyState.topicConfidence}
          onToggleMastered={onToggleMastered}
          onSetTopicConfidence={onSetTopicConfidence}
          onJumpToTab={onChangeTab}
        />
      )}

      {activeTab === 'statutes' && (
        <StatuteViewer
          provisions={subject.provisions}
          dikas={subject.dikas}
          studyState={studyState}
          selectedItemId={selectedItemId}
          hasStatutes={terms.hasStatutes}
          hasRealDikas={terms.hasRealDikas}
          onToggleMastered={onToggleMastered}
          onToggleStarred={onToggleStarred}
          onSaveNote={onSaveNote}
          onAddCustomHighlight={onAddCustomHighlight}
          onRemoveCustomHighlight={onRemoveCustomHighlight}
          onJumpToDika={(dikaId) => onChangeTab('dikas', dikaId)}
        />
      )}

      {activeTab === 'dikas' && (
        <DikaExplorer
          dikas={subject.dikas}
          studyState={studyState}
          selectedItemId={selectedItemId}
          hasStatutes={terms.hasStatutes}
          hasRealDikas={terms.hasRealDikas}
          onToggleMastered={onToggleMastered}
          onToggleStarred={onToggleStarred}
        />
      )}

      {activeTab === 'flashcards' && (
        <FlashcardStudio
          flashcards={subject.flashcards}
          studyState={studyState}
          isModalOpen={isModalOpen}
          hasStatutes={terms.hasStatutes}
          hasRealDikas={terms.hasRealDikas}
          onSaveCardProgress={onSaveCardProgress}
        />
      )}

      {activeTab === 'practice' && (
        <AnswerChecker
          subject={subject}
          questions={subject.questions}
          studyState={studyState}
          geminiApiKey={geminiApiKey}
          selectedItemId={selectedItemId}
          hasStatutes={terms.hasStatutes}
          onSaveQuizScore={onSaveQuizScore}
          onSaveCustomQuestion={onSaveCustomQuestion}
          onDeleteCustomQuestion={onDeleteCustomQuestion}
          onOpenSettings={onOpenSettings}
        />
      )}

      {activeTab === 'sources' && (
        <section className="surface-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div className="space-y-1">
              <h2 className="tnum text-base sm:text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                <FolderOpen className="w-5 h-5 text-[var(--signal-primary)]" />
                <span>ดัชนีเอกสารต้นทาง ({subject.sourceFiles.length} ไฟล์)</span>
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                เอกสารประกอบการสอน สไลด์ และคลังข้อสอบจาก Google Drive ประจำวิชา{' '}
                {subject.shortName}
              </p>
            </div>

            <div className="relative sm:w-72">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                placeholder="ค้นหาชื่อไฟล์..."
                className="w-full pl-9 pr-3 py-2 rounded-[var(--r-tile)] bg-[var(--bg-input)] border border-[var(--border-medium)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </div>
          </div>

          {filteredSourceFiles.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--text-muted)]">
              ไม่พบชื่อไฟล์ที่ตรงกับคำค้น
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {filteredSourceFiles.map((file, idx) => {
                const badge = getFileExtensionBadge(file);
                return (
                  <li
                    key={`${file}-${idx}`}
                    className="py-3 flex items-center justify-between gap-3 hover:bg-[var(--bg-hover)] px-2 rounded-[var(--r-tile)] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="tnum text-xs font-semibold text-[var(--text-muted)] w-6 text-right shrink-0">
                        {idx + 1}.
                      </span>
                      {badge.ext === 'XLSX' ? (
                        <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <FileText className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                      )}
                      <span className="text-sm text-[var(--text-primary)] font-medium truncate">
                        {file}
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-[var(--r-sm)] text-[10px] font-bold border shrink-0 ${badge.badgeClass}`}
                    >
                      {badge.ext}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Quick links to study tabs */}
          <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onChangeTab('summary')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--r-tile)] bg-[var(--bg-tray)] hover:bg-[var(--bg-hover)] text-xs font-medium text-[var(--text-primary)] border border-[var(--border-subtle)] cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>กลับไปหน้าสรุป & โผ 82</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('statutes')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--r-tile)] bg-[var(--bg-tray)] hover:bg-[var(--bg-hover)] text-xs font-medium text-[var(--text-primary)] border border-[var(--border-subtle)] cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{terms.hasStatutes ? 'อ่านตัวบท' : 'อ่านหลักสำคัญ'}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('dikas')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--r-tile)] bg-[var(--bg-tray)] hover:bg-[var(--bg-hover)] text-xs font-medium text-[var(--text-primary)] border border-[var(--border-subtle)] cursor-pointer"
            >
              <Scale className="w-3.5 h-3.5" />
              <span>{terms.hasRealDikas ? 'ดูฎีกา/กรณีศึกษา' : 'ดูกรณีศึกษา'}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('flashcards')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--r-tile)] bg-[var(--bg-tray)] hover:bg-[var(--bg-hover)] text-xs font-medium text-[var(--text-primary)] border border-[var(--border-subtle)] cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>ทบทวน Flashcard</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('practice')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--r-tile)] bg-[var(--bg-tray)] hover:bg-[var(--bg-hover)] text-xs font-medium text-[var(--text-primary)] border border-[var(--border-subtle)] cursor-pointer"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>ฝึกทำโจทย์</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
