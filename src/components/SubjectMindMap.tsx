import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  GitBranch,
  Link2,
  RotateCcw,
  Search,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { SubjectData } from '../types/study';
import {
  buildSubjectMindMap,
  type MindMapConnectionType,
  type MindMapCrossLink,
} from '../utils/mindMapBuilder';
import { normalizeThaiLegalText } from '../utils/thaiText';
import {
  getSubjectCatalogCode,
  getSubjectTerminology,
  type SubjectTabId,
} from './subjectTheme';

interface SubjectMindMapProps {
  subject: SubjectData;
  masteredIds: string[];
  onToggleMastered?: (id: string) => void;
  onJumpToTab: (tab: SubjectTabId, itemId?: string) => void;
}

const CONNECTION_BADGE: Record<
  MindMapConnectionType,
  { label: string; strokeColor: string; pillClass: string }
> = {
  'direct-ref': {
    label: 'อ้างอิงข้ามมาตรา',
    strokeColor: 'var(--accent-crimson)',
    pillClass:
      'bg-[var(--accent-crimson-subtle)] text-[var(--accent-crimson-text)] border-[var(--accent-crimson)]/40',
  },
  po82: {
    label: 'ออกสอบคู่ในโผ 82',
    strokeColor: 'var(--accent-brass)',
    pillClass:
      'bg-amber-500/15 text-amber-900 dark:text-amber-200 border-amber-500/35',
  },
  dika: {
    label: 'เชื่อมในฎีกา/กรณีศึกษา',
    strokeColor: 'var(--signal-primary)',
    pillClass:
      'bg-[var(--signal-subtle)] text-[var(--signal-text)] border-[var(--border-medium)]',
  },
  question: {
    label: 'ปรับบทคู่ในโจทย์',
    strokeColor: '#059669',
    pillClass:
      'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-500/30',
  },
  topic: {
    label: 'หมวดเดียวกัน',
    strokeColor: 'var(--text-muted)',
    pillClass:
      'bg-[var(--bg-tray)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
  },
};

