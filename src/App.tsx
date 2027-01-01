import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { DashboardView } from './components/DashboardView';
import { Layout } from './components/Layout';
import type { SubjectTabId } from './components/subjectTheme';
import {
  LAW_CATALOG,
  THEORY_CATALOG,
  loadAllSubjects,
  loadSubjectById,
} from './data/subjectCatalog';
import { useCloudSync } from './hooks/useCloudSync';
import { useFocusMode } from './hooks/useFocusMode';
import { useTheme } from './hooks/useTheme';
import type {
  CardProgress,
  MockExamRecord,
  PracticeQuestion,
  SubjectData,
  SubjectId,
  TopicConfidence,
  UserStudyState,
} from './types/study';
import {
  buildRoutePath,
  parseRoute,
  type AppRoute,
  type GlobalViewId,
} from './utils/router';
import {
  loadGeminiApiKey,
  loadStudyState,
  saveStudyState,
} from './utils/storage';

const ExamHubView = lazy(() =>
  import('./components/ExamHubView').then((m) => ({ default: m.ExamHubView })),
);
const ExamToolkitView = lazy(() =>
  import('./components/ExamToolkitView').then((m) => ({
    default: m.ExamToolkitView,
  })),
);
const MustMemorizeView = lazy(() =>
  import('./components/MustMemorizeView').then((m) => ({
    default: m.MustMemorizeView,
  })),
);
const Po82HubView = lazy(() =>
  import('./components/Po82HubView').then((m) => ({ default: m.Po82HubView })),
);
const SubjectWorkspace = lazy(() =>
  import('./components/SubjectWorkspace').then((m) => ({
    default: m.SubjectWorkspace,
  })),
);
const SearchModal = lazy(() =>
  import('./components/SearchModal').then((m) => ({ default: m.SearchModal })),
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({
    default: m.SettingsModal,
  })),
);

