import type {
  AiGradeResult,
  GradeResult,
  PracticeQuestion,
  RubricMatchResult,
} from '../types/study';
import { normalizeThaiLegalText } from './thaiText';

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

function resolveGradeTier(scorePercent: number): GradeResult['tier'] {
  if (scorePercent >= 80) {
    return 'excellent';
  }
  if (scorePercent >= 60) {
    return 'pass';
  }
  return 'review';
}

/**
 * Grades an essay answer offline by matching normalized rubric keywords
 * and applying any explicit user overrides per rubric point ID.
 */
export function gradeEssayOffline(
  answer: string,
  question: PracticeQuestion,
  overrides?: Record<string, boolean>,
): GradeResult {
  const normalizedAnswer = normalizeThaiLegalText(answer);
  let totalWeight = 0;
  let earnedWeight = 0;

  const results: RubricMatchResult[] = question.rubric.map((point) => {
    totalWeight += point.weight;

    const matchedKeywords = normalizedAnswer
      ? point.keywords.filter((keyword) => {
          const normalizedKeyword = normalizeThaiLegalText(keyword);
          return (
            normalizedKeyword.length > 0 &&
            normalizedAnswer.includes(normalizedKeyword)
          );
        })
      : [];

    const hasOverride =
      overrides !== undefined &&
      Object.prototype.hasOwnProperty.call(overrides, point.id) &&
      typeof overrides[point.id] === 'boolean';

    const overridden = hasOverride;
    const matched = hasOverride
      ? Boolean(overrides[point.id])
      : matchedKeywords.length > 0;

    if (matched) {
      earnedWeight += point.weight;
    }

    return {
      point,
      matched,
      overridden,
      matchedKeywords,
    };
  });

  const scorePercent =
    totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 0;

  return {
    scorePercent,
    earnedWeight,
    totalWeight,
    tier: resolveGradeTier(scorePercent),
    results,
  };
}

/**
 * Grades a multiple-choice question against `correctChoiceIndex`.
 */
export function gradeMcq(
  selectedIndex: number,
  question: PracticeQuestion,
): { isCorrect: boolean; correctIndex: number; explanation: string } {
  const correctIndex =
    typeof question.correctChoiceIndex === 'number'
      ? question.correctChoiceIndex
      : -1;
  const isCorrect = correctIndex >= 0 && selectedIndex === correctIndex;
  const rubricExplanation = question.rubric
    .map((item) => item.explanation)
    .filter((text) => text.trim().length > 0)
    .join(' ');
  const explanation = question.modelAnswer || rubricExplanation;

  return {
    isCorrect,
    correctIndex,
    explanation,
  };
}

function buildGeminiPrompt(answer: string, question: PracticeQuestion): string {
  const rubricSummary = question.rubric
    .map((point, idx) => `${idx + 1}. ${point.label} (${point.weight} คะแนน): ${point.explanation}`)
    .join('\n');

  return [
    'คุณเป็นอาจารย์ตรวจข้อสอบวิชากฎหมายและวิชาตำรวจ โรงเรียนนายร้อยตำรวจ (นรต.)',
    'จงตรวจคำตอบอัตนัยของผู้เรียนเทียบกับโจทย์ ธงคำตอบ และเกณฑ์คะแนน แล้วตอบเป็น JSON เท่านั้นตามสคีมานี้:',
    '{"lawPrincipleScore": number, "applicationScore": number, "conclusionScore": number, "totalScore": number, "strengths": string[], "missingPoints": string[], "improvedSample": string, "feedback": string}',
    'เกณฑ์คะแนน: lawPrincipleScore (0-40), applicationScore (0-40), conclusionScore (0-20), totalScore (0-100).',
    `ชื่อข้อสอบ: ${question.title}`,
    `โจทย์: ${question.prompt}`,
    `มาตรา/หลักที่เกี่ยวข้อง: ${question.relatedProvisions.join(', ') || '-'}`,
    `ธงคำตอบ:\n${question.modelAnswer}`,
    `เกณฑ์ Rubric:\n${rubricSummary || '-'}`,
    `คำตอบของผู้เรียน:\n${answer}`,
  ].join('\n\n');
}

function extractJsonText(rawText: string): string {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fencedMatch ? fencedMatch[1].trim() : trimmed;
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === 'string');
}

function toFiniteNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function parseAiGradeResult(rawText: string): AiGradeResult {
  const jsonText = extractJsonText(rawText);
  let parsed: unknown;

  try {
    parsed = JSON.parse(jsonText);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to parse Gemini grading JSON: ${message}`);
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Gemini grading response was not a JSON object.');
  }

  const record = parsed as Record<string, unknown>;
  const lawPrincipleScore = toFiniteNumber(record.lawPrincipleScore);
  const applicationScore = toFiniteNumber(record.applicationScore);
  const conclusionScore = toFiniteNumber(record.conclusionScore);
  const totalScore = toFiniteNumber(
    record.totalScore,
    lawPrincipleScore + applicationScore + conclusionScore,
  );

  return {
    lawPrincipleScore,
    applicationScore,
    conclusionScore,
    totalScore,
    strengths: toStringArray(record.strengths),
    missingPoints: toStringArray(record.missingPoints),
    improvedSample:
      typeof record.improvedSample === 'string' ? record.improvedSample : '',
    feedback: typeof record.feedback === 'string' ? record.feedback : '',
  };
}

/**
 * Grades an essay answer via Gemini 2.5 Flash using a user-supplied API key.
 */
export async function gradeWithGemini(
  answer: string,
  question: PracticeQuestion,
  apiKey: string,
): Promise<AiGradeResult> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error('Gemini API key is required for AI grading.');
  }
  if (!answer.trim()) {
    throw new Error('Answer text is required for AI grading.');
  }

  const response = await fetch(GEMINI_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': trimmedKey,
    },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [{ text: buildGeminiPrompt(answer, question) }],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    }),
  });

  if (!response.ok) {
    const errorDetail = await response.text().catch(() => '');
    throw new Error(
      `Gemini API request failed (${response.status} ${response.statusText})${
        errorDetail ? `: ${errorDetail}` : ''
      }`,
    );
  }

  const payload = (await response.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string }>;
      };
    }>;
  };

  const candidateText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof candidateText !== 'string' || !candidateText.trim()) {
    throw new Error('Gemini API returned an empty grading response.');
  }

  return parseAiGradeResult(candidateText);
}
