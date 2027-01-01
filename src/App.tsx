import { useCallback, useEffect, useState } from 'react';
import { DashboardView } from './components/DashboardView';
import { ExamHubView } from './components/ExamHubView';
import { ExamToolkitView } from './components/ExamToolkitView';
import { Layout } from './components/Layout';
import { MustMemorizeView } from './components/MustMemorizeView';
import { Po82HubView } from './components/Po82HubView';
import { SearchModal } from './components/SearchModal';
import { SettingsModal } from './components/SettingsModal';
import { SubjectWorkspace } from './components/SubjectWorkspace';
import type { SubjectTabId } from './components/subjectTheme';
import {
  ALL_SUBJECTS,
  LAW_SUBJECTS,
  THEORY_SUBJECTS,
  getSubjectById,
} from './data/index';
import { useFocusMode } from './hooks/useFocusMode';
import { useTheme } from './hooks/useTheme';
import type {
  CardProgress,
  MockExamRecord,
  SubjectId,
  TopicConfidence,
  UserStudyState,
} from './types/study';
import {
  loadGeminiApiKey,
  loadStudyState,
  saveStudyState,
} from './utils/storage';

export default function App() {
  const [globalView, setGlobalView] = useState<
    'dashboard' | 'exam-hub' | 'po82-hub' | 'must-memorize' | 'exam-toolkit'
  >('dashboard');
  const [selectedSubjectId, setSelectedSubjectId] = useState<SubjectId | null>(
    null,
  );
  const [activeTab, setActiveTab] = useState<SubjectTabId>('summary');
  const [selectedItemId, setSelectedItemId] = useState<string | undefined>(
    undefined,
  );
  const [studyState, setStudyState] = useState<UserStudyState>(() =>
    loadStudyState(),
  );
  const [geminiApiKey, setGeminiApiKey] = useState<string>(() =>
    loadGeminiApiKey(),
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const { theme, setTheme, toggleTheme } = useTheme();
  const { isFocusMode, toggleFocusMode } = useFocusMode({
    isModalOpen: searchOpen || settingsOpen,
  });

  const updateStudyState = useCallback(
    (updater: (prev: UserStudyState) => UserStudyState) => {
      setStudyState((prev) => {
        const next = updater(prev);
        saveStudyState(next);
        return next;
      });
    },
    [],
  );

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSettingsOpen(false);
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const handleSelectDashboard = useCallback(() => {
    setSelectedSubjectId(null);
    setSelectedItemId(undefined);
    setGlobalView('dashboard');
  }, []);

  const handleSelectExamHub = useCallback(() => {
    setSelectedSubjectId(null);
    setSelectedItemId(undefined);
    setGlobalView('exam-hub');
  }, []);

  const handleSelectPo82Hub = useCallback(() => {
    setSelectedSubjectId(null);
    setSelectedItemId(undefined);
    setGlobalView('po82-hub');
  }, []);

  const handleSelectMustMemorize = useCallback(() => {
    setSelectedSubjectId(null);
    setSelectedItemId(undefined);
    setGlobalView('must-memorize');
  }, []);

  const handleSelectExamToolkit = useCallback(() => {
    setSelectedSubjectId(null);
    setSelectedItemId(undefined);
    setGlobalView('exam-toolkit');
  }, []);

  const handleSelectSubject = useCallback(
    (
      subjectId: SubjectId,
      initialTab: SubjectTabId = 'summary',
      itemId?: string,
    ) => {
      setSelectedSubjectId(subjectId);
      setActiveTab(initialTab);
      setSelectedItemId(itemId);
      updateStudyState((prev) => ({
        ...prev,
        lastVisited: {
          subjectId,
          tab: initialTab,
          updatedAt: Date.now(),
        },
      }));
    },
    [updateStudyState],
  );

  const handleChangeTab = useCallback(
    (tab: SubjectTabId, itemId?: string) => {
      setActiveTab(tab);
      setSelectedItemId(itemId);
      if (selectedSubjectId) {
        updateStudyState((prev) => ({
          ...prev,
          lastVisited: {
            subjectId: selectedSubjectId,
            tab,
            updatedAt: Date.now(),
          },
        }));
      }
    },
    [selectedSubjectId, updateStudyState],
  );

  const handleToggleMastered = useCallback(
    (id: string) => {
      updateStudyState((prev) => {
        const exists = prev.masteredIds.includes(id);
        return {
          ...prev,
          masteredIds: exists
            ? prev.masteredIds.filter((item) => item !== id)
            : [...prev.masteredIds, id],
        };
      });
    },
    [updateStudyState],
  );

  const handleToggleStarred = useCallback(
    (id: string) => {
      updateStudyState((prev) => {
        const exists = prev.starredIds.includes(id);
        return {
          ...prev,
          starredIds: exists
            ? prev.starredIds.filter((item) => item !== id)
            : [...prev.starredIds, id],
        };
      });
    },
    [updateStudyState],
  );

  const handleSaveNote = useCallback(
    (id: string, note: string) => {
      updateStudyState((prev) => ({
        ...prev,
        notes: {
          ...prev.notes,
          [id]: note,
        },
      }));
    },
    [updateStudyState],
  );

  const handleAddCustomHighlight = useCallback(
    (id: string, phrase: string) => {
      updateStudyState((prev) => {
        const existing = prev.customHighlights[id] ?? [];
        if (existing.includes(phrase)) {
          return prev;
        }
        return {
          ...prev,
          customHighlights: {
            ...prev.customHighlights,
            [id]: [...existing, phrase],
          },
        };
      });
    },
    [updateStudyState],
  );

  const handleRemoveCustomHighlight = useCallback(
    (id: string, phrase: string) => {
      updateStudyState((prev) => {
        const existing = prev.customHighlights[id] ?? [];
        return {
          ...prev,
          customHighlights: {
            ...prev.customHighlights,
            [id]: existing.filter((item) => item !== phrase),
          },
        };
      });
    },
    [updateStudyState],
  );

  const handleSaveCardProgress = useCallback(
    (cardId: string, progress: CardProgress) => {
      updateStudyState((prev) => ({
        ...prev,
        cardProgress: {
          ...prev.cardProgress,
          [cardId]: progress,
        },
      }));
    },
    [updateStudyState],
  );

  const handleSaveQuizScore = useCallback(
    (questionId: string, scorePercent: number) => {
      updateStudyState((prev) => ({
        ...prev,
        quizScores: {
          ...prev.quizScores,
          [questionId]: Math.max(prev.quizScores[questionId] ?? 0, scorePercent),
        },
      }));
    },
    [updateStudyState],
  );

  const handleSetTopicConfidence = useCallback(
    (sectionId: string, level: TopicConfidence) => {
      updateStudyState((prev) => ({
        ...prev,
        topicConfidence: {
          ...(prev.topicConfidence ?? {}),
          [sectionId]: level,
        },
      }));
    },
    [updateStudyState],
  );

  const handleToggleChecklistItem = useCallback(
    (itemId: string) => {
      updateStudyState((prev) => {
        const current = prev.examChecklistIds ?? [];
        const exists = current.includes(itemId);
        return {
          ...prev,
          examChecklistIds: exists
            ? current.filter((id) => id !== itemId)
            : [...current, itemId],
        };
      });
    },
    [updateStudyState],
  );

  const handleSetExamDate = useCallback(
    (subjectId: SubjectId, isoDate: string | null) => {
      updateStudyState((prev) => {
        const nextDates: Partial<Record<SubjectId, string>> = {
          ...(prev.examDates ?? {}),
        };
        if (isoDate) {
          nextDates[subjectId] = isoDate;
        } else {
          delete nextDates[subjectId];
        }
        return {
          ...prev,
          examDates: nextDates,
        };
      });
    },
    [updateStudyState],
  );

  const handleSaveMockExam = useCallback(
    (record: MockExamRecord) => {
      updateStudyState((prev) => ({
        ...prev,
        mockExamHistory: [record, ...(prev.mockExamHistory ?? [])].slice(0, 50),
      }));
    },
    [updateStudyState],
  );

  const selectedSubject = selectedSubjectId
    ? (getSubjectById(selectedSubjectId) ??
      ALL_SUBJECTS.find((s) => s.id === selectedSubjectId))
    : undefined;

  return (
    <>
      <Layout
        lawSubjects={LAW_SUBJECTS}
        theorySubjects={THEORY_SUBJECTS}
        globalView={globalView}
        selectedSubjectId={selectedSubjectId}
        studyState={studyState}
        hasGeminiKey={Boolean(geminiApiKey.trim())}
        theme={theme}
        isFocusMode={isFocusMode}
        fullBleed={!selectedSubject && globalView === 'dashboard'}
        onToggleTheme={toggleTheme}
        onToggleFocusMode={toggleFocusMode}
        onSelectDashboard={handleSelectDashboard}
        onSelectExamHub={handleSelectExamHub}
        onSelectPo82Hub={handleSelectPo82Hub}
        onSelectMustMemorize={handleSelectMustMemorize}
        onSelectExamToolkit={handleSelectExamToolkit}
        onSelectSubject={(id) => handleSelectSubject(id, 'summary')}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      >
        {selectedSubject ? (
          <SubjectWorkspace
            subject={selectedSubject}
            activeTab={activeTab}
            selectedItemId={selectedItemId}
            studyState={studyState}
            geminiApiKey={geminiApiKey}
            isModalOpen={searchOpen || settingsOpen}
            onBackDashboard={handleSelectDashboard}
            onChangeTab={handleChangeTab}
            onToggleMastered={handleToggleMastered}
            onToggleStarred={handleToggleStarred}
            onSaveNote={handleSaveNote}
            onAddCustomHighlight={handleAddCustomHighlight}
            onRemoveCustomHighlight={handleRemoveCustomHighlight}
            onSaveCardProgress={handleSaveCardProgress}
            onSaveQuizScore={handleSaveQuizScore}
            onSetTopicConfidence={handleSetTopicConfidence}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        ) : globalView === 'exam-hub' ? (
          <ExamHubView
            allSubjects={ALL_SUBJECTS}
            studyState={studyState}
            isModalOpen={searchOpen || settingsOpen}
            onSaveCardProgress={handleSaveCardProgress}
            onSaveQuizScore={handleSaveQuizScore}
            onSetExamDate={handleSetExamDate}
            onSaveMockExam={handleSaveMockExam}
            onSelectSubject={(id, tab, itemId) =>
              handleSelectSubject(id, tab ?? 'summary', itemId)
            }
          />
        ) : globalView === 'exam-toolkit' ? (
          <ExamToolkitView
            allSubjects={ALL_SUBJECTS}
            studyState={studyState}
            onToggleChecklistItem={handleToggleChecklistItem}
            onSetTopicConfidence={handleSetTopicConfidence}
            onSelectSubject={(id, tab) =>
              handleSelectSubject(id, tab ?? 'summary')
            }
          />
        ) : globalView === 'must-memorize' ? (
          <MustMemorizeView
            studyState={studyState}
            onToggleMastered={handleToggleMastered}
            onSelectSubject={(id, tab) =>
              handleSelectSubject(id, tab ?? 'summary')
            }
          />
        ) : globalView === 'po82-hub' ? (
          <Po82HubView
            lawSubjects={LAW_SUBJECTS}
            theorySubjects={THEORY_SUBJECTS}
            studyState={studyState}
            onSelectSubject={(id, tab, itemId) =>
              handleSelectSubject(id, tab ?? 'summary', itemId)
            }
          />
        ) : (
          <DashboardView
            lawSubjects={LAW_SUBJECTS}
            theorySubjects={THEORY_SUBJECTS}
            studyState={studyState}
            onSelectSubject={(id, tab, itemId) =>
              handleSelectSubject(id, tab ?? 'summary', itemId)
            }
            onSelectExamHub={handleSelectExamHub}
            onSelectPo82Hub={handleSelectPo82Hub}
            onSelectMustMemorize={handleSelectMustMemorize}
            onSelectExamToolkit={handleSelectExamToolkit}
            onOpenSearch={() => setSearchOpen(true)}
          />
        )}
      </Layout>

      <SearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectResult={(subjectId, tab, itemId) =>
          handleSelectSubject(subjectId, tab, itemId)
        }
      />

      <SettingsModal
        isOpen={settingsOpen}
        geminiApiKey={geminiApiKey}
        theme={theme}
        onChangeTheme={setTheme}
        onClose={() => setSettingsOpen(false)}
        onChangeApiKey={setGeminiApiKey}
        onReplaceStudyState={(nextState) => {
          setStudyState(nextState);
          saveStudyState(nextState);
        }}
      />
    </>
  );
}
