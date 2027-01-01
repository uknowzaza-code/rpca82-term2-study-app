export type SubjectGroup = 'law' | 'theory';

export type SubjectId =
  | 'crim-proc-2'
  | 'special-crim'
  | 'torts'
  | 'nobor'
  | 'crim-invest'
  | 'traffic-2'
  | 'cybercrime'
  | 'crim-records'
  | 'legal-history'
  | 'psychology'
  | 'sufficiency-econ';

export type HighlightCategory = 'element' | 'condition' | 'penalty' | 'keyword';

export interface HighlightSpan {
  phrase: string;
  category: HighlightCategory;
  note?: string;
}

export interface LegalProvision {
  id: string;
  subjectId: SubjectId;
  code: string;
  title: string;
  topic: string;
  fullText: string;
  shortText: string;
  mnemonic?: string;
  highlights: HighlightSpan[];
  elements: string[];
  examTips: string[];
  relatedDikaIds: string[];
  sourceFile: string;
}

export interface DikaCase {
  id: string;
  subjectId: SubjectId;
  caseNumber: string;
  title: string;
  relatedProvisions: string[];
  facts: string;
  ruling: string;
  keyTakeaway: string;
  tags: string[];
  sourceFile: string;
}

export interface RubricPoint {
  id: string;
  label: string;
  keywords: string[];
  weight: number;
  explanation: string;
}

export interface StatuteFactMapping {
  provisionCode: string;
  factQuote: string;
  reason: string;
  isCore?: boolean;
}

export interface PracticeQuestion {
  id: string;
  subjectId: SubjectId;
  type: 'essay' | 'mcq';
  title: string;
  prompt: string;
  relatedProvisions: string[];
  choices?: string[];
  correctChoiceIndex?: number;
  modelAnswer: string;
  rubric: RubricPoint[];
  sourceFile: string;
  examTag?: 'po82' | 'course';
  isCustomAi?: boolean;
  statuteMappings?: StatuteFactMapping[];
}

export interface ConceptStep {
  label: string;
  detail: string;
}

export interface ConceptComparisonRow {
  topic: string;
  left: string;
  right: string;
}

export interface ConceptComparisonTable {
  title: string;
  leftHeader: string;
  rightHeader: string;
  rows: ConceptComparisonRow[];
}

export interface ConceptSection {
  id: string;
  title: string;
  summary: string;
  keyPoints: string[];
  flowSteps?: ConceptStep[];
  examTraps?: string[];
  relatedProvisions?: string[];
}

export interface SubjectConceptSummary {
  overview: string;
  mentalModel: string;
  readingTimeMinutes: number;
  sections: ConceptSection[];
  comparisons?: ConceptComparisonTable[];
  quickChecklist: string[];
}

export interface Po82HotTopic {
  id: string;
  title: string;
  frequency: 'high' | 'medium';
  examFormat: 'essay' | 'mcq' | 'both';
  summary: string;
  keyPoints: string[];
  answerFramework?: string;
  relatedProvisions: string[];
  sourceFiles: string[];
}

export interface Po82ExamGuide {
  overview: string;
  examPattern: string;
  studyPriority: string[];
  hotTopics: Po82HotTopic[];
  sourceFiles: string[];
}

export interface FlashcardItem {
  id: string;
  subjectId: SubjectId;
  cardType: 'statute' | 'short-form' | 'dika' | 'concept';
  front: string;
  frontHint?: string;
  back: string;
  backHighlights?: string[];
  relatedId?: string;
}

export interface SubjectData {
  id: SubjectId;
  name: string;
  shortName: string;
  group: SubjectGroup;
  description: string;
  accentColor: string;
  icon: string;
  provisions: LegalProvision[];
  dikas: DikaCase[];
  questions: PracticeQuestion[];
  flashcards: FlashcardItem[];
  sourceFiles: string[];
  conceptSummary?: SubjectConceptSummary;
  po82Guide?: Po82ExamGuide;
}

export interface GlobalSearchResult {
  id: string;
  subjectId: SubjectId;
  subjectName: string;
  kind: 'provision' | 'dika' | 'question' | 'summary' | 'po82';
  title: string;
  subtitle: string;
  snippet: string;
}

export interface RubricMatchResult {
  point: RubricPoint;
  matched: boolean;
  overridden: boolean;
  matchedKeywords: string[];
}

export interface GradeResult {
  scorePercent: number;
  earnedWeight: number;
  totalWeight: number;
  tier: 'excellent' | 'pass' | 'review';
  results: RubricMatchResult[];
}

export interface AiGradeResult {
  lawPrincipleScore: number;
  applicationScore: number;
  conclusionScore: number;
  totalScore: number;
  strengths: string[];
  missingPoints: string[];
  improvedSample: string;
  feedback: string;
}

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

export interface CardProgress {
  cardId: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  dueAt: number;
  lastReviewedAt: number;
}

export type TopicConfidence = 'unknown' | 'learning' | 'teachable';

export type StudyWorkspaceTab =
  | 'summary'
  | 'statutes'
  | 'dikas'
  | 'flashcards'
  | 'practice'
  | 'sources';

export interface LastVisitedLocation {
  subjectId: SubjectId;
  tab: StudyWorkspaceTab;
  updatedAt: number;
}

export type MockExamMode = 'full-paper' | 'quick-drill';

export interface MockExamRecord {
  id: string;
  mode: MockExamMode;
  subjectId: SubjectId | 'mixed';
  subjectLabel: string;
  completedAt: number;
  durationSeconds: number;
  totalQuestions: number;
  scorePercent: number;
  correctMcqCount: number;
  totalMcqCount: number;
  essayAvgPercent: number | null;
}

export interface UserStudyState {
  masteredIds: string[];
  starredIds: string[];
  notes: Record<string, string>;
  customHighlights: Record<string, string[]>;
  cardProgress: Record<string, CardProgress>;
  quizScores: Record<string, number>;
  topicConfidence?: Record<string, TopicConfidence>;
  examChecklistIds?: string[];
  lastVisited?: LastVisitedLocation;
  examDates?: Partial<Record<SubjectId, string>>;
  mockExamHistory?: MockExamRecord[];
  customQuestions?: PracticeQuestion[];
  updatedAt?: number;
}
