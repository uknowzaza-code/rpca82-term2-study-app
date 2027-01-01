import type {
  ConceptSection,
  LegalProvision,
  SubjectData,
} from '../types/study';
import { getSubjectTerminology } from '../components/subjectTheme';
import { normalizeThaiLegalText } from './thaiText';

export type MindMapConnectionType =
  | 'direct-ref'
  | 'po82'
  | 'dika'
  | 'question'
  | 'topic';

export interface MindMapRootNode {
  id: string;
  title: string;
  subtitle: string;
  mentalModel: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MindMapSectionNode {
  id: string;
  sectionIndex: number;
  title: string;
  summary: string;
  keyPoints: string[];
  examTraps: string[];
  relatedProvisions: string[];
  childIds: string[];
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MindMapLeafNode {
  id: string;
  provisionId: string;
  sectionId: string;
  code: string;
  title: string;
  topic: string;
  shortText: string;
  mnemonic?: string;
  relatedDikaIds: string[];
  isStatute: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MindMapBranchEdge {
  id: string;
  fromId: string;
  toId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  level: 'root-to-section' | 'section-to-leaf';
}

export interface MindMapCrossLink {
  id: string;
  sourceId: string;
  targetId: string;
  sourceCode: string;
  targetCode: string;
  connectionType: MindMapConnectionType;
  reasons: string[];
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  arcDepth: number;
}

export interface SubjectMindMapGraph {
  subjectId: SubjectData['id'];
  hasStatutes: boolean;
  canvasWidth: number;
  canvasHeight: number;
  root: MindMapRootNode;
  sections: MindMapSectionNode[];
  leaves: MindMapLeafNode[];
  branchEdges: MindMapBranchEdge[];
  crossLinks: MindMapCrossLink[];
}

const ROOT_X = 24;
const ROOT_W = 216;
const ROOT_H = 128;

const SECTION_X = 296;
const SECTION_W = 252;
const SECTION_H = 84;

const LEAF_X = 612;
const LEAF_W = 252;
const LEAF_H = 68;

const LEAF_GAP_Y = 14;
const SECTION_GAP_Y = 26;
const CANVAS_PAD_Y = 28;
const ARC_LANE_STEP = 28;

/**
 * Extracts normalized section number tokens (e.g., "134", "134/1", "420")
 * from a Thai legal provision code or reference string.
 */
export function extractStatuteNumbers(text: string): string[] {
  const norm = normalizeThaiLegalText(text);
  const matches = norm.match(/\d+(?:\/\d+)?(?:\s*(?:ทวิ|ตรี|จัตวา|เบญจ))?/g);
  if (!matches) return [];
  const unique = new Set<string>();
  for (const m of matches) {
    const compact = m.replace(/\s+/g, '');
    // Ignore 4-digit Buddhist years like 2555 or 2568
    if (/^25\d{2}$/.test(compact) || /^24\d{2}$/.test(compact)) {
      continue;
    }
    unique.add(compact);
  }
  return Array.from(unique);
}

function provisionMatchesRef(
  provision: LegalProvision,
  refText: string,
): boolean {
  const normRef = normalizeThaiLegalText(refText);
  if (!normRef) return false;
  const normCode = normalizeThaiLegalText(provision.code);
  const normTitle = normalizeThaiLegalText(provision.title);

  if (
    normCode === normRef ||
    normCode.includes(normRef) ||
    normRef.includes(normCode)
  ) {
    return true;
  }

  const provNums = extractStatuteNumbers(provision.code);
  const refNums = extractStatuteNumbers(refText);
  if (provNums.length > 0 && refNums.length > 0) {
    for (const num of provNums) {
      if (refNums.includes(num)) {
        return true;
      }
    }
  }

  return normTitle.length >= 6 && normRef.includes(normTitle);
}

function tokenOverlapScore(a: string, b: string): number {
  const tokensA = new Set(
    normalizeThaiLegalText(a)
      .split(/[\s,./():;-]+/)
      .filter((t) => t.length >= 3),
  );
  const tokensB = normalizeThaiLegalText(b)
    .split(/[\s,./():;-]+/)
    .filter((t) => t.length >= 3);
  let score = 0;
  for (const t of tokensB) {
    if (tokensA.has(t)) score += 1;
  }
  return score;
}

function assignProvisionToSection(
  provision: LegalProvision,
  sections: ConceptSection[],
): ConceptSection | undefined {
  if (sections.length === 0) return undefined;

  // 1. Direct match on section.relatedProvisions
  for (const sec of sections) {
    for (const ref of sec.relatedProvisions ?? []) {
      if (provisionMatchesRef(provision, ref)) {
        return sec;
      }
    }
  }

  // 2. Best lexical overlap between provision topic/title/code and section text
  const provText = `${provision.code} ${provision.title} ${provision.topic} ${provision.shortText}`;
  let bestSec = sections[0];
  let bestScore = -1;
  for (const sec of sections) {
    const secText = `${sec.title} ${sec.summary} ${sec.keyPoints.join(' ')} ${(sec.relatedProvisions ?? []).join(' ')}`;
    const score = tokenOverlapScore(provText, secText);
    if (score > bestScore) {
      bestScore = score;
      bestSec = sec;
    }
  }
  return bestSec;
}

function buildFallbackSections(subject: SubjectData): ConceptSection[] {
  const topicMap = new Map<string, LegalProvision[]>();
  for (const p of subject.provisions) {
    const key = p.topic || subject.shortName;
    const list = topicMap.get(key) ?? [];
    list.push(p);
    topicMap.set(key, list);
  }
  return Array.from(topicMap.entries()).map(([topic, provs], idx) => ({
    id: `${subject.id}-topic-${idx + 1}`,
    title: topic,
    summary: `รวมหลักสำคัญในหมวด ${topic}`,
    keyPoints: provs.map((p) => `${p.code}: ${p.title}`),
    relatedProvisions: provs.map((p) => p.code),
  }));
}

interface PairLinkAccumulator {
  sourceId: string;
  targetId: string;
  connectionType: MindMapConnectionType;
  reasons: string[];
}

const CONNECTION_PRIORITY: Record<MindMapConnectionType, number> = {
  'direct-ref': 0,
  po82: 1,
  dika: 2,
  question: 3,
  topic: 4,
};

/**
 * Builds a deterministic, coordinate-positioned Mind Map graph for any subject,
 * linking conceptual summary branches to their provisions/principles and
 * connecting related statutes/principles across branches.
 */
export function buildSubjectMindMap(subject: SubjectData): SubjectMindMapGraph {
  const terms = getSubjectTerminology(subject);
  const rawSections =
    subject.conceptSummary?.sections && subject.conceptSummary.sections.length > 0
      ? subject.conceptSummary.sections
      : buildFallbackSections(subject);

  // Map every provision to its primary section
  const childrenBySection = new Map<string, LegalProvision[]>();
  for (const sec of rawSections) {
    childrenBySection.set(sec.id, []);
  }

  for (const prov of subject.provisions) {
    const assigned = assignProvisionToSection(prov, rawSections);
    if (assigned) {
      const list = childrenBySection.get(assigned.id) ?? [];
      list.push(prov);
      childrenBySection.set(assigned.id, list);
    }
  }

  // Vertical layout pass: each section spans at least SECTION_H or the height of its leaves
  const sectionNodes: MindMapSectionNode[] = [];
  const leafNodes: MindMapLeafNode[] = [];
  const branchEdges: MindMapBranchEdge[] = [];

  let cursorY = CANVAS_PAD_Y;

  rawSections.forEach((sec, secIdx) => {
    const provs = childrenBySection.get(sec.id) ?? [];
    const leavesHeight =
      provs.length > 0
        ? provs.length * LEAF_H + (provs.length - 1) * LEAF_GAP_Y
        : SECTION_H;
    const blockHeight = Math.max(SECTION_H, leavesHeight);

    const secY = cursorY + Math.round((blockHeight - SECTION_H) / 2);
    const secNodeId = `sec:${sec.id}`;

    const leafIdsForSection: string[] = [];
    const leavesStartY = cursorY + Math.round((blockHeight - leavesHeight) / 2);

    provs.forEach((prov, leafIdx) => {
      const leafId = `leaf:${prov.id}`;
      const leafY = leavesStartY + leafIdx * (LEAF_H + LEAF_GAP_Y);
      leafIdsForSection.push(leafId);

      leafNodes.push({
        id: leafId,
        provisionId: prov.id,
        sectionId: secNodeId,
        code: prov.code,
        title: prov.title,
        topic: prov.topic,
        shortText: prov.shortText,
        mnemonic: prov.mnemonic,
        relatedDikaIds: prov.relatedDikaIds,
        isStatute: terms.hasStatutes,
        x: LEAF_X,
        y: leafY,
        width: LEAF_W,
        height: LEAF_H,
      });

      branchEdges.push({
        id: `edge:${secNodeId}->${leafId}`,
        fromId: secNodeId,
        toId: leafId,
        x1: SECTION_X + SECTION_W,
        y1: secY + SECTION_H / 2,
        x2: LEAF_X,
        y2: leafY + LEAF_H / 2,
        level: 'section-to-leaf',
      });
    });

    sectionNodes.push({
      id: secNodeId,
      sectionIndex: secIdx + 1,
      title: sec.title,
      summary: sec.summary,
      keyPoints: sec.keyPoints,
      examTraps: sec.examTraps ?? [],
      relatedProvisions: sec.relatedProvisions ?? [],
      childIds: leafIdsForSection,
      x: SECTION_X,
      y: secY,
      width: SECTION_W,
      height: SECTION_H,
    });

    cursorY += blockHeight + SECTION_GAP_Y;
  });

  const canvasHeight = Math.max(360, cursorY - SECTION_GAP_Y + CANVAS_PAD_Y);
  const rootY = Math.round((canvasHeight - ROOT_H) / 2);
  const root: MindMapRootNode = {
    id: `root:${subject.id}`,
    title: subject.shortName,
    subtitle: subject.name,
    mentalModel: subject.conceptSummary?.mentalModel ?? subject.description,
    x: ROOT_X,
    y: rootY,
    width: ROOT_W,
    height: ROOT_H,
  };

  for (const secNode of sectionNodes) {
    branchEdges.push({
      id: `edge:${root.id}->${secNode.id}`,
      fromId: root.id,
      toId: secNode.id,
      x1: root.x + root.width,
      y1: root.y + root.height / 2,
      x2: secNode.x,
      y2: secNode.y + secNode.height / 2,
      level: 'root-to-section',
    });
  }

  // --- Discover Cross-Statute / Cross-Principle Relationships ---
  const leafByProvId = new Map<string, MindMapLeafNode>();
  for (const leaf of leafNodes) {
    leafByProvId.set(leaf.provisionId, leaf);
  }

  const pairMap = new Map<string, PairLinkAccumulator>();

  const registerPair = (
    provA: LegalProvision,
    provB: LegalProvision,
    connectionType: MindMapConnectionType,
    reason: string,
  ) => {
    if (provA.id === provB.id) return;
    const leafA = leafByProvId.get(provA.id);
    const leafB = leafByProvId.get(provB.id);
    if (!leafA || !leafB) return;

    const [first, second] =
      leafA.y <= leafB.y ? [leafA, leafB] : [leafB, leafA];
    const key = `${first.id}::${second.id}`;
    const existing = pairMap.get(key);
    if (existing) {
      if (!existing.reasons.includes(reason)) {
        existing.reasons.push(reason);
      }
      if (
        CONNECTION_PRIORITY[connectionType] <
        CONNECTION_PRIORITY[existing.connectionType]
      ) {
        existing.connectionType = connectionType;
      }
    } else {
      pairMap.set(key, {
        sourceId: first.id,
        targetId: second.id,
        connectionType,
        reasons: [reason],
      });
    }
  };

  const matchGroupOfProvisions = (refs: string[]): LegalProvision[] => {
    const matched: LegalProvision[] = [];
    const seen = new Set<string>();
    for (const ref of refs) {
      for (const prov of subject.provisions) {
        if (!seen.has(prov.id) && provisionMatchesRef(prov, ref)) {
          seen.add(prov.id);
          matched.push(prov);
        }
      }
    }
    return matched;
  };

  // 1. Direct statute cross-references inside fullText, shortText, or examTips (for statute subjects)
  if (terms.hasStatutes) {
    for (const provA of subject.provisions) {
      const bodyA = normalizeThaiLegalText(
        `${provA.fullText} ${provA.shortText} ${provA.examTips.join(' ')}`,
      );
      for (const provB of subject.provisions) {
        if (provA.id === provB.id) continue;
        const numsB = extractStatuteNumbers(provB.code);
        const mentioned = numsB.some((num) => {
          const escaped = num.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const re = new RegExp(`(?:มาตรา|ม\\.)\\s*${escaped}(?![0-9/])`);
          return re.test(bodyA);
        });
        if (mentioned) {
          registerPair(
            provA,
            provB,
            'direct-ref',
            `อ้างอิงข้ามมาตราโดยตรง (${provA.code} <-> ${provB.code})`,
          );
        }
      }
    }
  }

  // 2. Co-referenced in Po 82 Hot Topics
  for (const topic of subject.po82Guide?.hotTopics ?? []) {
    const matched = matchGroupOfProvisions(topic.relatedProvisions);
    for (let i = 0; i < matched.length; i += 1) {
      for (let j = i + 1; j < matched.length; j += 1) {
        registerPair(
          matched[i],
          matched[j],
          'po82',
          `ออกสอบคู่กันในโผ 82: ${topic.title}`,
        );
      }
    }
  }

  // 3. Co-referenced in Dika Cases (via relatedDikaIds or dika.relatedProvisions)
  for (const dika of subject.dikas) {
    const matchedById = subject.provisions.filter((p) =>
      p.relatedDikaIds.includes(dika.id),
    );
    const matchedByRef = matchGroupOfProvisions(dika.relatedProvisions);
    const combined = Array.from(
      new Map([...matchedById, ...matchedByRef].map((p) => [p.id, p])).values(),
    );
    for (let i = 0; i < combined.length; i += 1) {
      for (let j = i + 1; j < combined.length; j += 1) {
        registerPair(
          combined[i],
          combined[j],
          'dika',
          terms.hasRealDikas
            ? `เชื่อมโยงใน ${dika.caseNumber}`
            : `เชื่อมโยงในกรณีศึกษา: ${dika.title}`,
        );
      }
    }
  }

  // 4. Co-referenced in Practice Questions
  for (const question of subject.questions) {
    const matched = matchGroupOfProvisions(question.relatedProvisions);
    for (let i = 0; i < matched.length; i += 1) {
      for (let j = i + 1; j < matched.length; j += 1) {
        registerPair(
          matched[i],
          matched[j],
          'question',
          `ปรับบทคู่กันในโจทย์: ${question.title}`,
        );
      }
    }
  }

  // 5. Same topic link (only if neither pair already has links or cross-branch)
  for (let i = 0; i < subject.provisions.length; i += 1) {
    for (let j = i + 1; j < subject.provisions.length; j += 1) {
      const a = subject.provisions[i];
      const b = subject.provisions[j];
      if (a.topic && b.topic && a.topic === b.topic) {
        registerPair(a, b, 'topic', `อยู่ในหมวดเดียวกัน: ${a.topic}`);
      }
    }
  }

  // Sort crossLinks by priority then vertical distance, cap cleanly to keep diagram crisp
  const leafById = new Map<string, MindMapLeafNode>(
    leafNodes.map((l) => [l.id, l]),
  );
  const sortedPairs = Array.from(pairMap.values())
    .sort((a, b) => {
      const pDiff =
        CONNECTION_PRIORITY[a.connectionType] -
        CONNECTION_PRIORITY[b.connectionType];
      if (pDiff !== 0) return pDiff;
      const distA = Math.abs(
        (leafById.get(a.targetId)?.y ?? 0) - (leafById.get(a.sourceId)?.y ?? 0),
      );
      const distB = Math.abs(
        (leafById.get(b.targetId)?.y ?? 0) - (leafById.get(b.sourceId)?.y ?? 0),
      );
      return distA - distB;
    })
    .slice(0, 18);

  const crossLinks: MindMapCrossLink[] = sortedPairs.map((pair, idx) => {
    const src = leafById.get(pair.sourceId)!;
    const tgt = leafById.get(pair.targetId)!;
    const lane = (idx % 5) + 1;
    return {
      id: `link:${pair.sourceId}::${pair.targetId}`,
      sourceId: pair.sourceId,
      targetId: pair.targetId,
      sourceCode: src.code,
      targetCode: tgt.code,
      connectionType: pair.connectionType,
      reasons: pair.reasons,
      x1: src.x + src.width,
      y1: src.y + src.height / 2,
      x2: tgt.x + tgt.width,
      y2: tgt.y + tgt.height / 2,
      arcDepth: 34 + lane * ARC_LANE_STEP,
    };
  });

  const maxArcDepth = crossLinks.reduce(
    (max, link) => Math.max(max, link.arcDepth),
    0,
  );
  const canvasWidth =
    LEAF_X + LEAF_W + (maxArcDepth > 0 ? maxArcDepth + 44 : 40);

  return {
    subjectId: subject.id,
    hasStatutes: terms.hasStatutes,
    canvasWidth,
    canvasHeight,
    root,
    sections: sectionNodes,
    leaves: leafNodes,
    branchEdges,
    crossLinks,
  };
}
