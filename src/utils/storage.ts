import type {
  CardProgress,
  LastVisitedLocation,
  MockExamRecord,
  PracticeQuestion,
  RubricPoint,
  StatuteFactMapping,
  StudyWorkspaceTab,
  SubjectId,
  TopicConfidence,
  UserStudyState,
} from '../types/study';

const STUDY_STATE_STORAGE_KEY = 'rpca82-study-state-v1';
const GEMINI_API_KEY_STORAGE_KEY = 'rpca82-gemini-api-key';

const memoryStorage = new Map<string, string>();

function getSafeLocalStorage(): Storage | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      const storage = globalThis.localStorage;
      if (
        storage &&
        typeof storage.getItem === 'function' &&
        typeof storage.setItem === 'function' &&
        typeof storage.removeItem === 'function'
      ) {
        return storage;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function readStorageItem(key: string): string | null {
  const storage = getSafeLocalStorage();
  if (storage) {
    try {
      return storage.getItem(key);
    } catch {
      return memoryStorage.get(key) ?? null;
    }
  }
  return memoryStorage.get(key) ?? null;
}

function writeStorageItem(key: string, value: string): void {
  memoryStorage.set(key, value);
  const storage = getSafeLocalStorage();
  if (storage) {
    try {
      storage.setItem(key, value);
    } catch {
      // Fallback already persisted in memoryStorage
    }
  }
}

function removeStorageItem(key: string): void {
  memoryStorage.delete(key);
  const storage = getSafeLocalStorage();
  if (storage) {
    try {
      storage.removeItem(key);
    } catch {
      // Ignore storage access errors in restricted environments
    }
  }
}

function createDefaultStudyState(): UserStudyState {
  return {
    masteredIds: [],
    starredIds: [],
    notes: {},
    customHighlights: {},
    cardProgress: {},
    quizScores: {},
    topicConfidence: {},
    examChecklistIds: [],
    examDates: {},
    mockExamHistory: [],
    customQuestions: [],
  };
}

function toTopicConfidenceRecord(value: unknown): Record<string, TopicConfidence> {
  if (!isPlainRecord(value)) {
    return {};
  }
  const result: Record<string, TopicConfidence> = {};
  for (const [k, v] of Object.entries(value)) {
    if (v === 'unknown' || v === 'learning' || v === 'teachable') {
      result[k] = v;
    }
  }
  return result;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === 'string');
}

function toStringRecord(value: unknown): Record<string, string> {
  if (!isPlainRecord(value)) {
    return {};
  }
  const result: Record<string, string> = {};
  for (const [k, v] of Object.entries(value)) {
    if (typeof v === 'string') {
      result[k] = v;
    }
  }
  return result;
}

function toStringArrayRecord(value: unknown): Record<string, string[]> {
  if (!isPlainRecord(value)) {
    return {};
  }
  const result: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(value)) {
    result[k] = toStringArray(v);
  }
  return result;
}

function toNumberRecord(value: unknown): Record<string, number> {
  if (!isPlainRecord(value)) {
    return {};
  }
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(value)) {
    if (typeof v === 'number' && Number.isFinite(v)) {
      result[k] = v;
    }
  }
  return result;
}

function toCardProgressRecord(value: unknown): Record<string, CardProgress> {
  if (!isPlainRecord(value)) {
    return {};
  }
  const result: Record<string, CardProgress> = {};
  for (const [k, v] of Object.entries(value)) {
    if (!isPlainRecord(v)) {
      continue;
    }
    if (
      typeof v.cardId === 'string' &&
      typeof v.repetitions === 'number' &&
      typeof v.intervalDays === 'number' &&
      typeof v.easeFactor === 'number' &&
      typeof v.dueAt === 'number' &&
      typeof v.lastReviewedAt === 'number'
    ) {
      result[k] = {
        cardId: v.cardId,
        repetitions: v.repetitions,
        intervalDays: v.intervalDays,
        easeFactor: v.easeFactor,
        dueAt: v.dueAt,
        lastReviewedAt: v.lastReviewedAt,
      };
    }
  }
  return result;
}

const VALID_SUBJECT_IDS: ReadonlySet<SubjectId> = new Set([
  'crim-proc-2',
  'special-crim',
  'torts',
  'nobor',
  'crim-invest',
  'traffic-2',
  'cybercrime',
  'crim-records',
  'legal-history',
  'psychology',
  'sufficiency-econ',
]);

