import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Flame,
  Info,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  MUST_MEMORIZE_GROUPS,
  MUST_MEMORIZE_SOURCE,
  MUST_MEMORIZE_STATUTES,
  type MustMemorizeGroupId,
  type MustMemorizeStatute,
} from '../data/mustMemorize';
import { useThaiTts, type TtsPlaylistItem } from '../hooks/useThaiTts';
import type { SubjectId, UserStudyState } from '../types/study';
import { normalizeThaiLegalText } from '../utils/thaiText';
import { RubberTabs, SpringCounter } from './MotionPrimitives';
import { TtsPlayerBar } from './TtsPlayerBar';
import type { SubjectTabId } from './subjectTheme';

type MemorizeMode = 'read' | 'cloze' | 'drill';
type GroupFilter = 'all' | MustMemorizeGroupId;

interface MustMemorizeViewProps {
  studyState: UserStudyState;
  onToggleMastered: (id: string) => void;
  onSelectSubject: (subjectId: SubjectId, initialTab?: SubjectTabId) => void;
}

interface TextSegment {
  text: string;
  isKey: boolean;
  keyIndex: number;
}

function splitByKeyPhrases(text: string, keyPhrases: string[]): TextSegment[] {
  if (!keyPhrases.length) {
    return [{ text, isKey: false, keyIndex: -1 }];
  }

  const spans: Array<{ start: number; end: number; keyIndex: number }> = [];
  keyPhrases.forEach((phrase, keyIndex) => {
    if (!phrase) return;
    let from = 0;
    while (from < text.length) {
      const idx = text.indexOf(phrase, from);
      if (idx === -1) break;
      const end = idx + phrase.length;
      const overlaps = spans.some((s) => !(end <= s.start || idx >= s.end));
      if (!overlaps) {
        spans.push({ start: idx, end, keyIndex });
        break;
      }
      from = idx + 1;
    }
  });

  spans.sort((a, b) => a.start - b.start);

  const segments: TextSegment[] = [];
  let cursor = 0;
  for (const span of spans) {
    if (span.start > cursor) {
      segments.push({ text: text.slice(cursor, span.start), isKey: false, keyIndex: -1 });
    }
    segments.push({ text: text.slice(span.start, span.end), isKey: true, keyIndex: span.keyIndex });
    cursor = span.end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), isKey: false, keyIndex: -1 });
  }
  return segments;
}

