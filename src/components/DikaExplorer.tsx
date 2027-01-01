import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Filter,
  Scale,
  Search,
  Star,
  Tag,
} from 'lucide-react';
import type { DikaCase, UserStudyState } from '../types/study';
import { normalizeThaiLegalText } from '../utils/thaiText';

interface DikaExplorerProps {
  dikas: DikaCase[];
  studyState: UserStudyState;
  selectedItemId?: string;
  hasStatutes?: boolean;
  hasRealDikas?: boolean;
  onToggleMastered: (id: string) => void;
  onToggleStarred: (id: string) => void;
}

export function DikaExplorer({
  dikas,
  studyState,
  selectedItemId,
  hasStatutes = true,
  hasRealDikas = true,
  onToggleMastered,
  onToggleStarred,
}: DikaExplorerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProvision, setSelectedProvision] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [focusedDikaId, setFocusedDikaId] = useState<string | undefined>(
    selectedItemId,
  );

  useEffect(() => {
    if (selectedItemId) {
      setFocusedDikaId(selectedItemId);
      setSelectedProvision('all');
      setSelectedTag('all');
      setSearchQuery('');
    }
  }, [selectedItemId]);

  const allProvisions = useMemo(() => {
    const set = new Set<string>();
    for (const dika of dikas) {
      for (const code of dika.relatedProvisions) {
        set.add(code);
      }
    }
    return Array.from(set);
  }, [dikas]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const dika of dikas) {
      for (const tag of dika.tags) {
        set.add(tag);
      }
    }
    return Array.from(set);
  }, [dikas]);

  const filteredDikas = useMemo(() => {
    const q = normalizeThaiLegalText(searchQuery);
    return dikas.filter((dika) => {
      if (
        selectedProvision !== 'all' &&
        !dika.relatedProvisions.includes(selectedProvision)
      ) {
        return false;
      }
      if (selectedTag !== 'all' && !dika.tags.includes(selectedTag)) {
        return false;
      }
      if (!q) {
        return true;
      }
      const haystack = normalizeThaiLegalText(
        `${dika.caseNumber} ${dika.title} ${dika.facts} ${dika.ruling} ${dika.keyTakeaway} ${dika.relatedProvisions.join(' ')} ${dika.tags.join(' ')}`,
      );
      return haystack.includes(q);
    });
  }, [dikas, searchQuery, selectedProvision, selectedTag]);

  const masteredSet = new Set(studyState.masteredIds);
  const starredSet = new Set(studyState.starredIds);

  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="surface-panel p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                hasRealDikas
                  ? 'ค้นหาเลขฎีกา ข้อเท็จจริง หรือหลักวินิจฉัย...'
                  : 'ค้นหากรณีศึกษา ข้อเท็จจริง หรือประเด็นวิเคราะห์...'
              }
              className="w-full pl-9 pr-3 py-2 rounded-[var(--r-tile)] bg-[var(--bg-input)] border border-[var(--border-medium)] text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <Filter className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
            <select
              aria-label={hasStatutes ? 'กรองตามมาตรา' : 'กรองตามหัวข้อ'}
              value={selectedProvision}
              onChange={(e) => setSelectedProvision(e.target.value)}
              className="tnum w-full px-3 py-2 rounded-[var(--r-tile)] bg-[var(--bg-input)] border border-[var(--border-medium)] text-xs text-[var(--text-primary)]"
            >
              <option value="all">
                {hasStatutes ? 'ทุกมาตรา' : 'ทุกหัวข้อ'} ({allProvisions.length})
              </option>
              {allProvisions.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <Tag className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
            <select
              aria-label="กรองตามแท็ก"
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
              className="tnum w-full px-3 py-2 rounded-[var(--r-tile)] bg-[var(--bg-input)] border border-[var(--border-medium)] text-xs text-[var(--text-primary)]"
            >
              <option value="all">ทุกประเด็น ({allTags.length})</option>
              {allTags.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
          </div>
        </div>

        {allTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedTag('all')}
              className={`tnum px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                selectedTag === 'all'
                  ? 'bg-[var(--signal-primary)] text-[var(--text-inverse)] border-transparent'
                  : 'bg-[var(--bg-tray)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              ทั้งหมด ({dikas.length})
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() =>
                  setSelectedTag((prev) => (prev === tag ? 'all' : tag))
                }
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                  selectedTag === tag
                    ? 'bg-[var(--signal-primary)] text-[var(--text-inverse)] border-transparent'
                    : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Dika Cards */}
      {filteredDikas.length === 0 ? (
        <div className="surface-card p-10 text-center text-sm text-[var(--text-muted)]">
          ไม่พบฎีกาหรือกรณีศึกษาที่ตรงกับเงื่อนไขการกรอง
        </div>
      ) : (
        <div className="space-y-4">
          {filteredDikas.map((dika) => {
            const isFocused = focusedDikaId === dika.id;
            const isMastered = masteredSet.has(dika.id);
            const isStarred = starredSet.has(dika.id);

            return (
              <article
                key={dika.id}
                className={`surface-card p-5 sm:p-6 transition-all space-y-4 ${
                  isFocused ? 'ring-2 ring-[var(--signal-primary)]' : ''
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="tnum inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[var(--r-sm)] text-xs font-bold bg-amber-500/12 text-amber-900 dark:text-amber-300 border border-amber-500/25">
                        <Scale className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        {dika.caseNumber}
                      </span>
                      {dika.relatedProvisions.map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setSelectedProvision(code)}
                          className="tnum px-2 py-0.5 rounded-[var(--r-sm)] text-[11px] font-semibold bg-[var(--signal-subtle)] text-[var(--signal-text)] hover:opacity-85 cursor-pointer"
                        >
                          {code}
                        </button>
                      ))}
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                      {dika.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleStarred(dika.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[var(--r-tile)] text-xs font-medium border transition-colors cursor-pointer ${
                        isStarred
                          ? 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/30'
                          : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-medium)] hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${isStarred ? 'fill-amber-400 text-amber-500' : ''}`}
                      />
                      <span>{isStarred ? 'ปักดาว' : 'ดาว'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleMastered(dika.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[var(--r-tile)] text-xs font-medium border transition-colors cursor-pointer ${
                        isMastered
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-medium)] hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isMastered ? 'ทบทวนแล้ว' : 'เข้าใจแล้ว'}</span>
                    </button>
                  </div>
                </div>

                {/* Structured FIDS Breakdown (Facts, Issues, Decision, Significance) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div className="p-4 rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-secondary)]">
                      <span className="w-5 h-5 rounded-[6px] bg-[var(--bg-card)] border border-[var(--border-medium)] text-[11px] font-bold flex items-center justify-center text-[var(--text-primary)]">
                        F
                      </span>
                      <span>ข้อเท็จจริง (Facts)</span>
                    </div>
                    <p className="font-legal text-sm text-[var(--text-primary)] whitespace-pre-line">
                      {dika.facts}
                    </p>
                  </div>

                  <div className="p-4 rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-subtle)] space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-secondary)]">
                      <span className="w-5 h-5 rounded-[6px] bg-[var(--bg-card)] border border-[var(--border-medium)] text-[11px] font-bold flex items-center justify-center text-[var(--text-primary)]">
                        I
                      </span>
                      <span>
                        {hasStatutes
                          ? 'ประเด็นและมาตราที่วินิจฉัย (Issues)'
                          : 'ประเด็นสำคัญที่พิจารณา (Issues)'}
                      </span>
                    </div>
                    <p className="font-legal text-sm text-[var(--text-primary)]">
                      {dika.title}
                    </p>
                    {dika.relatedProvisions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {dika.relatedProvisions.map((code) => (
                          <span
                            key={code}
                            className="tnum px-2 py-0.5 rounded-[var(--r-sm)] text-[11px] font-medium bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
                          >
                            {code}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-[var(--r-panel)] bg-[var(--signal-subtle)]/55 border border-[var(--border-subtle)] space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--signal-text)]">
                    <span className="w-5 h-5 rounded-[6px] bg-[var(--signal-primary)] text-[var(--text-inverse)] text-[11px] font-bold flex items-center justify-center">
                      D
                    </span>
                    <span>
                      {hasRealDikas
                        ? 'คำวินิจฉัยศาลฎีกา (Decision)'
                        : 'ผลวิเคราะห์และแนวทางปฏิบัติ (Decision)'}
                    </span>
                  </div>
                  <p className="font-legal text-sm text-[var(--text-primary)] whitespace-pre-line">
                    {dika.ruling}
                  </p>
                </div>

                <div className="p-4 rounded-[var(--r-panel)] bg-emerald-500/10 border border-emerald-500/25 flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-[6px] bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    S
                  </span>
                  <div className="text-xs sm:text-sm text-emerald-950 dark:text-emerald-100 font-legal">
                    <span className="font-sans font-bold">หลักที่นำไปใช้ในห้องสอบ (Significance): </span>
                    {dika.keyTakeaway}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[var(--text-muted)]">
                  <div className="flex flex-wrap gap-1.5">
                    {dika.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-full bg-[var(--bg-tray)] text-[var(--text-secondary)]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5" />
                    {dika.sourceFile}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
