import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Filter,
  Scale,
  Search,
  Sparkles,
  Star,
  Tag,
} from 'lucide-react';
import type { DikaCase, UserStudyState } from '../types/study';
import { normalizeThaiLegalText } from '../utils/thaiText';

interface DikaExplorerProps {
  dikas: DikaCase[];
  studyState: UserStudyState;
  selectedItemId?: string;
  onToggleMastered: (id: string) => void;
  onToggleStarred: (id: string) => void;
}

export function DikaExplorer({
  dikas,
  studyState,
  selectedItemId,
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
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาเลขฎีกา ข้อเท็จจริง หรือหลักวินิจฉัย..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              aria-label="กรองตามมาตรา"
              value={selectedProvision}
              onChange={(e) => setSelectedProvision(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">ทุกมาตรา ({allProvisions.length})</option>
              {allProvisions.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <Tag className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              aria-label="กรองตามแท็ก"
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                selectedTag === 'all'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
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
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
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
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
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
                className={`bg-white rounded-2xl border p-5 sm:p-6 shadow-2xs transition-all space-y-4 ${
                  isFocused
                    ? 'border-indigo-400 ring-2 ring-indigo-100'
                    : 'border-slate-200/90'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-bold bg-amber-50 text-amber-900 border border-amber-200">
                        <Scale className="w-3.5 h-3.5 text-amber-600" />
                        {dika.caseNumber}
                      </span>
                      {dika.relatedProvisions.map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setSelectedProvision(code)}
                          className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 cursor-pointer"
                        >
                          {code}
                        </button>
                      ))}
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900">
                      {dika.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleStarred(dika.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                        isStarred
                          ? 'bg-amber-50 text-amber-800 border-amber-300'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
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
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                        isMastered
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isMastered ? 'ทบทวนแล้ว' : 'เข้าใจแล้ว'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1.5">
                    <div className="text-xs font-bold text-slate-700">
                      ข้อเท็จจริง
                    </div>
                    <p className="font-legal text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                      {dika.facts}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-200/70 space-y-1.5">
                    <div className="text-xs font-bold text-indigo-900">
                      คำวินิจฉัย / หลักกฎหมาย
                    </div>
                    <p className="font-legal text-sm leading-relaxed text-slate-800 whitespace-pre-line">
                      {dika.ruling}
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm text-emerald-950 font-legal leading-relaxed">
                    <span className="font-sans font-bold">จุดเน้นเข้าห้องสอบ: </span>
                    {dika.keyTakeaway}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
                  <div className="flex flex-wrap gap-1.5">
                    {dika.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 text-slate-400">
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