export function MustMemorizeView({
  studyState,
  onToggleMastered,
  onSelectSubject,
}: MustMemorizeViewProps) {
  const tts = useThaiTts();
  const [groupFilter, setGroupFilter] = useState<GroupFilter>('all');
  const [mode, setMode] = useState<MemorizeMode>('read');
  const [unmasteredOnly, setUnmasteredOnly] = useState(false);
  const [query, setQuery] = useState('');

  // Cloze state: `${statute.id}:${keyIndex}` -> revealed
  const [revealedBlanks, setRevealedBlanks] = useState<Record<string, boolean>>({});
  const [revealAllCloze, setRevealAllCloze] = useState(false);

  // Drill mode state
  const [drillIndex, setDrillIndex] = useState(0);
  const [drillRevealed, setDrillRevealed] = useState(false);

  const masteredSet = useMemo(
    () => new Set(studyState.masteredIds),
    [studyState.masteredIds],
  );

  const totalCount = MUST_MEMORIZE_STATUTES.length;
  const masteredCount = useMemo(
    () => MUST_MEMORIZE_STATUTES.filter((s) => masteredSet.has(s.id)).length,
    [masteredSet],
  );
  const masteryPercent = totalCount > 0 ? Math.round((masteredCount / totalCount) * 100) : 0;

  const groupCounts = useMemo(() => {
    const counts: Record<GroupFilter, number> = { all: totalCount, q1: 0, q2: 0, q3: 0 };
    for (const item of MUST_MEMORIZE_STATUTES) {
      counts[item.groupId] += 1;
    }
    return counts;
  }, [totalCount]);

  const filteredStatutes = useMemo(() => {
    const normQuery = normalizeThaiLegalText(query);
    return MUST_MEMORIZE_STATUTES.filter((item) => {
      if (groupFilter !== 'all' && item.groupId !== groupFilter) return false;
      if (unmasteredOnly && masteredSet.has(item.id)) return false;
      if (!normQuery) return true;
      const haystack = normalizeThaiLegalText(
        `${item.code} ${item.title} ${item.subGroup} ${item.shortCue} ${item.text}`,
      );
      return haystack.includes(normQuery);
    });
  }, [groupFilter, masteredSet, query, unmasteredOnly]);

  // Keep drillIndex in bounds whenever filter changes
  useEffect(() => {
    if (drillIndex >= filteredStatutes.length) {
      setDrillIndex(0);
      setDrillRevealed(false);
    }
  }, [drillIndex, filteredStatutes.length]);

  const currentDrill: MustMemorizeStatute | undefined = filteredStatutes[drillIndex];

  // Keyboard shortcuts in Drill mode (Space to flip, Left/Right to navigate)
  useEffect(() => {
    if (mode !== 'drill' || filteredStatutes.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setDrillRevealed((prev) => !prev);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setDrillIndex((prev) => (prev + 1) % filteredStatutes.length);
        setDrillRevealed(false);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setDrillIndex((prev) => (prev - 1 + filteredStatutes.length) % filteredStatutes.length);
        setDrillRevealed(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [filteredStatutes.length, mode]);

  const toggleBlank = (statuteId: string, keyIndex: number) => {
    const key = `${statuteId}:${keyIndex}`;
    setRevealedBlanks((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleToggleRevealAll = () => {
    setRevealAllCloze((prev) => {
      const next = !prev;
      if (!next) {
        setRevealedBlanks({});
      }
      return next;
    });
  };

  const renderStatuteBody = (item: MustMemorizeStatute, renderMode: 'read' | 'cloze') => {
    const segments = splitByKeyPhrases(item.text, item.keyPhrases);
    return (
      <div className="font-legal text-[15.5px] sm:text-base leading-[1.9] text-[var(--text-primary)] whitespace-pre-line">
        {segments.map((seg, idx) => {
          if (!seg.isKey) {
            return <span key={idx}>{seg.text}</span>;
          }
          if (renderMode === 'read') {
            return (
              <mark
                key={idx}
                className="px-1 py-0.5 rounded-[5px] bg-[var(--signal-subtle)] text-[var(--signal-text)] font-medium"
              >
                {seg.text}
              </mark>
            );
          }
          const blankKey = `${item.id}:${seg.keyIndex}`;
          const isOpen = revealAllCloze || Boolean(revealedBlanks[blankKey]);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => toggleBlank(item.id, seg.keyIndex)}
              className={`inline align-baseline mx-0.5 px-2 py-0.5 rounded-[6px] border text-left transition-colors cursor-pointer ${
                isOpen
                  ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-800 dark:text-emerald-200 font-medium'
                  : 'bg-[var(--bg-tray)] border-[var(--border-medium)] text-transparent select-none hover:border-[var(--signal-primary)] relative'
              }`}
              title={isOpen ? 'คลิกเพื่อซ่อนคำอีกครั้ง' : 'คลิกเพื่อเฉลยคำสำคัญ'}
            >
              {isOpen ? (
                seg.text
              ) : (
                <span className="text-[var(--text-muted)] text-xs font-sans font-medium select-none">
                  [ กดเพื่อเฉลย • {seg.text.length} ตัวอักษร ]
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  // Group filtered statutes by groupId -> subGroup for calm editorial reading
  const groupedSections = useMemo(() => {
    return MUST_MEMORIZE_GROUPS.map((group) => {
      const items = filteredStatutes.filter((s) => s.groupId === group.id);
      const subGroups: Array<{ name: string; items: MustMemorizeStatute[] }> = [];
      for (const item of items) {
        const existing = subGroups.find((sg) => sg.name === item.subGroup);
        if (existing) {
          existing.items.push(item);
        } else {
          subGroups.push({ name: item.subGroup, items: [item] });
        }
      }
      return { group, items, subGroups };
    }).filter((entry) => entry.items.length > 0);
  }, [filteredStatutes]);

  const groupTabItems = [
    { id: 'all' as GroupFilter, label: 'ทั้งหมด', badge: String(groupCounts.all) },
    { id: 'q1' as GroupFilter, label: 'ข้อเขียน 1', badge: String(groupCounts.q1) },
    { id: 'q2' as GroupFilter, label: 'ข้อเขียน 2', badge: String(groupCounts.q2) },
    { id: 'q3' as GroupFilter, label: 'ข้อเขียน 3', badge: String(groupCounts.q3) },
  ];

  const modeTabItems = [
    { id: 'read' as MemorizeMode, label: 'อ่าน & ไฮไลต์', icon: BookOpen },
    { id: 'cloze' as MemorizeMode, label: 'ปิดคำท่องจำ', icon: EyeOff },
    { id: 'drill' as MemorizeMode, label: 'ท่องทีละมาตรา', icon: Layers },
  ];

  const ttsPlaylist: TtsPlaylistItem[] = useMemo(
    () =>
      filteredStatutes.map((item) => ({
        id: item.id,
        label: `${item.code} ${item.title}`,
        text: item.text,
      })),
    [filteredStatutes],
  );

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <section className="surface-dossier p-6 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[var(--r-sm)] bg-[var(--accent-crimson-subtle)] text-[var(--accent-crimson-text)] border border-[var(--accent-crimson)]/35 font-mono text-[11px] font-bold uppercase tracking-wider">
              <Flame className="w-3.5 h-3.5" />
              <span>ชุดท่องเฉพาะกิจ • ออกสอบข้อเขียนแน่นอน</span>
            </div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight">
              มาตราออกสอบแน่ๆ : วิ.อาญา 2
            </h1>
            <p className="font-legal text-sm text-[var(--text-secondary)]">
              {MUST_MEMORIZE_SOURCE} • แยกเฉพาะ 32 มาตราวางหลักสำหรับข้อเขียนข้อที่ 1-3 พร้อมโหมดปิดคำ (Cloze) และโหมดท่องทีละมาตรา
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onSelectSubject('crim-proc-2', 'summary')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[var(--r-tile)] bg-[var(--bg-tray)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>กลับไปวิชา วิ.อาญา 2</span>
            </button>
          </div>
        </div>

        {/* Mastery Progress Bar */}
        <div className="rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-medium text-[var(--text-secondary)]">
              ความคืบหน้าการท่องชุดออกสอบแน่ๆ
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[var(--text-primary)] heading-display">
                <SpringCounter value={masteredCount} />
              </span>
              <span className="tnum text-sm text-[var(--text-muted)]">
                / {totalCount} มาตรา (<SpringCounter value={masteryPercent} suffix="%" />)
              </span>
            </div>
          </div>

          <div className="flex-1 max-w-md space-y-1.5">
            <div className="h-2.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--signal-primary)] transition-all duration-500"
                style={{ width: `${masteryPercent}%` }}
              />
            </div>
            <div className="tnum flex items-center justify-between text-[11px] text-[var(--text-muted)]">
              <span>ข้อ 1: {MUST_MEMORIZE_STATUTES.filter((s) => s.groupId === 'q1' && masteredSet.has(s.id)).length}/{groupCounts.q1}</span>
              <span>ข้อ 2: {MUST_MEMORIZE_STATUTES.filter((s) => s.groupId === 'q2' && masteredSet.has(s.id)).length}/{groupCounts.q2}</span>
              <span>ข้อ 3: {MUST_MEMORIZE_STATUTES.filter((s) => s.groupId === 'q3' && masteredSet.has(s.id)).length}/{groupCounts.q3}</span>
            </div>
          </div>
        </div>

        {/* Controls Bar */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <RubberTabs<MemorizeMode>
              tabs={modeTabItems}
              activeTab={mode}
              onChange={(id) => {
                setMode(id);
                setDrillRevealed(false);
              }}
              ariaLabel="โหมดการท่องจำ"
              size="sm"
            />
            <RubberTabs<GroupFilter>
              tabs={groupTabItems}
              activeTab={groupFilter}
              onChange={(id) => {
                setGroupFilter(id);
                setDrillIndex(0);
                setDrillRevealed(false);
              }}
              ariaLabel="กรองตามข้อสอบข้อเขียน"
              size="sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="relative w-full sm:w-56 min-w-[200px] shrink-0">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ค้นหาเลขมาตรา / คำสำคัญ..."
                className="w-full pl-8 pr-3 py-1.5 rounded-[var(--r-tile)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--signal-primary)]"
              />
            </label>

            <button
              type="button"
              onClick={() => setUnmasteredOnly((prev) => !prev)}
              aria-pressed={unmasteredOnly}
              className={`px-3 py-1.5 rounded-[var(--r-tile)] text-xs font-medium border transition-colors cursor-pointer ${
                unmasteredOnly
                  ? 'bg-[var(--signal-subtle)] border-[var(--signal-primary)]/40 text-[var(--signal-text)]'
                  : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              เฉพาะที่ยังจำไม่ได้
            </button>

            {mode === 'cloze' && (
              <button
                type="button"
                onClick={handleToggleRevealAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--r-tile)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-medium)] text-xs font-medium text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                {revealAllCloze ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>ปิดคำทั้งหมด</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span>เฉลยทั้งหมด</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Thai Audio Playlist Bar for Must-Memorize Statutes */}
        <TtsPlayerBar
          tts={tts}
          items={ttsPlaylist}
          startIndex={mode === 'drill' ? drillIndex : 0}
          idleLabel={`ฟังเสียงอ่าน 32 มาตรา (${filteredStatutes.length})`}
        />
      </section>

      {/* Empty Filter State */}
      {filteredStatutes.length === 0 && (
        <section className="surface-card p-10 text-center space-y-3">
          <BookmarkCheck className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
          <div className="text-base font-semibold text-[var(--text-primary)]">
            {unmasteredOnly && !query
              ? 'ยอดเยี่ยม! คุณท่องครบทุกมาตราในกลุ่มนี้แล้ว'
              : 'ไม่พบมาตราที่ตรงกับตัวกรอง'}
          </div>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setUnmasteredOnly(false);
              setGroupFilter('all');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[var(--r-tile)] bg-[var(--bg-tray)] hover:bg-[var(--bg-hover)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>ล้างตัวกรองทั้งหมด</span>
          </button>
        </section>
      )}

      {/* DRILL MODE (Single-Statute Active Recall) */}
      {mode === 'drill' && currentDrill && (
        <section className="max-w-3xl mx-auto space-y-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)] px-1">
            <span className="tnum font-medium">
              มาตราที่ {drillIndex + 1} จาก {filteredStatutes.length}
            </span>
            <span>คีย์ลัด: Space เฉลย • ← / → เปลี่ยนมาตรา</span>
          </div>

          <div className="surface-card p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded-full bg-[var(--signal-subtle)] text-[var(--signal-text)] font-semibold">
                    {MUST_MEMORIZE_GROUPS.find((g) => g.id === currentDrill.groupId)?.shortLabel}
                  </span>
                  <span className="text-[var(--text-muted)]">{currentDrill.subGroup}</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                  {currentDrill.code} : {currentDrill.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => onToggleMastered(currentDrill.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  masteredSet.has(currentDrill.id)
                    ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                    : 'bg-[var(--bg-tray)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{masteredSet.has(currentDrill.id) ? 'จำได้แล้ว' : 'ยังไม่คล่อง'}</span>
              </button>
            </div>

            {!drillRevealed ? (
              <button
                type="button"
                onClick={() => setDrillRevealed(true)}
                className="w-full py-12 px-6 rounded-[var(--r-panel)] bg-[var(--bg-tray)] hover:bg-[var(--bg-hover)] border border-dashed border-[var(--border-medium)] text-center space-y-2 transition-colors cursor-pointer"
              >
                <Sparkles className="w-6 h-6 text-[var(--signal-primary)] mx-auto" />
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  ลองท่องตัวบท {currentDrill.code} ในใจ แล้วกดที่นี่หรือกด Space เพื่อตรวจคำตอบ
                </div>
                <div className="text-xs text-[var(--text-muted)]">
                  คำใบ้: {currentDrill.shortCue}
                </div>
              </button>
            ) : (
              <div className="space-y-4">
                <div className="rounded-[var(--r-panel)] bg-[var(--bg-tray)]/70 border border-[var(--border-subtle)] p-5">
                  {renderStatuteBody(currentDrill, 'read')}
                </div>
                <div className="rounded-[var(--r-tile)] bg-[var(--signal-subtle)]/60 border border-[var(--signal-primary)]/20 px-4 py-3 text-xs sm:text-sm text-[var(--text-primary)]">
                  <span className="font-semibold text-[var(--signal-text)]">คำสั้นจำไว: </span>
                  {currentDrill.shortCue}
                </div>
                {currentDrill.note && (
                  <div className="flex items-start gap-2 rounded-[var(--r-tile)] bg-amber-500/10 border border-amber-500/25 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
                    <Info className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{currentDrill.note}</span>
                  </div>
                )}
              </div>
            )}

            {/* Drill Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => {
                  setDrillIndex((prev) => (prev - 1 + filteredStatutes.length) % filteredStatutes.length);
                  setDrillRevealed(false);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[var(--r-tile)] bg-[var(--bg-tray)] hover:bg-[var(--bg-hover)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>ก่อนหน้า</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDrillRevealed((prev) => !prev)}
                  className="px-3.5 py-2 rounded-[var(--r-tile)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-medium)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  {drillRevealed ? 'ซ่อนตัวบท' : 'เฉลยตัวบท'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!masteredSet.has(currentDrill.id)) {
                      onToggleMastered(currentDrill.id);
                    }
                    setDrillIndex((prev) => (prev + 1) % filteredStatutes.length);
                    setDrillRevealed(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--r-tile)] bg-[var(--signal-primary)] hover:bg-[var(--signal-hover)] text-[var(--text-inverse)] text-xs font-semibold cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>จำได้แล้ว & ไปต่อ</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDrillIndex((prev) => (prev + 1) % filteredStatutes.length);
                  setDrillRevealed(false);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[var(--r-tile)] bg-[var(--bg-tray)] hover:bg-[var(--bg-hover)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
              >
                <span>ถัดไป</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* READ & CLOZE MODES (Grouped by ข้อเขียน 1 / 2 / 3) */}
      {mode !== 'drill' &&
        groupedSections.map(({ group, items, subGroups }) => (
          <section key={group.id} className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 px-1">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                  {group.title}
                </h2>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                  {group.subtitle}
                </p>
              </div>
              <span className="tnum text-xs font-medium text-[var(--text-muted)]">
                จำได้แล้ว {items.filter((s) => masteredSet.has(s.id)).length} / {items.length} มาตรา
              </span>
            </div>

            <div className="space-y-5">
              {subGroups.map((sg) => (
                <div key={sg.name} className="space-y-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--bg-tray)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)]">
                    <span>{sg.name}</span>
                    <span className="tnum text-[var(--text-muted)]">({sg.items.length})</span>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 max-w-4xl">
                    {sg.items.map((item) => {
                      const isMastered = masteredSet.has(item.id);
                      return (
                        <article
                          key={item.id}
                          className={`surface-card p-5 sm:p-6 space-y-3.5 transition-colors ${
                            isMastered ? 'border-emerald-500/30' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm sm:text-base font-bold text-[var(--signal-text)]">
                                  {item.code}
                                </span>
                                <span className="text-sm sm:text-base font-semibold text-[var(--text-primary)]">
                                  {item.title}
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => onToggleMastered(item.id)}
                              aria-pressed={isMastered}
                              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                                isMastered
                                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-[var(--bg-tray)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{isMastered ? 'จำได้แล้ว' : 'ติ๊กว่าจำได้'}</span>
                            </button>
                          </div>

                          {renderStatuteBody(item, mode)}

                          <div className="rounded-[var(--r-tile)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
                            <span className="font-semibold text-[var(--text-primary)]">
                              จำสั้น:{' '}
                            </span>
                            {item.shortCue}
                          </div>

                          {item.note && (
                            <div className="flex items-start gap-2 rounded-[var(--r-tile)] bg-amber-500/10 border border-amber-500/25 px-3.5 py-2 text-xs text-amber-900 dark:text-amber-200">
                              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span>{item.note}</span>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
    </div>
  );
}
