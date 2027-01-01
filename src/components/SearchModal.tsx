import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ClipboardCheck,
  Compass,
  Scale,
  Search,
  Target,
  X,
} from 'lucide-react';
import { loadAllSubjects } from '../data/subjectCatalog';
import type { GlobalSearchResult, SubjectData, SubjectId } from '../types/study';
import { searchSubjectsContent } from '../utils/searchContent';
import type { SubjectTabId } from './subjectTheme';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectResult: (
    subjectId: SubjectId,
    tab: SubjectTabId,
    itemId: string,
  ) => void;
}

type FilterKind = 'all' | GlobalSearchResult['kind'];

const KIND_META: Record<
  GlobalSearchResult['kind'],
  { label: string; tab: SubjectTabId; badgeClass: string }
> = {
  summary: {
    label: 'สรุปความเข้าใจ',
    tab: 'summary',
    badgeClass:
      'bg-blue-500/12 text-blue-800 dark:text-blue-300 border-blue-500/25',
  },
  po82: {
    label: 'โผข้อสอบ 82',
    tab: 'summary',
    badgeClass:
      'bg-rose-500/12 text-rose-800 dark:text-rose-300 border-rose-500/25',
  },
  provision: {
    label: 'ตัวบท/หลัก',
    tab: 'statutes',
    badgeClass:
      'bg-indigo-500/12 text-indigo-800 dark:text-indigo-300 border-indigo-500/25',
  },
  dika: {
    label: 'ฎีกา/กรณีศึกษา',
    tab: 'dikas',
    badgeClass:
      'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/25',
  },
  question: {
    label: 'ข้อสอบฝึกหัด',
    tab: 'practice',
    badgeClass:
      'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-500/25',
  },
};

export function SearchModal({
  isOpen,
  onClose,
  onSelectResult,
}: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<FilterKind>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [loadedSubjects, setLoadedSubjects] = useState<SubjectData[] | null>(
    null,
  );
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && !loadedSubjects) {
      let active = true;
      void loadAllSubjects().then((subjects) => {
        if (active) setLoadedSubjects(subjects);
      });
      return () => {
        active = false;
      };
    }
    return undefined;
  }, [isOpen, loadedSubjects]);

  useEffect(() => {
    if (isOpen) {
      setActiveIndex(0);
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 20);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [isOpen]);

  const rawResults = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed || !loadedSubjects) {
      return [];
    }
    return searchSubjectsContent(loadedSubjects, trimmed);
  }, [query, loadedSubjects]);

  const results = useMemo(() => {
    if (kindFilter === 'all') {
      return rawResults;
    }
    return rawResults.filter((item) => item.kind === kindFilter);
  }, [rawResults, kindFilter]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, kindFilter]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((prev) =>
          results.length > 0 ? Math.min(prev + 1, results.length - 1) : 0,
        );
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((prev) => Math.max(prev - 1, 0));
      } else if (event.key === 'Enter' && results[activeIndex]) {
        event.preventDefault();
        const chosen = results[activeIndex];
        onSelectResult(chosen.subjectId, KIND_META[chosen.kind].tab, chosen.id);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, results, activeIndex, onSelectResult, onClose]);

  if (!isOpen) {
    return null;
  }

  const quickQueries = [
    'มาตรา 420',
    'นิรโทษกรรม',
    'อุทธรณ์',
    'หมายจับ',
    '479/2555',
    'พ.ร.บ.คอมพิวเตอร์',
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-12 sm:pt-20 px-4 bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="ค้นหาเนื้อหาทั้งหมด"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[var(--bg-card)] rounded-[var(--r-card)] shadow-[var(--shadow-modal)] border border-[var(--border-medium)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--border-subtle)]">
          <Search className="w-5 h-5 text-[var(--text-muted)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาสรุป, โผ 82, เลขมาตรา, ฎีกา หรือโจทย์ (รองรับเลขไทย เช่น ม.๔๒๐)..."
            className="flex-1 bg-transparent text-sm sm:text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-2 py-1 rounded-[var(--r-sm)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              ล้าง
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-[var(--r-sm)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            aria-label="ปิดหน้าต่างค้นหา"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Kind Filter Pills */}
        <div className="px-4 py-2.5 bg-[var(--bg-tray)] border-b border-[var(--border-subtle)] flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'ทั้งหมด' },
              { id: 'summary', label: 'สรุปความเข้าใจ' },
              { id: 'po82', label: 'โผ 82' },
              { id: 'provision', label: 'ตัวบท/หลัก' },
              { id: 'dika', label: 'ฎีกา' },
              { id: 'question', label: 'ข้อสอบ' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setKindFilter(item.id)}
              className={`px-2.5 py-1 rounded-[var(--r-sm)] text-xs font-medium transition-colors cursor-pointer ${
                kindFilter === item.id
                  ? 'bg-[var(--signal-primary)] text-[var(--text-inverse)]'
                  : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              {item.label}
            </button>
          ))}
          {query.trim() && (
            <span className="tnum ml-auto text-xs text-[var(--text-muted)]">
              พบ {results.length} รายการ
            </span>
          )}
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto divide-y divide-[var(--border-subtle)]">
          {!query.trim() ? (
            <div className="p-6 text-center space-y-4">
              <p className="text-sm text-[var(--text-secondary)]">
                พิมพ์คำค้นเพื่อค้นหาครอบคลุมทั้ง 11 วิชาในระบบ
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {quickQueries.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setQuery(sample)}
                    className="px-3 py-1.5 rounded-full text-xs font-medium bg-[var(--bg-tray)] hover:bg-[var(--signal-subtle)] text-[var(--text-primary)] hover:text-[var(--signal-text)] border border-[var(--border-subtle)] transition-colors cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          ) : results.length === 0 ? (
            <div className="p-10 text-center space-y-1">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                ไม่พบผลลัพธ์สำหรับ &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                ลองค้นด้วยเลขมาตรา เลขฎีกา หัวข้อโผ 82 หรือคำสำคัญสั้นลง
              </p>
            </div>
          ) : (
            results.map((item, idx) => {
              const meta = KIND_META[item.kind];
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={`${item.kind}-${item.id}`}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    onSelectResult(item.subjectId, meta.tab, item.id);
                    onClose();
                  }}
                  className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--signal-subtle)]/75'
                      : 'hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <div className="mt-0.5 p-2 rounded-[var(--r-sm)] bg-[var(--bg-tray)] text-[var(--text-secondary)] shrink-0">
                    {item.kind === 'summary' && <Compass className="w-4 h-4" />}
                    {item.kind === 'po82' && <Target className="w-4 h-4" />}
                    {item.kind === 'provision' && (
                      <BookOpen className="w-4 h-4" />
                    )}
                    {item.kind === 'dika' && <Scale className="w-4 h-4" />}
                    {item.kind === 'question' && (
                      <ClipboardCheck className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-[var(--r-sm)] text-[10px] font-semibold border ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-[11px] font-medium text-[var(--text-muted)]">
                        {item.subjectName}
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[var(--text-primary)] truncate">
                      {item.title}
                    </div>
                    {item.subtitle && (
                      <div className="text-xs text-[var(--text-muted)] truncate">
                        {item.subtitle}
                      </div>
                    )}
                    <p className="mt-1 text-xs text-[var(--text-secondary)] font-legal line-clamp-2">
                      {item.snippet}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-[var(--bg-tray)] border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          <span>↑↓ เลือก • Enter เปิดรายการ</span>
          <span>Esc ปิด</span>
        </div>
      </div>
    </div>
  );
}
