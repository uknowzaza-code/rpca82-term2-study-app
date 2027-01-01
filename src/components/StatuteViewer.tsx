import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Columns2,
  Eye,
  EyeOff,
  FileText,
  Lightbulb,
  Plus,
  Scale,
  Search,
  Sparkles,
  Star,
  StickyNote,
  X,
} from 'lucide-react';
import { useThaiTts, type TtsPlaylistItem } from '../hooks/useThaiTts';
import type {
  DikaCase,
  HighlightCategory,
  LegalProvision,
  UserStudyState,
} from '../types/study';
import { parseHighlightedText } from '../utils/highlightParser';
import { normalizeThaiLegalText } from '../utils/thaiText';
import { RubberTabs } from './MotionPrimitives';
import { TtsPlayerBar } from './TtsPlayerBar';
import {
  HIGHLIGHT_CATEGORIES,
  HIGHLIGHT_CATEGORY_META,
} from './subjectTheme';

interface StatuteViewerProps {
  provisions: LegalProvision[];
  dikas: DikaCase[];
  studyState: UserStudyState;
  selectedItemId?: string;
  hasStatutes?: boolean;
  hasRealDikas?: boolean;
  onToggleMastered: (id: string) => void;
  onToggleStarred: (id: string) => void;
  onSaveNote: (id: string, note: string) => void;
  onAddCustomHighlight: (id: string, phrase: string) => void;
  onRemoveCustomHighlight: (id: string, phrase: string) => void;
  onJumpToDika: (dikaId: string) => void;
}

type ViewMode = 'full' | 'short' | 'split';
type FilterMode = 'all' | 'starred' | 'unmastered';