const VALID_TABS: ReadonlySet<StudyWorkspaceTab> = new Set([
  'summary',
  'statutes',
  'dikas',
  'flashcards',
  'practice',
  'sources',
]);

function toLastVisited(value: unknown): LastVisitedLocation | undefined {
  if (!isPlainRecord(value)) {
    return undefined;
  }
  if (
    typeof value.subjectId === 'string' &&
    VALID_SUBJECT_IDS.has(value.subjectId as SubjectId) &&
    typeof value.tab === 'string' &&
    VALID_TABS.has(value.tab as StudyWorkspaceTab) &&
    typeof value.updatedAt === 'number' &&
    Number.isFinite(value.updatedAt)
  ) {
    return {
      subjectId: value.subjectId as SubjectId,
      tab: value.tab as StudyWorkspaceTab,
      updatedAt: value.updatedAt,
    };
  }
  return undefined;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function toExamDatesRecord(
  value: unknown,
): Partial<Record<SubjectId, string>> {
  if (!isPlainRecord(value)) {
    return {};
  }
  const result: Partial<Record<SubjectId, string>> = {};
  for (const [k, v] of Object.entries(value)) {
    if (
      VALID_SUBJECT_IDS.has(k as SubjectId) &&
      typeof v === 'string' &&
      ISO_DATE_RE.test(v)
    ) {
      result[k as SubjectId] = v;
    }
  }
  return result;
}

function toMockExamHistory(value: unknown): MockExamRecord[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const records: MockExamRecord[] = [];
  for (const entry of value) {
    if (!isPlainRecord(entry)) continue;
    const mode = entry.mode;
    const subjectId = entry.subjectId;
    const validSubject =
      subjectId === 'mixed' ||
      (typeof subjectId === 'string' &&
        VALID_SUBJECT_IDS.has(subjectId as SubjectId));
    if (
      typeof entry.id === 'string' &&
      (mode === 'full-paper' || mode === 'quick-drill') &&
      validSubject &&
      typeof entry.subjectLabel === 'string' &&
      typeof entry.completedAt === 'number' &&
      Number.isFinite(entry.completedAt) &&
      typeof entry.durationSeconds === 'number' &&
      Number.isFinite(entry.durationSeconds) &&
      typeof entry.totalQuestions === 'number' &&
      Number.isFinite(entry.totalQuestions) &&
      typeof entry.scorePercent === 'number' &&
      Number.isFinite(entry.scorePercent) &&
      typeof entry.correctMcqCount === 'number' &&
      Number.isFinite(entry.correctMcqCount) &&
      typeof entry.totalMcqCount === 'number' &&
      Number.isFinite(entry.totalMcqCount) &&
      (entry.essayAvgPercent === null ||
        (typeof entry.essayAvgPercent === 'number' &&
          Number.isFinite(entry.essayAvgPercent)))
    ) {
      records.push({
        id: entry.id,
        mode,
        subjectId: subjectId as SubjectId | 'mixed',
        subjectLabel: entry.subjectLabel,
        completedAt: entry.completedAt,
        durationSeconds: entry.durationSeconds,
        totalQuestions: entry.totalQuestions,
        scorePercent: entry.scorePercent,
        correctMcqCount: entry.correctMcqCount,
        totalMcqCount: entry.totalMcqCount,
        essayAvgPercent: entry.essayAvgPercent,
      });
    }
  }
  return records.slice(0, 50);
}

function toCustomQuestions(value: unknown): PracticeQuestion[] {
  if (!Array.isArray(value)) return [];
  const out: PracticeQuestion[] = [];
  for (const item of value) {
    if (!isPlainRecord(item)) continue;
    if (
      typeof item.id !== 'string' ||
      typeof item.subjectId !== 'string' ||
      !VALID_SUBJECT_IDS.has(item.subjectId as SubjectId) ||
      (item.type !== 'essay' && item.type !== 'mcq') ||
      typeof item.title !== 'string' ||
      typeof item.prompt !== 'string' ||
      typeof item.modelAnswer !== 'string'
    ) {
      continue;
    }

    const rubric: RubricPoint[] = Array.isArray(item.rubric)
      ? item.rubric
          .filter(isPlainRecord)
          .filter(
            (r) =>
              typeof r.id === 'string' &&
              typeof r.label === 'string' &&
              typeof r.weight === 'number' &&
              typeof r.explanation === 'string',
          )
          .map((r) => ({
            id: r.id as string,
            label: r.label as string,
            keywords: toStringArray(r.keywords),
            weight: r.weight as number,
            explanation: r.explanation as string,
          }))
      : [];

    const statuteMappings: StatuteFactMapping[] | undefined = Array.isArray(
      item.statuteMappings,
    )
      ? item.statuteMappings
          .filter(isPlainRecord)
          .filter(
            (m) =>
              typeof m.provisionCode === 'string' &&
              typeof m.factQuote === 'string' &&
              typeof m.reason === 'string',
          )
          .map((m) => ({
            provisionCode: m.provisionCode as string,
            factQuote: m.factQuote as string,
            reason: m.reason as string,
            isCore: typeof m.isCore === 'boolean' ? m.isCore : true,
          }))
      : undefined;

    out.push({
      id: item.id,
      subjectId: item.subjectId as SubjectId,
      type: item.type,
      title: item.title,
      prompt: item.prompt,
      relatedProvisions: toStringArray(item.relatedProvisions),
      modelAnswer: item.modelAnswer,
      rubric,
      sourceFile:
        typeof item.sourceFile === 'string'
          ? item.sourceFile
          : 'AI Hypothetical Generator',
      examTag: item.examTag === 'po82' ? 'po82' : 'course',
      isCustomAi: true,
      ...(statuteMappings && statuteMappings.length > 0
        ? { statuteMappings }
        : {}),
    });
  }
  return out.slice(0, 60);
}

function normalizeStudyState(raw: unknown): UserStudyState {
  if (!isPlainRecord(raw)) {
    return createDefaultStudyState();
  }
  const lastVisited = toLastVisited(raw.lastVisited);
  const updatedAt =
    typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt)
      ? raw.updatedAt
      : undefined;
  return {
    masteredIds: toStringArray(raw.masteredIds),
    starredIds: toStringArray(raw.starredIds),
    notes: toStringRecord(raw.notes),
    customHighlights: toStringArrayRecord(raw.customHighlights),
    cardProgress: toCardProgressRecord(raw.cardProgress),
    quizScores: toNumberRecord(raw.quizScores),
    topicConfidence: toTopicConfidenceRecord(raw.topicConfidence),
    examChecklistIds: toStringArray(raw.examChecklistIds),
    examDates: toExamDatesRecord(raw.examDates),
    mockExamHistory: toMockExamHistory(raw.mockExamHistory),
    customQuestions: toCustomQuestions(raw.customQuestions),
    ...(lastVisited ? { lastVisited } : {}),
    ...(updatedAt !== undefined ? { updatedAt } : {}),
  };
}

