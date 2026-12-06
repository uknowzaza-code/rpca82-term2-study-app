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
import type {
  DikaCase,
  HighlightCategory,
  LegalProvision,
  UserStudyState,
} from '../types/study';
import { parseHighlightedText } from '../utils/highlightParser';
import { normalizeThaiLegalText } from '../utils/thaiText';
import {
  HIGHLIGHT_CATEGORIES,
  HIGHLIGHT_CATEGORY_META,
} from './subjectTheme';

interface StatuteViewerProps {
  provisions: LegalProvision[];
  dikas: DikaCase[];
  studyState: UserStudyState;
  selectedItemId?: string;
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
  onToggleMastered,
  onToggleStarred,
  onSaveNote,
  onAddCustomHighlight,
  onRemoveCustomHighlight,
  onJumpToDika,
}: StatuteViewerProps) {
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

  if (!activeProvision) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        ยังไม่มีตัวบทหรือหลักวิชานี้ในระบบ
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
    <div className="font-legal text-[16px] sm:text-[17px] leading-[1.9] text-slate-800 whitespace-pre-line">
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
              className="inline-flex items-center mx-0.5 px-2 py-0.5 rounded-md text-xs font-sans font-semibold bg-slate-200 hover:bg-amber-200 text-slate-700 border border-slate-300 align-baseline transition-colors cursor-pointer"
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
              clozeMode ? 'cursor-pointer ring-1 ring-slate-300' : ''
            } ${seg.isCustom ? 'underline decoration-dashed decoration-emerald-600' : ''}`}
          >
            {seg.text}
          </mark>
        );
      })}
    </div>
  );

  const renderShortFormBox = () => (
    <div className="rounded-2xl bg-gradient-to-br from-amber-50/70 via-white to-slate-50 border border-amber-200/80 p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900">
          <Sparkles className="w-4 h-4 text-amber-600" />
          <span>ตัวบทย่อ (ท่องจำไวสำหรับเข้าห้องสอบ)</span>
        </div>
      </div>
      <p className="font-legal text-[16px] leading-[1.85] text-slate-900 whitespace-pre-line font-medium">
        {activeProvision.shortText}
      </p>
      {activeProvision.mnemonic && (
        <div className="mt-3 p-3 rounded-xl bg-amber-100/60 border border-amber-200 text-xs text-amber-950">
          <span className="font-bold">สูตรช่วยจำ: </span>
          <span>{activeProvision.mnemonic}</span>
        </div>
      )}
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Provision Selector */}
      <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 space-y-2.5 bg-slate-50/60">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="กรองมาตรา / หัวข้อ..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                  filterMode === pill.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        <ul className="max-h-[420px] lg:max-h-[680px] overflow-y-auto divide-y divide-slate-100">
          {filteredProvisions.length === 0 ? (
            <li className="p-6 text-center text-xs text-slate-500">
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
                    className={`w-full text-left p-3.5 transition-colors flex items-start gap-2.5 cursor-pointer ${
                      selected
                        ? 'bg-indigo-50/80 border-l-4 border-l-indigo-600'
                        : 'hover:bg-slate-50 border-l-4 border-l-transparent'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-indigo-700">
                          {prov.code}
                        </span>
                        {done && (
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-emerald-600 shrink-0"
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
                      <div className="mt-0.5 text-xs font-semibold text-slate-900 line-clamp-2">
                        {prov.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 truncate">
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
        <article className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-5">
          {/* Header & Actions */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                  {activeProvision.code}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  {activeProvision.topic}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                {activeProvision.title}
              </h3>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onToggleStarred(activeProvision.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                  isStarred
                    ? 'bg-amber-50 text-amber-800 border-amber-300'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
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
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                  isMastered
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isMastered ? 'จำได้แล้ว' : 'ทำเครื่องหมายว่าจำได้'}</span>
              </button>
            </div>
          </div>

          {/* View Mode & Cloze Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200/70">
              {(
                [
                  { id: 'full', label: 'ตัวบทเต็ม + ไฮไลต์', icon: BookOpen },
                  { id: 'short', label: 'ตัวบทย่อ (ท่องจำไว)', icon: Sparkles },
                  { id: 'split', label: 'เทียบคู่เต็ม–ย่อ', icon: Columns2 },
                ] as const
              ).map((mode) => {
                const ModeIcon = mode.icon;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setViewMode(mode.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      viewMode === mode.id
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ModeIcon className="w-3.5 h-3.5" />
                    <span>{mode.label}</span>
                  </button>
                );
              })}
            </div>

            {viewMode !== 'short' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setClozeMode((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    clozeMode
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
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
                      className="px-2.5 py-1.5 rounded-xl text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 cursor-pointer"
                    >
                      เฉลยทั้งหมด
                    </button>
                    <button
                      type="button"
                      onClick={hideAllCloze}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 cursor-pointer"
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
            <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[11px] font-semibold text-slate-500 mr-1">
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
                        : 'bg-white text-slate-400 border-slate-200 opacity-60'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${enabled ? meta.dotClass : 'bg-slate-300'}`}
                    />
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Content Area by View Mode */}
          {viewMode === 'full' && (
            <div className="p-5 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3">
              {renderHighlightedFullText()}
              {activeProvision.mnemonic && (
                <div className="pt-2 border-t border-slate-200/70 text-xs text-amber-900">
                  <span className="font-bold">สูตรช่วยจำ: </span>
                  <span>{activeProvision.mnemonic}</span>
                </div>
              )}
            </div>
          )}

          {viewMode === 'short' && renderShortFormBox()}

          {viewMode === 'split' && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-2">
                <div className="text-xs font-bold text-slate-700">
                  ตัวบทเต็ม + ไฮไลต์
                </div>
                {renderHighlightedFullText()}
              </div>
              {renderShortFormBox()}
            </div>
          )}

          {/* Elements & Exam Tips */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
              <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                <span>แยกองค์ประกอบ / หลักเกณฑ์สำคัญ</span>
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-700 font-legal leading-relaxed">
                {activeProvision.elements.map((el, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-sans font-bold text-indigo-600 shrink-0">
                      {idx + 1}.
                    </span>
                    <span>{el}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-2.5">
              <h4 className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 text-amber-600" />
                <span>ทริคข้อสอบ & จุดระวัง</span>
              </h4>
              {activeProvision.examTips.length > 0 ? (
                <ul className="space-y-1.5 text-xs text-amber-950 font-legal leading-relaxed">
                  {activeProvision.examTips.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-sans text-amber-600 font-bold">•</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-amber-800/80">
                  เน้นท่องตัวบทย่อให้แม่นและเชื่อมโยงกับฎีกาที่เกี่ยวข้อง
                </p>
              )}
            </div>
          </div>

          {/* Related Dikas */}
          {activeProvision.relatedDikaIds.length > 0 && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
              <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-slate-700" />
                <span>ฎีกา / กรณีศึกษาที่เกี่ยวข้อง</span>
              </h4>
              <div className="flex flex-wrap gap-2">
                {activeProvision.relatedDikaIds.map((dikaId) => {
                  const dika = dikaMap.get(dikaId);
                  return (
                    <button
                      key={dikaId}
                      type="button"
                      onClick={() => onJumpToDika(dikaId)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-indigo-50 text-xs font-medium text-indigo-800 border border-indigo-200 transition-colors cursor-pointer"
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div className="space-y-2.5">
              <label className="text-xs font-bold text-slate-800 block">
                เพิ่มไฮไลต์ส่วนตัว (พิมพ์วลีที่ปรากฏในตัวบทเต็ม)
              </label>
              <div className="flex gap-2">
                <input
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
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={handleAddCustomPhrase}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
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
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] bg-emerald-50 text-emerald-800 border border-emerald-200"
                    >
                      <span>{phrase}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onRemoveCustomHighlight(activeProvision.id, phrase)
                        }
                        className="text-emerald-600 hover:text-emerald-950 cursor-pointer"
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
                className="text-xs font-bold text-slate-800 flex items-center gap-1.5"
              >
                <StickyNote className="w-3.5 h-3.5 text-amber-600" />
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
                className="w-full p-3 rounded-xl border border-slate-200 text-xs font-legal leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 pt-1">
            <FileText className="w-3.5 h-3.5" />
            <span>แหล่งข้อมูลต้นทาง: {activeProvision.sourceFile}</span>
          </div>
        </article>
      </div>
    </div>
  );
}