export function StatuteViewer({
  provisions,
  dikas,
  studyState,
  selectedItemId,
  hasStatutes = true,
  hasRealDikas = true,
  onToggleMastered,
  onToggleStarred,
  onSaveNote,
  onAddCustomHighlight,
  onRemoveCustomHighlight,
  onJumpToDika,
}: StatuteViewerProps) {
  const tts = useThaiTts();
  const [activeId, setActiveId] = useState<string>(
    selectedItemId && provisions.some((p) => p.id === selectedItemId)
      ? selectedItemId
      : (provisions[0]?.id ?? ''),
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('full');
  const [enabledCategories, setEnabledCategories] = useState<
    Record<HighlightCategory, boolean>
  >({
    element: true,
    condition: true,
    penalty: true,
    keyword: true,
  });
  const [clozeMode, setClozeMode] = useState(false);
  const [revealedSegments, setRevealedSegments] = useState<
    Record<string, boolean>
  >({});
  const [customPhraseInput, setCustomPhraseInput] = useState('');

  useEffect(() => {
    if (selectedItemId && provisions.some((p) => p.id === selectedItemId)) {
      setActiveId(selectedItemId);
    } else if (!provisions.some((p) => p.id === activeId)) {
      setActiveId(provisions[0]?.id ?? '');
    }
  }, [selectedItemId, provisions, activeId]);

  useEffect(() => {
    setRevealedSegments({});
    setCustomPhraseInput('');
  }, [activeId]);

  const masteredSet = useMemo(
    () => new Set(studyState.masteredIds),
    [studyState.masteredIds],
  );
  const starredSet = useMemo(
    () => new Set(studyState.starredIds),
    [studyState.starredIds],
  );

  const filteredProvisions = useMemo(() => {
    const q = normalizeThaiLegalText(searchQuery);
    return provisions.filter((item) => {
      if (filterMode === 'starred' && !starredSet.has(item.id)) {
        return false;
      }
      if (filterMode === 'unmastered' && masteredSet.has(item.id)) {
        return false;
      }
      if (!q) {
        return true;
      }
      const haystack = normalizeThaiLegalText(
        `${item.code} ${item.title} ${item.topic} ${item.fullText} ${item.shortText}`,
      );
      return haystack.includes(q);
    });
  }, [provisions, searchQuery, filterMode, starredSet, masteredSet]);

  const activeProvision =
    provisions.find((p) => p.id === activeId) ??
    filteredProvisions[0] ??
    provisions[0];

  const dikaMap = useMemo(() => {
    const map = new Map<string, DikaCase>();
    for (const dika of dikas) {
      map.set(dika.id, dika);
    }
    return map;
  }, [dikas]);

  const viewModeTabs = useMemo(
    () => [
      {
        id: 'full' as const,
        label: hasStatutes ? 'ตัวบทเต็ม + ไฮไลต์' : 'เนื้อหาเต็ม + ไฮไลต์',
        icon: BookOpen,
      },
      {
        id: 'short' as const,
        label: hasStatutes ? 'ตัวบทย่อ (ท่องจำไว)' : 'สรุปย่อ (ท่องจำไว)',
        icon: Sparkles,
      },
      { id: 'split' as const, label: 'เทียบคู่เต็ม-ย่อ', icon: Columns2 },
    ],
    [hasStatutes],
  );

  if (!activeProvision) {
    return (
      <div className="surface-card p-8 text-center text-sm text-[var(--text-muted)]">
        {hasStatutes ? 'ยังไม่มีตัวบทหรือหลักวิชานี้ในระบบ' : 'ยังไม่มีเนื้อหาหลักวิชานี้ในระบบ'}
      </div>
    );
  }

  const activeHighlights = activeProvision.highlights.filter(
    (h) => enabledCategories[h.category],
  );
  const customPhrases = enabledCategories.keyword
    ? (studyState.customHighlights[activeProvision.id] ?? [])
    : [];

  const segments = parseHighlightedText(
    activeProvision.fullText,
    activeHighlights,
    customPhrases,
  );

  const toggleCategory = (category: HighlightCategory) => {
    setEnabledCategories((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  const toggleClozeSegment = (segmentKey: string) => {
    setRevealedSegments((prev) => ({
      ...prev,
      [segmentKey]: !prev[segmentKey],
    }));
  };

  const revealAllCloze = () => {
    const next: Record<string, boolean> = {};
    for (const seg of segments) {
      if (seg.highlight) {
        next[`${activeProvision.id}-${seg.index}`] = true;
      }
    }
    setRevealedSegments(next);
  };

  const hideAllCloze = () => {
    setRevealedSegments({});
  };

  const handleAddCustomPhrase = () => {
    const trimmed = customPhraseInput.trim();
    if (!trimmed) {
      return;
    }
    onAddCustomHighlight(activeProvision.id, trimmed);
    setCustomPhraseInput('');
  };

  const isMastered = masteredSet.has(activeProvision.id);
  const isStarred = starredSet.has(activeProvision.id);
  const noteValue = studyState.notes[activeProvision.id] ?? '';
  const allCustomForProvision =
    studyState.customHighlights[activeProvision.id] ?? [];

  const renderHighlightedFullText = () => (
    <div className="font-legal text-[16px] sm:text-[17px] leading-[1.85] text-[var(--text-primary)] whitespace-pre-line">
      {segments.map((seg) => {
        if (!seg.highlight) {
          return <span key={seg.index}>{seg.text}</span>;
        }
        const meta = HIGHLIGHT_CATEGORY_META[seg.highlight.category];
        const segKey = `${activeProvision.id}-${seg.index}`;
        const isRevealed = !clozeMode || Boolean(revealedSegments[segKey]);

        if (clozeMode && !isRevealed) {
          return (
            <button
              key={seg.index}
              type="button"
              onClick={() => toggleClozeSegment(segKey)}
              title={`คลิกเพื่อเฉลย (${meta.shortLabel})`}
              className="inline-flex items-center mx-0.5 px-2 py-0.5 rounded-[var(--r-sm)] text-xs font-sans font-semibold bg-[var(--bg-tray)] hover:bg-[var(--signal-subtle)] text-[var(--text-secondary)] hover:text-[var(--signal-text)] border border-[var(--border-medium)] align-baseline transition-colors cursor-pointer"
            >
              [ ??? ]
            </button>
          );
        }

        return (
          <mark
            key={seg.index}
            onClick={clozeMode ? () => toggleClozeSegment(segKey) : undefined}
            title={
              seg.highlight.note
                ? `${meta.label}: ${seg.highlight.note}`
                : seg.isCustom
                  ? 'ไฮไลต์ส่วนตัว'
                  : meta.label
            }
            className={`${meta.markClass} ${
              clozeMode ? 'cursor-pointer ring-1 ring-[var(--border-medium)]' : ''
            } ${seg.isCustom ? 'underline decoration-dashed decoration-emerald-500' : ''}`}
          >
            {seg.text}
          </mark>
        );
      })}
    </div>
  );

  const renderShortFormBox = () => (
    <div className="rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--signal-text)]">
          <Sparkles className="w-4 h-4 text-[var(--signal-primary)]" />
          <span>
            {hasStatutes
              ? 'ตัวบทย่อ (ท่องจำไวสำหรับเข้าห้องสอบ)'
              : 'สรุปย่อ (ท่องจำไวสำหรับเข้าห้องสอบ)'}
          </span>
        </div>
      </div>
      <p className="font-legal text-[16px] leading-[1.85] text-[var(--text-primary)] whitespace-pre-line font-medium">
        {activeProvision.shortText}
      </p>
      {activeProvision.mnemonic && (
        <div className="mt-3 p-3.5 rounded-[var(--r-tile)] bg-amber-50/80 dark:bg-amber-950/25 border border-amber-300/60 dark:border-amber-700/50 text-xs text-amber-950 dark:text-amber-100">
          <span className="font-bold">สูตรช่วยจำ: </span>
          <span>{activeProvision.mnemonic}</span>
        </div>
      )}
    </div>
  );

  const activeTtsItems: TtsPlaylistItem[] = useMemo(() => {
    if (!activeProvision) return [];
    const body =
      viewMode === 'short'
        ? activeProvision.shortText
        : activeProvision.fullText;
    const mnemonicPart = activeProvision.mnemonic
      ? `\nสูตรช่วยจำ: ${activeProvision.mnemonic}`
      : '';
    return [
      {
        id: activeProvision.id,
        label: `${activeProvision.code} ${activeProvision.title}`,
        text: `${body}${mnemonicPart}`,
      },
    ];
  }, [activeProvision, viewMode]);

  useEffect(() => {
    tts.stop();
  }, [activeId, tts.stop]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Provision Selector */}
      <aside className="lg:col-span-4 surface-card overflow-hidden">
        <div className="p-3.5 border-b border-[var(--border-subtle)] space-y-2.5 bg-[var(--bg-tray)]/60">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={hasStatutes ? 'กรองมาตรา / หัวข้อ...' : 'กรองหัวข้อ / หลักสำคัญ...'}
              className="w-full pl-9 pr-3 py-2 rounded-[var(--r-tile)] bg-[var(--bg-input)] border border-[var(--border-medium)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: `ทั้งหมด (${provisions.length})` },
                { id: 'unmastered', label: 'ยังไม่แม่น' },
                { id: 'starred', label: 'ปักดาว' },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setFilterMode(pill.id)}
                className={`tnum flex-1 py-1.5 px-2 rounded-[var(--r-sm)] text-[11px] font-medium transition-colors cursor-pointer ${
                  filterMode === pill.id
                    ? 'bg-[var(--signal-primary)] text-[var(--text-inverse)]'
                    : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        <ul className="max-h-[420px] lg:max-h-[680px] overflow-y-auto divide-y divide-[var(--border-subtle)]">
          {filteredProvisions.length === 0 ? (
            <li className="p-6 text-center text-xs text-[var(--text-muted)]">
              ไม่พบรายการที่ตรงตามตัวกรอง
            </li>
          ) : (
            filteredProvisions.map((prov) => {
              const selected = prov.id === activeProvision.id;
              const done = masteredSet.has(prov.id);
              const star = starredSet.has(prov.id);
              return (
                <li key={prov.id}>
                  <button
                    type="button"
                    onClick={() => setActiveId(prov.id)}
                    className={`w-full text-left p-3.5 transition-colors flex items-start gap-2.5 cursor-pointer border-l-[3px] ${
                      selected
                        ? 'bg-[var(--signal-subtle)]/70 border-l-[var(--signal-primary)]'
                        : 'hover:bg-[var(--bg-hover)] border-l-transparent'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="tnum text-xs font-bold text-[var(--signal-text)]">
                          {prov.code}
                        </span>
                        {done && (
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                            aria-label="จำได้แล้ว"
                          />
                        )}
                        {star && (
                          <Star
                            className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0"
                            aria-label="ปักดาว"
                          />
                        )}
                      </div>
                      <div className="mt-0.5 text-xs font-semibold text-[var(--text-primary)] line-clamp-2">
                        {prov.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[var(--text-muted)] truncate">
                        {prov.topic}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </aside>

      {/* Right Reading & Study Workspace */}
      <div className="lg:col-span-8 space-y-4">
        <article className="surface-card p-5 sm:p-6 space-y-5">
          {/* Header & Actions */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="tnum px-2.5 py-0.5 rounded-[var(--r-sm)] text-xs font-bold bg-[var(--signal-subtle)] text-[var(--signal-text)]">
                  {activeProvision.code}
                </span>
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  {activeProvision.topic}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                {activeProvision.title}
              </h3>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onToggleStarred(activeProvision.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--r-tile)] text-xs font-medium border transition-colors cursor-pointer ${
                  isStarred
                    ? 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/30'
                    : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-medium)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <Star
                  className={`w-3.5 h-3.5 ${isStarred ? 'fill-amber-400 text-amber-500' : ''}`}
                />
                <span>{isStarred ? 'ปักดาวแล้ว' : 'ปักดาว'}</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleMastered(activeProvision.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--r-tile)] text-xs font-medium border transition-colors cursor-pointer ${
                  isMastered
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-medium)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isMastered ? 'จำได้แล้ว' : 'ทำเครื่องหมายว่าจำได้'}</span>
              </button>
            </div>
          </div>

          {/* Thai Audio Reader for Active Provision */}
          <TtsPlayerBar
            tts={tts}
            items={activeTtsItems}
            compact
            idleLabel={hasStatutes ? 'ฟังเสียงอ่านมาตรานี้' : 'ฟังเสียงอ่านหัวข้อนี้'}
          />

          {/* View Mode & Cloze Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <RubberTabs
              tabs={viewModeTabs}
              activeTab={viewMode}
              onChange={setViewMode}
              ariaLabel="โหมดแสดงผลตัวบท"
              size="sm"
            />

            {viewMode !== 'short' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setClozeMode((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--r-tile)] text-xs font-semibold border transition-colors cursor-pointer ${
                    clozeMode
                      ? 'bg-[var(--signal-primary)] text-[var(--text-inverse)] border-transparent'
                      : 'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-medium)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  {clozeMode ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                  <span>Cloze Mode {clozeMode ? '(เปิดอยู่)' : ''}</span>
                </button>
                {clozeMode && (
                  <>
                    <button
                      type="button"
                      onClick={revealAllCloze}
                      className="px-2.5 py-1.5 rounded-[var(--r-tile)] text-xs font-medium bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border border-emerald-500/25 hover:opacity-90 cursor-pointer"
                    >
                      เฉลยทั้งหมด
                    </button>
                    <button
                      type="button"
                      onClick={hideAllCloze}
                      className="px-2.5 py-1.5 rounded-[var(--r-tile)] text-xs font-medium bg-[var(--bg-tray)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] cursor-pointer"
                    >
                      ซ่อนทั้งหมด
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* 4-Color Highlight Legend */}
          {viewMode !== 'short' && (
            <div className="flex flex-wrap items-center gap-2 p-3 rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)]">
              <span className="text-[11px] font-semibold text-[var(--text-muted)] mr-1">
                ตัวกรองสีไฮไลต์:
              </span>
              {HIGHLIGHT_CATEGORIES.map((category) => {
                const meta = HIGHLIGHT_CATEGORY_META[category];
                const enabled = enabledCategories[category];
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => toggleCategory(category)}
                    aria-pressed={enabled}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all cursor-pointer ${
                      enabled
                        ? meta.chipClass
                        : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-subtle)] opacity-60'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${enabled ? meta.dotClass : 'bg-[var(--text-muted)]'}`}
                    />
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Content Area by View Mode */}
          {viewMode === 'full' && (
            <div className="p-5 rounded-[var(--r-panel)] bg-[var(--bg-tray)]/75 border border-[var(--border-subtle)] space-y-3">
              {renderHighlightedFullText()}
              {activeProvision.mnemonic && (
                <div className="pt-2.5 border-t border-[var(--border-subtle)] text-xs text-amber-800 dark:text-amber-300">
                  <span className="font-bold">สูตรช่วยจำ: </span>
                  <span>{activeProvision.mnemonic}</span>
                </div>
              )}
            </div>
          )}

          {viewMode === 'short' && renderShortFormBox()}

          {viewMode === 'split' && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <div className="p-4 rounded-[var(--r-panel)] bg-[var(--bg-tray)]/75 border border-[var(--border-subtle)] space-y-2">
                <div className="text-xs font-bold text-[var(--text-secondary)]">
                  {hasStatutes ? 'ตัวบทเต็ม + ไฮไลต์' : 'เนื้อหาเต็ม + ไฮไลต์'}
                </div>
                {renderHighlightedFullText()}
              </div>
              {renderShortFormBox()}
            </div>
          )}

          {/* Elements & Exam Tips */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] space-y-2.5">
              <h4 className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[var(--signal-primary)]" />
                <span>แยกองค์ประกอบ / หลักเกณฑ์สำคัญ</span>
              </h4>
              <ul className="space-y-1.5 text-xs sm:text-[13px] text-[var(--text-secondary)] font-legal">
                {activeProvision.elements.map((el, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="tnum font-sans font-bold text-[var(--signal-primary)] shrink-0">
                      {idx + 1}.
                    </span>
                    <span>{el}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-[var(--r-panel)] bg-amber-50/75 dark:bg-amber-950/20 border border-amber-300/60 dark:border-amber-700/40 space-y-2.5">
              <h4 className="text-xs font-bold text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>ทริคข้อสอบ & จุดระวัง</span>
              </h4>
              {activeProvision.examTips.length > 0 ? (
                <ul className="space-y-1.5 text-xs sm:text-[13px] text-amber-950 dark:text-amber-100 font-legal">
                  {activeProvision.examTips.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-sans text-amber-600 dark:text-amber-400 font-bold">
                        •
                      </span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-amber-800/80 dark:text-amber-200/80">
                  {hasStatutes
                    ? 'เน้นท่องตัวบทย่อให้แม่นและเชื่อมโยงกับฎีกาที่เกี่ยวข้อง'
                    : 'เน้นท่องสรุปย่อให้แม่นและเชื่อมโยงกับกรณีศึกษาที่เกี่ยวข้อง'}
                </p>
              )}
            </div>
          </div>

          {/* Related Dikas */}
          {activeProvision.relatedDikaIds.length > 0 && (
            <div className="p-4 rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] space-y-2.5">
              <h4 className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-[var(--text-secondary)]" />
                <span>
                  {hasRealDikas ? 'ฎีกา / กรณีศึกษาที่เกี่ยวข้อง' : 'กรณีศึกษาที่เกี่ยวข้อง'}
                </span>
              </h4>
              <div className="flex flex-wrap gap-2">
                {activeProvision.relatedDikaIds.map((dikaId) => {
                  const dika = dikaMap.get(dikaId);
                  return (
                    <button
                      key={dikaId}
                      type="button"
                      onClick={() => onJumpToDika(dikaId)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--r-tile)] bg-[var(--bg-card)] hover:bg-[var(--signal-subtle)] text-xs font-medium text-[var(--signal-text)] border border-[var(--border-subtle)] transition-colors cursor-pointer"
                    >
                      <Scale className="w-3.5 h-3.5" />
                      <span>
                        {dika ? `${dika.caseNumber}: ${dika.title}` : dikaId}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Custom Highlights + Personal Notes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-subtle)]">
            <div className="space-y-2.5">
              <label
                htmlFor={`custom-highlight-${activeProvision.id}`}
                className="text-xs font-bold text-[var(--text-primary)] block"
              >
                {hasStatutes
                  ? 'เพิ่มไฮไลต์ส่วนตัว (พิมพ์วลีที่ปรากฏในตัวบทเต็ม)'
                  : 'เพิ่มไฮไลต์ส่วนตัว (พิมพ์วลีที่ปรากฏในเนื้อหาเต็ม)'}
              </label>
              <div className="flex gap-2">
                <input
                  id={`custom-highlight-${activeProvision.id}`}
                  type="text"
                  value={customPhraseInput}
                  onChange={(e) => setCustomPhraseInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomPhrase();
                    }
                  }}
                  placeholder="เช่น โดยทุจริต..."
                  className="flex-1 px-3 py-2 rounded-[var(--r-tile)] bg-[var(--bg-input)] border border-[var(--border-medium)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
                <button
                  type="button"
                  onClick={handleAddCustomPhrase}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-[var(--r-tile)] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>เพิ่ม</span>
                </button>
              </div>
              {allCustomForProvision.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {allCustomForProvision.map((phrase) => (
                    <span
                      key={phrase}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border border-emerald-500/25"
                    >
                      <span>{phrase}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onRemoveCustomHighlight(activeProvision.id, phrase)
                        }
                        className="hover:opacity-70 cursor-pointer"
                        aria-label={`ลบไฮไลต์ ${phrase}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label
                htmlFor={`note-${activeProvision.id}`}
                className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5"
              >
                <StickyNote className="w-3.5 h-3.5 text-amber-500" />
                <span>โน้ตย่อส่วนตัว (บันทึกอัตโนมัติ)</span>
              </label>
              <textarea
                id={`note-${activeProvision.id}`}
                rows={3}
                value={noteValue}
                onChange={(e) =>
                  onSaveNote(activeProvision.id, e.target.value)
                }
                placeholder="จดข้อสังเกตอาจารย์ หรือจุดที่มักจำสับสน..."
                className="w-full p-3 rounded-[var(--r-tile)] bg-[var(--bg-input)] border border-[var(--border-medium)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] font-legal"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] pt-1">
            <FileText className="w-3.5 h-3.5" />
            <span>แหล่งข้อมูลต้นทาง: {activeProvision.sourceFile}</span>
          </div>
        </article>
      </div>
    </div>
  );
}