/**
 * Loads persisted study state from localStorage with SSR/test fallback.
 */
export function loadStudyState(): UserStudyState {
  const raw = readStorageItem(STUDY_STATE_STORAGE_KEY);
  if (!raw) {
    return createDefaultStudyState();
  }

  try {
    return normalizeStudyState(JSON.parse(raw));
  } catch {
    return createDefaultStudyState();
  }
}

/**
 * Persists study state to localStorage with SSR/test fallback.
 */
export function saveStudyState(state: UserStudyState): void {
  const normalized = normalizeStudyState(state);
  writeStorageItem(STUDY_STATE_STORAGE_KEY, JSON.stringify(normalized));
}

/**
 * Clears stored study state and returns a fresh default state.
 */
export function resetStudyState(): UserStudyState {
  removeStorageItem(STUDY_STATE_STORAGE_KEY);
  return createDefaultStudyState();
}

/**
 * Serializes the current study state as formatted JSON for backup/export.
 */
export function exportStudyStateJson(): string {
  return JSON.stringify(loadStudyState(), null, 2);
}

/**
 * Validates, normalizes, and persists an imported JSON study state string.
 */
export function importStudyStateJson(raw: string): UserStudyState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Invalid study state JSON: ${message}`);
  }

  if (!isPlainRecord(parsed)) {
    throw new Error('Invalid study state JSON: expected an object.');
  }

  const normalized = normalizeStudyState(parsed);
  saveStudyState(normalized);
  return normalized;
}

/**
 * Loads the user's saved Gemini API key from localStorage (empty string if unset).
 */
export function loadGeminiApiKey(): string {
  return readStorageItem(GEMINI_API_KEY_STORAGE_KEY) ?? '';
}

/**
 * Saves or clears the user's Gemini API key in localStorage.
 */
export function saveGeminiApiKey(key: string): void {
  const trimmed = key.trim();
  if (!trimmed) {
    removeStorageItem(GEMINI_API_KEY_STORAGE_KEY);
    return;
  }
  writeStorageItem(GEMINI_API_KEY_STORAGE_KEY, trimmed);
}
