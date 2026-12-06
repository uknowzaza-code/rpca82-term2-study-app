import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ClipboardCheck, Scale, Search, X } from 'lucide-react';
import { searchAllContent } from '../data/index';
import type { GlobalSearchResult, SubjectId } from '../types/study';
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
  provision: {
    label: 'ตัวบท/หลัก',
    tab: 'statutes',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  dika: {
    label: 'ฎีกา/กรณีศึกษา',
    tab: 'dikas',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  question: {
    label: 'ข้อสอบฝึกหัด',
    tab: 'practice',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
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
  const inputRef = useRef<HTMLInputElement>(null);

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
    if (!trimmed) {
      return [];
    }
    return searchAllContent(trimmed);
  }, [query]);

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
      className="fixed inset-0 z-50 flex items-start justify-center pt-12 sm:pt-20 px-4 bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="ค้นหาเนื้อหาทั้งหมด"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาเลขมาตรา, ฎีกา, คำสำคัญ หรือโจทย์ฝึกหัด (รองรับเลขไทย เช่น ม.๔๒๐)..."
            className="flex-1 bg-transparent text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs text-slate-500 hover:text-slate-800 px-2 py-1 rounded-md hover:bg-slate-100 cursor-pointer"
            >
              ล้าง
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="ปิดหน้าต่างค้นหา"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Kind Filter Pills */}
        <div className="px-4 py-2 bg-slate-50 border-b border-slate-200/80 flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'ทั้งหมด' },
              { id: 'provision', label: 'ตัวบท/หลัก' },
              { id: 'dika', label: 'ฎีกา/กรณีศึกษา' },
              { id: 'question', label: 'ข้อสอบ' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setKindFilter(item.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                kindFilter === item.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
          {query.trim() && (
            <span className="ml-auto text-xs text-slate-500">
              พบ {results.length} รายการ
            </span>
          )}
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto divide-y divide-slate-100">
          {!query.trim() ? (
            <div className="p-6 text-center space-y-4">
              <p className="text-sm text-slate-500">
                พิมพ์คำค้นเพื่อค้นหาครอบคลุมทั้ง 11 วิชาในระบบ
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {quickQueries.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setQuery(sample)}
                    className="px-3 py-1.5 rounded-full text-xs font-medium bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 transition-colors cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          ) : results.length === 0 ? (
            <div className="p-10 text-center space-y-1">
              <p className="text-sm font-medium text-slate-700">
                ไม่พบผลลัพธ์สำหรับ &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs text-slate-500">
                ลองค้นด้วยเลขมาตรา เลขฎีกา หรือคำสำคัญสั้นลง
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
                    isSelected ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="mt-0.5 p-2 rounded-lg bg-slate-100 text-slate-600 shrink-0">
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
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        {item.subjectName}
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-900 truncate">
                      {item.title}
                    </div>
                    {item.subtitle && (
                      <div className="text-xs text-slate-500 truncate">
                        {item.subtitle}
                      </div>
                    )}
                    <p className="mt-1 text-xs text-slate-600 font-legal line-clamp-2">
                      {item.snippet}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
          <span>↑↓ เลือก • Enter เปิดรายการ</span>
          <span>Esc ปิด</span>
        </div>
      </div>
    </div>
  );
}