function ViewLoadingFallback({ label = 'กำลังโหลดเนื้อหา...' }: { label?: string }) {
  return (
    <div className="surface-card p-10 text-center space-y-2">
      <div className="font-editorial text-lg font-bold text-[var(--text-primary)]">
        {label}
      </div>
      <div className="font-mono text-xs text-[var(--text-muted)]">
        RPCA LXXXII · LEGAL CODEX
      </div>
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined'
      ? parseRoute(window.location.pathname)
      : { kind: 'global', view: 'dashboard' },
  );
  const [loadedSubject, setLoadedSubject] = useState<SubjectData | null>(null);
  const [allSubjectsCache, setAllSubjectsCache] = useState<SubjectData[] | null>(
    null,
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

  const navigate = useCallback((nextRoute: AppRoute, replace = false) => {
    setRoute(nextRoute);
    if (typeof window !== 'undefined' && window.history) {
      const nextPath = buildRoutePath(nextRoute);
      if (window.location.pathname !== nextPath) {
        if (replace) {
          window.history.replaceState(null, '', nextPath);
        } else {
          window.history.pushState(null, '', nextPath);
        }
      }
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  // Sync browser Back/Forward buttons with AppRoute
  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const selectedSubjectId: SubjectId | null =
    route.kind === 'subject' ? route.subjectId : null;
  const activeTab: SubjectTabId =
    route.kind === 'subject' ? route.tab : 'summary';
  const selectedItemId: string | undefined =
    route.kind === 'subject' ? route.itemId : undefined;
  const globalView: GlobalViewId =
    route.kind === 'global' ? route.view : 'dashboard';

  // Dynamically load active subject chunk on demand
  useEffect(() => {
    if (!selectedSubjectId) {
      setLoadedSubject(null);
      return;
    }
    let active = true;
    void loadSubjectById(selectedSubjectId).then((data) => {
      if (active) setLoadedSubject(data);
    });
    return () => {
      active = false;
    };
  }, [selectedSubjectId]);

  // Dynamically load all subjects only when entering cross-subject views
  const needsAllSubjects =
    route.kind === 'global' &&
    (route.view === 'exam-hub' ||
      route.view === 'po82-hub' ||
      route.view === 'exam-toolkit');

  useEffect(() => {
    if (!needsAllSubjects || allSubjectsCache) return;
    let active = true;
    void loadAllSubjects().then((subjects) => {
      if (active) setAllSubjectsCache(subjects);
    });
    return () => {
      active = false;
    };
  }, [needsAllSubjects, allSubjectsCache]);

  const updateStudyState = useCallback(
    (updater: (prev: UserStudyState) => UserStudyState) => {
      setStudyState((prev) => {
        const next: UserStudyState = {
          ...updater(prev),
          updatedAt: Date.now(),
        };
        saveStudyState(next);
        return next;
      });
    },
    [],
  );

  const cloudSync = useCloudSync({
    studyState,
    geminiApiKey,
    onMergedStudyState: setStudyState,
    onSyncedGeminiKey: setGeminiApiKey,
  });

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
    navigate({ kind: 'global', view: 'dashboard' });
  }, [navigate]);

  const handleSelectExamHub = useCallback(() => {
    navigate({ kind: 'global', view: 'exam-hub' });
  }, [navigate]);

  const handleSelectPo82Hub = useCallback(() => {
    navigate({ kind: 'global', view: 'po82-hub' });
  }, [navigate]);

  const handleSelectMustMemorize = useCallback(() => {
    navigate({ kind: 'global', view: 'must-memorize' });
  }, [navigate]);

  const handleSelectExamToolkit = useCallback(() => {
    navigate({ kind: 'global', view: 'exam-toolkit' });
  }, [navigate]);

  const handleSelectSubject = useCallback(
    (
      subjectId: SubjectId,
      initialTab: SubjectTabId = 'summary',
      itemId?: string,
    ) => {
      navigate({
        kind: 'subject',
        subjectId,
        tab: initialTab,
        ...(itemId ? { itemId } : {}),
      });
      updateStudyState((prev) => ({
        ...prev,
        lastVisited: {
          subjectId,
          tab: initialTab,
          updatedAt: Date.now(),
        },
      }));
    },
    [navigate, updateStudyState],
  );

  const handleChangeTab = useCallback(
    (tab: SubjectTabId, itemId?: string) => {
      if (!selectedSubjectId) return;
      navigate({
        kind: 'subject',
        subjectId: selectedSubjectId,
        tab,
        ...(itemId ? { itemId } : {}),
      });
      updateStudyState((prev) => ({
        ...prev,
        lastVisited: {
          subjectId: selectedSubjectId,
          tab,
          updatedAt: Date.now(),
        },
      }));
    },
    [navigate, selectedSubjectId, updateStudyState],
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

  const handleSaveCustomQuestion = useCallback(
    (question: PracticeQuestion) => {
      updateStudyState((prev) => ({
        ...prev,
        customQuestions: [
          question,
          ...(prev.customQuestions ?? []).filter((q) => q.id !== question.id),
        ].slice(0, 60),
      }));
    },
    [updateStudyState],
  );

  const handleDeleteCustomQuestion = useCallback(
    (questionId: string) => {
      updateStudyState((prev) => ({
        ...prev,
        customQuestions: (prev.customQuestions ?? []).filter(
          (q) => q.id !== questionId,
        ),
      }));
    },
    [updateStudyState],
  );

  const loadedLawSubjects = useMemo(
    () => (allSubjectsCache ?? []).filter((s) => s.group === 'law'),
    [allSubjectsCache],
  );
  const loadedTheorySubjects = useMemo(
    () => (allSubjectsCache ?? []).filter((s) => s.group === 'theory'),
    [allSubjectsCache],
  );

  return (
    <>
      <Layout
        lawSubjects={LAW_CATALOG}
        theorySubjects={THEORY_CATALOG}
        globalView={globalView}
        selectedSubjectId={selectedSubjectId}
        studyState={studyState}
        hasGeminiKey={Boolean(geminiApiKey.trim())}
        cloudSyncStatus={cloudSync.status}
        theme={theme}
        isFocusMode={isFocusMode}
        fullBleed={!selectedSubjectId && globalView === 'dashboard'}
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
        {selectedSubjectId ? (
          loadedSubject && loadedSubject.id === selectedSubjectId ? (
            <Suspense fallback={<ViewLoadingFallback label="กำลังเปิดห้องเรียนรายวิชา..." />}>
              <SubjectWorkspace
                subject={loadedSubject}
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
                onSaveCustomQuestion={handleSaveCustomQuestion}
                onDeleteCustomQuestion={handleDeleteCustomQuestion}
                onSetTopicConfidence={handleSetTopicConfidence}
                onOpenSettings={() => setSettingsOpen(true)}
              />
            </Suspense>
          ) : (
            <ViewLoadingFallback label="กำลังโหลดข้อมูลรายวิชา..." />
          )
        ) : globalView === 'exam-hub' ? (
          allSubjectsCache ? (
            <Suspense fallback={<ViewLoadingFallback label="กำลังเปิดศูนย์ฝึกสอบ..." />}>
              <ExamHubView
                allSubjects={allSubjectsCache}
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
            </Suspense>
          ) : (
            <ViewLoadingFallback label="กำลังเตรียมคลังข้อสอบและการ์ด 11 วิชา..." />
          )
        ) : globalView === 'exam-toolkit' ? (
          allSubjectsCache ? (
            <Suspense fallback={<ViewLoadingFallback label="กำลังเปิดคู่มือทำข้อสอบ..." />}>
              <ExamToolkitView
                allSubjects={allSubjectsCache}
                studyState={studyState}
                onToggleChecklistItem={handleToggleChecklistItem}
                onSetTopicConfidence={handleSetTopicConfidence}
                onSelectSubject={(id, tab) =>
                  handleSelectSubject(id, tab ?? 'summary')
                }
              />
            </Suspense>
          ) : (
            <ViewLoadingFallback label="กำลังโหลดคู่มือทำข้อสอบ..." />
          )
        ) : globalView === 'must-memorize' ? (
          <Suspense fallback={<ViewLoadingFallback label="กำลังเปิดชุดท่อง 32 มาตราแน่ๆ..." />}>
            <MustMemorizeView
              studyState={studyState}
              onToggleMastered={handleToggleMastered}
              onSelectSubject={(id, tab) =>
                handleSelectSubject(id, tab ?? 'summary')
              }
            />
          </Suspense>
        ) : globalView === 'po82-hub' ? (
          allSubjectsCache ? (
            <Suspense fallback={<ViewLoadingFallback label="กำลังเปิดคลังสรุปและโผข้อสอบ 82..." />}>
              <Po82HubView
                lawSubjects={loadedLawSubjects}
                theorySubjects={loadedTheorySubjects}
                studyState={studyState}
                onSelectSubject={(id, tab, itemId) =>
                  handleSelectSubject(id, tab ?? 'summary', itemId)
                }
              />
            </Suspense>
          ) : (
            <ViewLoadingFallback label="กำลังโหลดคลังโผ 82 ทั้ง 11 วิชา..." />
          )
        ) : (
          <DashboardView
            lawSubjects={LAW_CATALOG}
            theorySubjects={THEORY_CATALOG}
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

      {searchOpen && (
        <Suspense fallback={null}>
          <SearchModal
            isOpen={searchOpen}
            onClose={() => setSearchOpen(false)}
            onSelectResult={(subjectId, tab, itemId) =>
              handleSelectSubject(subjectId, tab, itemId)
            }
          />
        </Suspense>
      )}

      {settingsOpen && (
        <Suspense fallback={null}>
          <SettingsModal
            isOpen={settingsOpen}
            geminiApiKey={geminiApiKey}
            theme={theme}
            cloudSync={cloudSync}
            onChangeTheme={setTheme}
            onClose={() => setSettingsOpen(false)}
            onChangeApiKey={setGeminiApiKey}
            onReplaceStudyState={(nextState) => {
              const stamped: UserStudyState = {
                ...nextState,
                updatedAt: Date.now(),
              };
              setStudyState(stamped);
              saveStudyState(stamped);
            }}
          />
        </Suspense>
      )}
    </>
  );
}
