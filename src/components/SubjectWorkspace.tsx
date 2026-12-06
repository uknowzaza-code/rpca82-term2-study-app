import { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ClipboardCheck,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Layers,
  Scale,
  Search,
} from 'lucide-react';
import type { CardProgress, SubjectData, UserStudyState } from '../types/study';
import { isCardDue } from '../utils/spacedRepetition';
import { AnswerChecker } from './AnswerChecker';
import { DikaExplorer } from './DikaExplorer';
import { FlashcardStudio } from './FlashcardStudio';
import { StatuteViewer } from './StatuteViewer';
import {
  getSubjectIcon,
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
  onOpenSettings: () => void;
}

function getFileExtensionBadge(filename: string): {
  ext: string;
  badgeClass: string;
} {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.pdf')) {
    return { ext: 'PDF', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' };
  }
  if (lower.endsWith('.pptx') || lower.endsWith('.ppt')) {
    return { ext: 'PPTX', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200' };
  }
  if (lower.endsWith('.docx') || lower.endsWith('.doc')) {
    return { ext: 'DOC', badgeClass: 'bg-blue-50 text-blue-700 border-blue-200' };
  }
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    return {
      ext: 'XLSX',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  }
  return { ext: 'FILE', badgeClass: 'bg-slate-100 text-slate-600 border-slate-200' };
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
  onOpenSettings,
}: SubjectWorkspaceProps) {
  const [sourceFilter, setSourceFilter] = useState('');
  const theme = getSubjectTheme(subject);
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

  const tabs: Array<{
    id: SubjectTabId;
    emoji: string;
    label: string;
    count: number;
    highlightCount?: number;
  }> = [
    {
      id: 'statutes',
      emoji: '📖',
      label: 'ตัวบท & ตัวบทย่อ',
      count: subject.provisions.length,
    },
    {
      id: 'dikas',
      emoji: '⚖️',
      label: 'ฎีกา / กรณีศึกษา',
      count: subject.dikas.length,
    },
    {
      id: 'flashcards',
      emoji: '🗂️',
      label: 'Flashcard',
      count: subject.flashcards.length,
      highlightCount: dueCount,
    },
    {
      id: 'practice',
      emoji: '✍️',
      label: 'ฝึกทำโจทย์ & ตรวจคำตอบ',
      count: subject.questions.length,
    },
    {
      id: 'sources',
      emoji: '📂',
      label: 'เอกสารต้นทาง',
      count: subject.sourceFiles.length,
    },
  ];

  const filteredSourceFiles = subject.sourceFiles.filter((file) =>
    sourceFilter.trim()
      ? file.toLowerCase().includes(sourceFilter.trim().toLowerCase())
      : true,
  );

  return (
    <div className="space-y-5">
      {/* Subject Header Card */}
      <header className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <button
              type="button"
              onClick={onBackDashboard}
              className="mt-0.5 p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer shrink-0"
              aria-label="กลับหน้าภาพรวม"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${theme.badgeBg} ${theme.border} ${theme.iconText}`}
            >
              <Icon className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${theme.badgeBg} ${theme.badgeText} ${theme.border}`}
                >
                  {subject.group === 'law'
                    ? 'กลุ่มกฎหมาย & งานสอบสวน'
                    : 'กลุ่มทฤษฎี & งานตำรวจ'}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  {subject.shortName}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                {subject.name}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {subject.description}
              </p>
            </div>
          </div>

          {/* Mastery Mini Card */}
          <div className="md:w-64 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 shrink-0 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 font-medium">จำตัวบทได้แล้ว</span>
              <span className="font-bold text-slate-900">
                {masteredCount}/{totalCount} ({masteryPercent}%)
              </span>
            </div>
            <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${theme.progressBar}`}
                style={{ width: `${masteryPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* 5 Tabs */}
        <nav
          className="flex flex-wrap gap-2 pt-2 border-t border-slate-100"
          aria-label="เครื่องมือเรียนประจำวิชา"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium border transition-all cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span aria-hidden="true">{tab.emoji}</span>
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] font-semibold ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {tab.count}
                </span>
                {typeof tab.highlightCount === 'number' &&
                  tab.highlightCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-400 text-slate-950">
                      ถึงกำหนด {tab.highlightCount}
                    </span>
                  )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Tab Content */}
      {activeTab === 'statutes' && (
        <StatuteViewer
          provisions={subject.provisions}
          dikas={subject.dikas}
          studyState={studyState}
          selectedItemId={selectedItemId}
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
          onToggleMastered={onToggleMastered}
          onToggleStarred={onToggleStarred}
        />
      )}

      {activeTab === 'flashcards' && (
        <FlashcardStudio
          flashcards={subject.flashcards}
          studyState={studyState}
          isModalOpen={isModalOpen}
          onSaveCardProgress={onSaveCardProgress}
        />
      )}

      {activeTab === 'practice' && (
        <AnswerChecker
          questions={subject.questions}
          studyState={studyState}
          geminiApiKey={geminiApiKey}
          selectedItemId={selectedItemId}
          onSaveQuizScore={onSaveQuizScore}
          onOpenSettings={onOpenSettings}
        />
      )}

      {activeTab === 'sources' && (
        <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <FolderOpen className="w-5 h-5 text-indigo-600" />
                <span>ดัชนีเอกสารต้นทาง ({subject.sourceFiles.length} ไฟล์)</span>
              </h2>
              <p className="text-xs text-slate-500">
                เอกสารประกอบการสอน สไลด์ และคลังข้อสอบจาก Google Drive ประจำวิชา{' '}
                {subject.shortName}
              </p>
            </div>

            <div className="relative sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                placeholder="ค้นหาชื่อไฟล์..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {filteredSourceFiles.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              ไม่พบชื่อไฟล์ที่ตรงกับคำค้น
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filteredSourceFiles.map((file, idx) => {
                const badge = getFileExtensionBadge(file);
                return (
                  <li
                    key={`${file}-${idx}`}
                    className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 px-2 rounded-xl transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xs font-semibold text-slate-400 w-6 text-right shrink-0">
                        {idx + 1}.
                      </span>
                      {badge.ext === 'XLSX' ? (
                        <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <FileText className="w-4 h-4 text-slate-500 shrink-0" />
                      )}
                      <span className="text-sm text-slate-800 font-medium truncate">
                        {file}
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border shrink-0 ${badge.badgeClass}`}
                    >
                      {badge.ext}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Quick links to study tabs */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onChangeTab('statutes')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>กลับไปอ่านตัวบท</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('dikas')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
            >
              <Scale className="w-3.5 h-3.5" />
              <span>ดูฎีกา/กรณีศึกษา</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('flashcards')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>ทบทวน Flashcard</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('practice')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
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
