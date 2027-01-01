import type {
  CardProgress,
  MockExamRecord,
  PracticeQuestion,
  SubjectId,
  TopicConfidence,
  UserStudyState,
} from '../types/study';

function uniqueUnion(a: string[] | undefined, b: string[] | undefined): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of [...(a ?? []), ...(b ?? [])]) {
    if (!seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

/**
 * Offline-first smart merge between local device state and remote Firestore state.
 * Guarantees zero loss of offline study progress across phone, tablet, and laptop:
 * - Flashcard SM-2 progress: picks entry with higher `lastReviewedAt` per card.
 * - Quiz scores: keeps highest score per question.
 * - Mastered / Starred / Checklist / Highlights: deduplicated union.
 * - Mock exam history: deduplicated by ID, sorted newest-first (max 50).
 * - Notes, Exam dates, Topic confidence: merges all keys, resolving conflicts in favor
 *   of the state with the newer `updatedAt` timestamp (preferring non-empty values).
 */
export function mergeStudyStates(
  local: UserStudyState,
  remote: UserStudyState,
): UserStudyState {
  const localTs = local.updatedAt ?? 0;
  const remoteTs = remote.updatedAt ?? 0;
  const remoteIsNewer = remoteTs > localTs;

  const masteredIds = uniqueUnion(local.masteredIds, remote.masteredIds);
  const starredIds = uniqueUnion(local.starredIds, remote.starredIds);
  const examChecklistIds = uniqueUnion(
    local.examChecklistIds,
    remote.examChecklistIds,
  );

  // Custom highlights union per provision
  const customHighlights: Record<string, string[]> = {};
  const highlightKeys = new Set([
    ...Object.keys(local.customHighlights ?? {}),
    ...Object.keys(remote.customHighlights ?? {}),
  ]);
  for (const key of highlightKeys) {
    const merged = uniqueUnion(
      local.customHighlights?.[key],
      remote.customHighlights?.[key],
    );
    if (merged.length > 0) {
      customHighlights[key] = merged;
    }
  }

  // Notes per item: keep non-empty; if both non-empty and different, newer timestamp wins
  const notes: Record<string, string> = {};
  const noteKeys = new Set([
    ...Object.keys(local.notes ?? {}),
    ...Object.keys(remote.notes ?? {}),
  ]);
  for (const key of noteKeys) {
    const lv = (local.notes?.[key] ?? '').trim();
    const rv = (remote.notes?.[key] ?? '').trim();
    if (lv && !rv) {
      notes[key] = local.notes[key];
    } else if (!lv && rv) {
      notes[key] = remote.notes[key];
    } else if (lv && rv) {
      notes[key] = remoteIsNewer ? remote.notes[key] : local.notes[key];
    }
  }

  // Card progress: latest lastReviewedAt per cardId wins
  const cardProgress: Record<string, CardProgress> = {};
  const cardKeys = new Set([
    ...Object.keys(local.cardProgress ?? {}),
    ...Object.keys(remote.cardProgress ?? {}),
  ]);
  for (const key of cardKeys) {
    const lc = local.cardProgress?.[key];
    const rc = remote.cardProgress?.[key];
    if (lc && !rc) {
      cardProgress[key] = lc;
    } else if (!lc && rc) {
      cardProgress[key] = rc;
    } else if (lc && rc) {
      cardProgress[key] =
        rc.lastReviewedAt > lc.lastReviewedAt ? rc : lc;
    }
  }

  // Quiz scores: keep highest score per question
  const quizScores: Record<string, number> = {};
  const quizKeys = new Set([
    ...Object.keys(local.quizScores ?? {}),
    ...Object.keys(remote.quizScores ?? {}),
  ]);
  for (const key of quizKeys) {
    const lq = local.quizScores?.[key];
    const rq = remote.quizScores?.[key];
    if (typeof lq === 'number' && typeof rq === 'number') {
      quizScores[key] = Math.max(lq, rq);
    } else if (typeof lq === 'number') {
      quizScores[key] = lq;
    } else if (typeof rq === 'number') {
      quizScores[key] = rq;
    }
  }

  // Topic confidence: merge per section, newer wins on conflict
  const topicConfidence: Record<string, TopicConfidence> = {};
  const confKeys = new Set([
    ...Object.keys(local.topicConfidence ?? {}),
    ...Object.keys(remote.topicConfidence ?? {}),
  ]);
  for (const key of confKeys) {
    const lc = local.topicConfidence?.[key];
    const rc = remote.topicConfidence?.[key];
    if (lc && !rc) {
      topicConfidence[key] = lc;
    } else if (!lc && rc) {
      topicConfidence[key] = rc;
    } else if (lc && rc) {
      topicConfidence[key] = remoteIsNewer ? rc : lc;
    }
  }

  // Exam dates: merge per subject, newer wins on conflict
  const examDates: Partial<Record<SubjectId, string>> = {};
  const dateKeys = new Set([
    ...Object.keys(local.examDates ?? {}),
    ...Object.keys(remote.examDates ?? {}),
  ]) as Set<SubjectId>;
  for (const key of dateKeys) {
    const ld = local.examDates?.[key];
    const rd = remote.examDates?.[key];
    if (ld && !rd) {
      examDates[key] = ld;
    } else if (!ld && rd) {
      examDates[key] = rd;
    } else if (ld && rd) {
      examDates[key] = remoteIsNewer ? rd : ld;
    }
  }

  // Mock exam history: deduplicate by ID, sort newest-first, keep top 50
  const historyMap = new Map<string, MockExamRecord>();
  for (const item of [...(remote.mockExamHistory ?? []), ...(local.mockExamHistory ?? [])]) {
    const prev = historyMap.get(item.id);
    if (!prev || item.completedAt > prev.completedAt) {
      historyMap.set(item.id, item);
    }
  }
  const mockExamHistory = Array.from(historyMap.values())
    .sort((a, b) => b.completedAt - a.completedAt)
    .slice(0, 50);

  // Custom AI questions: deduplicate by id, keep both devices' generated cases (max 60)
  const customQuestionMap = new Map<string, PracticeQuestion>();
  for (const q of [
    ...(remote.customQuestions ?? []),
    ...(local.customQuestions ?? []),
  ]) {
    customQuestionMap.set(q.id, q);
  }
  const customQuestions = Array.from(customQuestionMap.values()).slice(0, 60);

  // Last visited: pick more recent timestamp
  const lv = local.lastVisited;
  const rv = remote.lastVisited;
  const lastVisited =
    lv && rv
      ? rv.updatedAt > lv.updatedAt
        ? rv
        : lv
      : (lv ?? rv);

  return {
    masteredIds,
    starredIds,
    notes,
    customHighlights,
    cardProgress,
    quizScores,
    topicConfidence,
    examChecklistIds,
    examDates,
    mockExamHistory,
    customQuestions,
    ...(lastVisited ? { lastVisited } : {}),
    updatedAt: Math.max(localTs, remoteTs, Date.now()),
  };
}