function makeBranchCurve(x1: number, y1: number, x2: number, y2: number): string {
  const midX = (x1 + x2) / 2;
  return `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;
}

function makeCrossArc(link: MindMapCrossLink): string {
  const ctrlX = Math.max(link.x1, link.x2) + link.arcDepth;
  return `M ${link.x1} ${link.y1} C ${ctrlX} ${link.y1}, ${ctrlX} ${link.y2}, ${link.x2} ${link.y2}`;
}

export function SubjectMindMap({
  subject,
  masteredIds,
  onToggleMastered,
  onJumpToTab,
}: SubjectMindMapProps) {
  const graph = useMemo(() => buildSubjectMindMap(subject), [subject]);
  const terms = getSubjectTerminology(subject);
  const catalogCode = getSubjectCatalogCode(subject.id);
  const masteredSet = useMemo(() => new Set(masteredIds), [masteredIds]);

  const [selectedId, setSelectedId] = useState<string>(
    () => graph.leaves[0]?.id ?? graph.sections[0]?.id ?? graph.root.id,
  );
  const [showCrossLinks, setShowCrossLinks] = useState(true);
  const [unmasteredOnly, setUnmasteredOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [zoom, setZoom] = useState<number>(1);

  // Reset selected node cleanly if subject changes
  const effectiveSelectedId = useMemo(() => {
    const exists =
      selectedId === graph.root.id ||
      graph.sections.some((s) => s.id === selectedId) ||
      graph.leaves.some((l) => l.id === selectedId);
    if (exists) return selectedId;
    return graph.leaves[0]?.id ?? graph.sections[0]?.id ?? graph.root.id;
  }, [graph, selectedId]);

  const crossLinkCountByLeaf = useMemo(() => {
    const counts = new Map<string, number>();
    for (const link of graph.crossLinks) {
      counts.set(link.sourceId, (counts.get(link.sourceId) ?? 0) + 1);
      counts.set(link.targetId, (counts.get(link.targetId) ?? 0) + 1);
    }
    return counts;
  }, [graph.crossLinks]);

  const normalizedQuery = normalizeThaiLegalText(searchQuery);

  const matchingNodeIds = useMemo(() => {
    if (!normalizedQuery) return null;
    const ids = new Set<string>();
    for (const sec of graph.sections) {
      const hay = normalizeThaiLegalText(
        `${sec.title} ${sec.summary} ${sec.keyPoints.join(' ')}`,
      );
      if (hay.includes(normalizedQuery)) {
        ids.add(sec.id);
        sec.childIds.forEach((cid) => ids.add(cid));
      }
    }
    for (const leaf of graph.leaves) {
      const hay = normalizeThaiLegalText(
        `${leaf.code} ${leaf.title} ${leaf.topic} ${leaf.shortText}`,
      );
      if (hay.includes(normalizedQuery)) {
        ids.add(leaf.id);
        ids.add(leaf.sectionId);
      }
    }
    return ids;
  }, [graph, normalizedQuery]);

  // Compute highlighted cluster for the selected node
  const highlightedIds = useMemo(() => {
    const set = new Set<string>([effectiveSelectedId]);
    if (effectiveSelectedId === graph.root.id) {
      graph.sections.forEach((s) => set.add(s.id));
      graph.leaves.forEach((l) => set.add(l.id));
      return set;
    }

    const selectedSection = graph.sections.find(
      (s) => s.id === effectiveSelectedId,
    );
    if (selectedSection) {
      set.add(graph.root.id);
      selectedSection.childIds.forEach((cid) => set.add(cid));
      return set;
    }

    const selectedLeaf = graph.leaves.find((l) => l.id === effectiveSelectedId);
    if (selectedLeaf) {
      set.add(graph.root.id);
      set.add(selectedLeaf.sectionId);
      for (const link of graph.crossLinks) {
        if (link.sourceId === selectedLeaf.id) set.add(link.targetId);
        if (link.targetId === selectedLeaf.id) set.add(link.sourceId);
      }
    }
    return set;
  }, [effectiveSelectedId, graph]);

  const selectedSection = graph.sections.find(
    (s) => s.id === effectiveSelectedId,
  );
  const selectedLeaf = graph.leaves.find((l) => l.id === effectiveSelectedId);

  const selectedLeafLinks = useMemo(() => {
    if (!selectedLeaf) return [];
    return graph.crossLinks
      .filter(
        (l) => l.sourceId === selectedLeaf.id || l.targetId === selectedLeaf.id,
      )
      .map((link) => {
        const peerId =
          link.sourceId === selectedLeaf.id ? link.targetId : link.sourceId;
        const peerLeaf = graph.leaves.find((lf) => lf.id === peerId);
        return { link, peerLeaf };
      })
      .filter(
        (entry): entry is { link: MindMapCrossLink; peerLeaf: NonNullable<typeof entry.peerLeaf> } =>
          Boolean(entry.peerLeaf),
      );
  }, [graph.crossLinks, graph.leaves, selectedLeaf]);

  const leafItemNoun = graph.hasStatutes ? 'มาตรา' : 'หลักสำคัญ';

  const isNodeDimmed = (nodeId: string, provisionId?: string): boolean => {
    if (matchingNodeIds && !matchingNodeIds.has(nodeId)) {
      return true;
    }
    if (unmasteredOnly && provisionId && masteredSet.has(provisionId)) {
      return true;
    }
    if (effectiveSelectedId !== graph.root.id && !highlightedIds.has(nodeId)) {
      return true;
    }
    return false;
  };

  return (
    <div className="space-y-4">
      {/* Control Bar */}
      <div className="surface-card p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-[var(--accent-brass)]" />
              <h2 className="font-editorial text-lg font-bold text-[var(--text-primary)]">
                {graph.hasStatutes
                  ? `แผนผังสรุปวิชา & เชื่อมโยงมาตราที่เกี่ยวข้อง (${subject.shortName})`
                  : `แผนผังสรุปโครงสร้างแนวคิดและหลักสำคัญ (${subject.shortName})`}
              </h2>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {graph.hasStatutes
                ? `คลิกที่หัวข้อหรือมาตราเพื่อไฮไลต์กลุ่มมาตราที่เชื่อมโยงกัน (${graph.sections.length} กิ่งหลัก · ${graph.leaves.length} มาตรา · ${graph.crossLinks.length} เส้นเชื่อมข้ามมาตรา)`
                : `คลิกที่หัวข้อหรือหลักสำคัญเพื่อดูความเชื่อมโยงของเนื้อหาทั้งหมด (${graph.sections.length} กิ่งหลัก · ${graph.leaves.length} หลักสำคัญ · ${graph.crossLinks.length} ความเชื่อมโยง)`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="relative w-48 sm:w-56">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  graph.hasStatutes
                    ? 'ค้นหามาตรา / หัวข้อในผัง...'
                    : 'ค้นหาหลักสำคัญในผัง...'
                }
                className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[var(--bg-input)] border border-[var(--border-medium)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </label>

            {graph.crossLinks.length > 0 && (
              <button
                type="button"
                onClick={() => setShowCrossLinks((prev) => !prev)}
                aria-pressed={showCrossLinks}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                  showCrossLinks
                    ? 'bg-amber-500/15 text-amber-900 dark:text-amber-200 border-amber-500/40'
                    : 'bg-[var(--bg-tray)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>
                  {graph.hasStatutes ? 'เส้นเชื่อมมาตรา' : 'เส้นเชื่อมหลักวิชา'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setUnmasteredOnly((prev) => !prev)}
              aria-pressed={unmasteredOnly}
              className={`px-2.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                unmasteredOnly
                  ? 'bg-[var(--signal-subtle)] text-[var(--signal-text)] border-[var(--signal-primary)]'
                  : 'bg-[var(--bg-tray)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
              }`}
            >
              เน้นที่ยังจำไม่ได้
            </button>

            <div className="inline-flex items-center border border-[var(--border-medium)] bg-[var(--bg-tray)]">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.7, Math.round((z - 0.1) * 10) / 10))}
                className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="ย่อแผนผัง"
                title="ย่อ"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="tnum px-2 font-mono text-[11px] font-bold text-[var(--text-primary)]">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.25, Math.round((z + 0.1) * 10) / 10))}
                className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="ขยายแผนผัง"
                title="ขยาย"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setSearchQuery('');
                  setUnmasteredOnly(false);
                  setSelectedId(graph.root.id);
                }}
                className="p-1.5 border-l border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="รีเซ็ตมุมมองแผนผัง"
                title="ดูภาพรวมทั้งหมด"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Compact Legend */}
        <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 inline-block bg-[#0D1620] border border-[#C8A24A]" />
            <span>แกนหลักรายวิชา</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 inline-block bg-[var(--bg-card)] border-l-2 border-l-[var(--signal-primary)] border border-[var(--border-medium)]" />
            <span>หัวข้อสรุป</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 inline-block bg-[var(--bg-card)] border border-emerald-500" />
            <span>จำได้แล้ว</span>
          </span>
          {graph.crossLinks.length > 0 && (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 border-t-2 border-dashed border-[var(--accent-crimson)]" />
                <span>อ้างอิงข้ามโดยตรง</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 border-t-2 border-dashed border-[var(--accent-brass)]" />
                <span>ออกสอบคู่โผ 82 / ฎีกา / โจทย์</span>
              </span>
            </>
          )}
        </div>
      </div>

      {/* Interactive Zoomable Mind Map Canvas */}
      <div className="surface-card overflow-x-auto bg-[var(--bg-tray)]/40">
        <div
          style={{
            width: Math.round(graph.canvasWidth * zoom),
            height: Math.round(graph.canvasHeight * zoom),
            position: 'relative',
          }}
          className="mx-auto"
        >
          <div
            style={{
              width: graph.canvasWidth,
              height: graph.canvasHeight,
              transform: `scale(${zoom})`,
              transformOrigin: 'top left',
              position: 'relative',
            }}
          >
            {/* SVG Edge & Cross-Link Layer */}
            <svg
              width={graph.canvasWidth}
              height={graph.canvasHeight}
              viewBox={`0 0 ${graph.canvasWidth} ${graph.canvasHeight}`}
              className="absolute inset-0 pointer-events-none"
              aria-hidden="true"
            >
              {/* Tree Branch Curves */}
              {graph.branchEdges.map((edge) => {
                const isActive =
                  effectiveSelectedId === graph.root.id ||
                  (highlightedIds.has(edge.fromId) &&
                    highlightedIds.has(edge.toId));
                return (
                  <path
                    key={edge.id}
                    d={makeBranchCurve(edge.x1, edge.y1, edge.x2, edge.y2)}
                    fill="none"
                    stroke={
                      isActive
                        ? edge.level === 'root-to-section'
                          ? 'var(--accent-brass)'
                          : 'var(--signal-primary)'
                        : 'var(--border-medium)'
                    }
                    strokeWidth={isActive ? 2.2 : 1.3}
                    strokeOpacity={isActive ? 0.92 : 0.32}
                  />
                );
              })}

              {/* Cross-Statute / Cross-Principle Relationship Arcs */}
              {showCrossLinks &&
                graph.crossLinks.map((link) => {
                  const isDirectlySelected =
                    selectedLeaf &&
                    (link.sourceId === selectedLeaf.id ||
                      link.targetId === selectedLeaf.id);
                  const isOverview = effectiveSelectedId === graph.root.id;
                  const meta = CONNECTION_BADGE[link.connectionType];
                  return (
                    <g key={link.id}>
                      <path
                        d={makeCrossArc(link)}
                        fill="none"
                        stroke={meta.strokeColor}
                        strokeWidth={isDirectlySelected ? 2.6 : 1.4}
                        strokeDasharray={isDirectlySelected ? '6 3' : '4 4'}
                        strokeOpacity={
                          isDirectlySelected ? 1 : isOverview ? 0.55 : 0.14
                        }
                      />
                      {isDirectlySelected && (
                        <>
                          <circle
                            cx={link.x1}
                            cy={link.y1}
                            r={4}
                            fill={meta.strokeColor}
                          />
                          <circle
                            cx={link.x2}
                            cy={link.y2}
                            r={4}
                            fill={meta.strokeColor}
                          />
                        </>
                      )}
                    </g>
                  );
                })}
            </svg>

            {/* Root Subject Node */}
            <button
              type="button"
              onClick={() => setSelectedId(graph.root.id)}
              style={{
                left: graph.root.x,
                top: graph.root.y,
                width: graph.root.width,
                height: graph.root.height,
              }}
              aria-pressed={effectiveSelectedId === graph.root.id}
              className={`absolute p-3.5 text-left bg-[#0D1620] text-[#FAF6EC] border-2 transition-all cursor-pointer flex flex-col justify-between ${
                effectiveSelectedId === graph.root.id
                  ? 'border-[#DFBA64] shadow-[3px_3px_0_#C8A24A]'
                  : 'border-[#C8A24A]/60 hover:border-[#DFBA64]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold tracking-wider uppercase text-[#DFBA64]">
                  {catalogCode}
                </span>
                <span className="font-mono text-[10px] text-[#CBD5E1]">
                  ภาพรวมทั้งหมด
                </span>
              </div>
              <div className="font-editorial text-lg font-bold leading-tight text-[#FAF6EC]">
                {graph.root.title}
              </div>
              <p className="text-[11px] text-[#D7D0C2] line-clamp-2 leading-snug">
                {graph.root.mentalModel}
              </p>
            </button>

            {/* Section Branch Nodes */}
            {graph.sections.map((sec) => {
              const isSelected = effectiveSelectedId === sec.id;
              const dimmed = isNodeDimmed(sec.id);
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setSelectedId(sec.id)}
                  style={{
                    left: sec.x,
                    top: sec.y,
                    width: sec.width,
                    height: sec.height,
                  }}
                  aria-pressed={isSelected}
                  className={`absolute px-3 py-2.5 text-left bg-[var(--bg-card)] border border-l-[3px] transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'border-[var(--signal-primary)] border-l-[var(--accent-crimson)] shadow-[2px_2px_0_var(--accent-brass)]'
                      : 'border-[var(--border-medium)] border-l-[var(--signal-primary)] hover:border-[var(--border-strong)]'
                  } ${dimmed ? 'opacity-35' : 'opacity-100'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="tnum font-mono text-[10px] font-bold text-[var(--accent-brass-text)]">
                      กิ่ง {String(sec.sectionIndex).padStart(2, '0')}
                    </span>
                    <span className="tnum font-mono text-[10px] text-[var(--text-muted)]">
                      {sec.childIds.length} {leafItemNoun}
                    </span>
                  </div>
                  <div className="font-editorial text-[13px] font-bold text-[var(--text-primary)] line-clamp-2 leading-snug">
                    {sec.title}
                  </div>
                </button>
              );
            })}

            {/* Leaf Statute / Principle Nodes */}
            {graph.leaves.map((leaf) => {
              const isSelected = effectiveSelectedId === leaf.id;
              const isPeerHighlighted =
                selectedLeaf &&
                !isSelected &&
                highlightedIds.has(leaf.id);
              const isMastered = masteredSet.has(leaf.provisionId);
              const linkCount = crossLinkCountByLeaf.get(leaf.id) ?? 0;
              const dimmed = isNodeDimmed(leaf.id, leaf.provisionId);

              return (
                <button
                  key={leaf.id}
                  type="button"
                  onClick={() => setSelectedId(leaf.id)}
                  style={{
                    left: leaf.x,
                    top: leaf.y,
                    width: leaf.width,
                    height: leaf.height,
                  }}
                  aria-pressed={isSelected}
                  className={`absolute px-3 py-2 text-left bg-[var(--bg-card)] border transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'border-2 border-[var(--accent-crimson)] shadow-[2px_2px_0_var(--accent-crimson)]'
                      : isPeerHighlighted
                        ? 'border-2 border-[var(--accent-brass)] bg-[var(--signal-subtle)]/35'
                        : isMastered
                          ? 'border-emerald-500/65 hover:border-emerald-500'
                          : 'border-[var(--border-medium)] hover:border-[var(--border-strong)]'
                  } ${dimmed ? 'opacity-30' : 'opacity-100'}`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-mono text-[11px] font-bold text-[var(--signal-text)] truncate">
                      {leaf.code}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {isMastered && (
                        <CheckCircle2
                          className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"
                          aria-label="จำได้แล้ว"
                        />
                      )}
                      {linkCount > 0 && (
                        <span className="tnum font-mono text-[10px] font-bold px-1.5 py-0.25 bg-amber-500/15 text-amber-900 dark:text-amber-200 border border-amber-500/35">
                          เชื่อม {linkCount}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-[var(--text-primary)] line-clamp-1">
                    {leaf.title}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Node Inspector & Connected Statutes Drawer */}
      <section className="surface-dossier p-5 space-y-4">
        {selectedLeaf ? (
          <>
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3.5">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 bg-[#0D1620] text-[#DFBA64]">
                    {selectedLeaf.code}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">
                    {selectedLeaf.topic}
                  </span>
                </div>
                <h3 className="font-editorial text-xl font-bold text-[var(--text-primary)]">
                  {selectedLeaf.title}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {onToggleMastered && (
                  <button
                    type="button"
                    onClick={() => onToggleMastered(selectedLeaf.provisionId)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border transition-colors cursor-pointer ${
                      masteredSet.has(selectedLeaf.provisionId)
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-medium)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {masteredSet.has(selectedLeaf.provisionId)
                        ? 'จำได้แล้ว'
                        : 'ทำเครื่องหมายว่าจำได้'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    onJumpToTab('statutes', selectedLeaf.provisionId)
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold bg-[var(--signal-primary)] text-[var(--text-inverse)] border border-[var(--border-strong)] cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>
                    {graph.hasStatutes
                      ? 'เปิดอ่านตัวบทเต็ม'
                      : 'เปิดอ่านหลักสำคัญเต็ม'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 space-y-2.5">
                <div className="text-xs font-bold text-[var(--signal-text)]">
                  {graph.hasStatutes ? 'สาระสำคัญตัวบทย่อ' : 'สาระสำคัญ'}
                </div>
                <p className="font-legal text-sm leading-[1.85] text-[var(--text-primary)] whitespace-pre-line">
                  {selectedLeaf.shortText}
                </p>
                {selectedLeaf.mnemonic && (
                  <div className="p-3 bg-amber-50/80 dark:bg-amber-950/25 border border-amber-300/60 dark:border-amber-700/50 text-xs text-amber-950 dark:text-amber-100">
                    <span className="font-bold">สูตรช่วยจำ: </span>
                    <span>{selectedLeaf.mnemonic}</span>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 space-y-2.5 lg:border-l lg:border-[var(--border-subtle)] lg:pl-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--accent-crimson-text)] inline-flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5" />
                    <span>
                      {graph.hasStatutes
                        ? `มาตราที่เชื่อมโยงกัน (${selectedLeafLinks.length})`
                        : `หลักสำคัญที่เชื่อมโยงกัน (${selectedLeafLinks.length})`}
                    </span>
                  </span>
                </div>

                {selectedLeafLinks.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    {graph.hasStatutes
                      ? 'มาตรานี้เป็นหลักเฉพาะในกิ่งนี้ ไม่มีเส้นเชื่อมข้ามไปยังมาตราอื่นในแผนผัง'
                      : 'หลักสำคัญนี้อยู่เฉพาะในกิ่งนี้ ไม่มีเส้นเชื่อมข้ามกิ่งเพิ่มเติม'}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {selectedLeafLinks.map(({ link, peerLeaf }) => {
                      const badge = CONNECTION_BADGE[link.connectionType];
                      return (
                        <li key={link.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedId(peerLeaf.id)}
                            className="w-full text-left p-2.5 bg-[var(--bg-tray)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] transition-colors cursor-pointer space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-xs font-bold text-[var(--signal-text)]">
                                {peerLeaf.code}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-1.5 py-0.25 border ${badge.pillClass}`}
                              >
                                {badge.label}
                              </span>
                            </div>
                            <div className="text-xs font-semibold text-[var(--text-primary)]">
                              {peerLeaf.title}
                            </div>
                            <p className="text-[11px] text-[var(--text-secondary)]">
                              {link.reasons[0]}
                            </p>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </>
        ) : selectedSection ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
              <div>
                <div className="font-mono text-xs font-bold text-[var(--accent-brass-text)]">
                  กิ่งที่ {String(selectedSection.sectionIndex).padStart(2, '0')} · หัวข้อสรุป
                </div>
                <h3 className="font-editorial text-xl font-bold text-[var(--text-primary)]">
                  {selectedSection.title}
                </h3>
              </div>
              <span className="tnum font-mono text-xs text-[var(--text-muted)]">
                เชื่อม {selectedSection.childIds.length} {leafItemNoun}
              </span>
            </div>
            <p className="font-legal text-sm text-[var(--text-primary)] leading-relaxed">
              {selectedSection.summary}
            </p>
            {selectedSection.keyPoints.length > 0 && (
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-[var(--text-secondary)]">
                {selectedSection.keyPoints.map((kp, i) => (
                  <li
                    key={i}
                    className="p-2.5 bg-[var(--bg-tray)] border border-[var(--border-subtle)]"
                  >
                    {kp}
                  </li>
                ))}
              </ul>
            )}
            {selectedSection.examTraps.length > 0 && (
              <div className="p-3 bg-[var(--accent-crimson-subtle)] border border-[var(--accent-crimson)]/35 text-xs text-[var(--accent-crimson-text)] space-y-1">
                <div className="font-bold">กับดักข้อสอบในกิ่งนี้:</div>
                {selectedSection.examTraps.map((trap, i) => (
                  <div key={i}>· {trap}</div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="font-mono text-xs font-bold text-[var(--accent-brass-text)]">
              {catalogCode} · ภาพรวมโครงสร้างรายวิชา
            </div>
            <h3 className="font-editorial text-xl font-bold text-[var(--text-primary)]">
              {subject.name}
            </h3>
            <p className="font-legal text-sm text-[var(--text-secondary)] leading-relaxed">
              {graph.root.mentalModel}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              คลิกที่กิ่งหัวข้อหรือ{terms.statuteShortLabel}บนแผนผังด้านบนเพื่อเจาะลึกความเชื่อมโยงทีละจุด
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
