import type {
  LegalProvision,
  PracticeQuestion,
} from '../types/study';
import { normalizeThaiLegalText } from './thaiText';

export interface SpottedStatuteItem {
  code: string;
  normalizedNumber: string;
  matchedUserInput?: string;
  factQuote: string;
  reason: string;
}

export interface ExtraStatuteItem {
  userInput: string;
  normalizedNumber: string;
  reason: string;
}

export interface StatuteSpottingResult {
  source: 'offline' | 'ai';
  matched: SpottedStatuteItem[];
  missed: SpottedStatuteItem[];
  extra: ExtraStatuteItem[];
  completenessPercent: number;
  accuracyPercent: number;
  isComplete: boolean;
  summaryFeedback: string;
}

export interface AnnotatedSegmentBadge {
  code: string;
  status: 'matched' | 'missed';
  reason: string;
}

export interface AnnotatedPromptSegment {
  text: string;
  status: 'plain' | 'matched' | 'missed';
  badges?: AnnotatedSegmentBadge[];
}

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

/**
 * Extracts canonical statute number tokens from freeform Thai/Arabic legal input.
 * Examples:
 * - "ม.๑๓๔, 134/1, 134/4" -> ["134", "134/1", "134/4"]
 * - "ป.วิ.อาญา มาตรา 158(5), 163 และ 164" -> ["158(5)", "158", "163", "164"] (deduped primary)
 */
export function parseStatuteTokens(input: string): Array<{
  raw: string;
  canonical: string;
  baseNumber: string;
}> {
  const norm = normalizeThaiLegalText(input);
  if (!norm) return [];

  // Strip clause/paragraph/item qualifiers like "วรรค 1", "อนุมาตรา 2", "ข้อ 3" so they aren't mistaken for standalone statutes
  const cleaned = norm.replace(/(?:วรรค|ข้อ|ฉบับที่)\s*\d+/g, ' ');

  const regex =
    /(\d+(?:\/\d+)?(?:\s*\(\d+\))?(?:\s*(?:ทวิ|ตรี|จัตวา|เบญจ|ฉ|สัตต|อัฏฐ)(?:\/\d+)?)?)/g;
  const results: Array<{ raw: string; canonical: string; baseNumber: string }> = [];
  const seen = new Set<string>();

  let match: RegExpExecArray | null;
  while ((match = regex.exec(cleaned)) !== null) {
    const raw = match[1].replace(/\s+/g, '');
    // Ignore 4-digit Buddhist years (2400-2599) unless explicitly part of a slash like 44/1
    if (/^(?:24|25)\d{2}$/.test(raw)) {
      continue;
    }
    const baseNumber = raw.replace(/\(\d+\)/g, '');
    if (seen.has(raw)) continue;
    seen.add(raw);
    results.push({
      raw,
      canonical: raw,
      baseNumber,
    });
  }

  return results;
}

/**
 * Splits a Thai hypothetical prompt into clauses/sentences for offline fact-mapping.
 */
function splitPromptClauses(prompt: string): string[] {
  const cleaned = prompt.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];
  // Prefer newline/paragraph splits so Thai abbreviations like ป.อ., ป.วิ.อ., พ.ร.บ. are never split mid-phrase
  const byLines = cleaned
    .split(/\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 10);

  if (byLines.length >= 2) return byLines;

  // Fallback for single-paragraph prompts: split on Thai discourse transitions
  const subParts = cleaned
    .split(/\s+(?=ต่อมา|ภายหลัง|หลังจาก|แต่|อย่างไรก็ตาม|จึง|โดย|เมื่อ|กรณี|ข้อเท็จจริง)/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 10);
  return subParts.length > 0 ? subParts : [cleaned];
}

function findBestClauseOffline(
  prompt: string,
  statuteNum: string,
  question: PracticeQuestion,
  provisions: LegalProvision[],
): { factQuote: string; reason: string } {
  // 1. Check explicit statuteMappings first (always populated for AI-generated cases)
  for (const mapping of question.statuteMappings ?? []) {
    const mapTokens = parseStatuteTokens(mapping.provisionCode);
    if (
      mapTokens.some(
        (t) =>
          t.canonical === statuteNum ||
          t.baseNumber === statuteNum ||
          statuteNum.startsWith(`${t.baseNumber}(`),
      )
    ) {
      return {
        factQuote: mapping.factQuote,
        reason: mapping.reason,
      };
    }
  }

  // 2. Find matching rubric point & matching LegalProvision
  const matchingRubric = question.rubric.find((r) => {
    const text = `${r.label} ${r.explanation} ${r.keywords.join(' ')}`;
    return parseStatuteTokens(text).some(
      (t) => t.canonical === statuteNum || t.baseNumber === statuteNum,
    );
  });

  const matchingProvision = provisions.find((p) =>
    parseStatuteTokens(p.code).some(
      (t) => t.canonical === statuteNum || t.baseNumber === statuteNum,
    ),
  );

  // Build keyword pool to match the most relevant clause inside the prompt
  const keywordPool: string[] = [];
  if (matchingRubric) {
    keywordPool.push(...matchingRubric.keywords);
    keywordPool.push(
      ...normalizeThaiLegalText(matchingRubric.label)
        .split(/[\s,./():;-]+/)
        .filter((w) => w.length >= 3),
    );
  }
  if (matchingProvision) {
    keywordPool.push(...matchingProvision.highlights.map((h) => h.phrase));
    keywordPool.push(
      ...normalizeThaiLegalText(matchingProvision.title)
        .split(/[\s,./():;-]+/)
        .filter((w) => w.length >= 3),
    );
  }

  const normalizedKeywords = Array.from(
    new Set(
      keywordPool
        .map((k) => normalizeThaiLegalText(k))
        .filter((k) => k.length >= 3 && !/^\d+$/.test(k)),
    ),
  );

  const clauses = splitPromptClauses(prompt);
  let bestClause = clauses[0] ?? prompt.slice(0, 140);
  let bestScore = -1;

  for (const clause of clauses) {
    const normClause = normalizeThaiLegalText(clause);
    let score = 0;
    for (const kw of normalizedKeywords) {
      if (normClause.includes(kw)) {
        score += kw.length;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestClause = clause;
    }
  }

  const reason =
    matchingRubric?.explanation ??
    matchingProvision?.shortText ??
    `หลักกฎหมายตามมาตรา ${statuteNum} ใช้ปรับบทกับข้อเท็จจริงในโจทย์ข้อนี้`;

  return {
    factQuote: bestClause,
    reason,
  };
}

interface ExpectedStatuteEntry {
  displayCode: string;
  canonical: string;
  baseNumber: string;
}

function extractExpectedStatutes(
  question: PracticeQuestion,
): ExpectedStatuteEntry[] {
  const out: ExpectedStatuteEntry[] = [];
  const seen = new Set<string>();

  const sources =
    question.statuteMappings && question.statuteMappings.length > 0
      ? question.statuteMappings.map((m) => m.provisionCode)
      : question.relatedProvisions;

  for (const ref of sources) {
    const tokens = parseStatuteTokens(ref);
    if (tokens.length === 0) continue;
    // Detect law prefix (e.g., "ป.วิ.อาญา", "ป.พ.พ.", "พ.ร.บ.คอมฯ")
    const prefixMatch = ref.match(
      /^((?:ป\.วิ\.อาญา|ป\.พ\.พ\.|ป\.อ\.|พ\.ร\.บ\.[^\sมาตรา]+))/,
    );
    const prefix = prefixMatch ? `${prefixMatch[1]} ` : '';
    for (const tok of tokens) {
      if (seen.has(tok.canonical)) continue;
      seen.add(tok.canonical);
      out.push({
        displayCode: `${prefix}ม.${tok.canonical}`,
        canonical: tok.canonical,
        baseNumber: tok.baseNumber,
      });
    }
  }

  return out;
}

function tokensMatch(
  userTok: { canonical: string; baseNumber: string },
  expected: ExpectedStatuteEntry,
): boolean {
  if (userTok.canonical === expected.canonical) return true;
  if (userTok.baseNumber === expected.baseNumber) return true;
  return false;
}

/**
 * Evaluates which statutes the student spotted from a hypothetical fact pattern
 * completely offline, returning matched, missed, and extra statutes along with
 * the best-matching fact segment from the prompt.
 */
export function evaluateStatuteSpottingOffline(
  userInput: string,
  question: PracticeQuestion,
  subjectProvisions: LegalProvision[],
): StatuteSpottingResult {
  const expectedList = extractExpectedStatutes(question);
  const userTokens = parseStatuteTokens(userInput);

  const matched: SpottedStatuteItem[] = [];
  const missed: SpottedStatuteItem[] = [];
  const usedUserIndices = new Set<number>();

  for (const exp of expectedList) {
    const matchIdx = userTokens.findIndex(
      (ut, idx) => !usedUserIndices.has(idx) && tokensMatch(ut, exp),
    );
    const mapped = findBestClauseOffline(
      question.prompt,
      exp.canonical,
      question,
      subjectProvisions,
    );

    if (matchIdx !== -1) {
      usedUserIndices.add(matchIdx);
      matched.push({
        code: exp.displayCode,
        normalizedNumber: exp.canonical,
        matchedUserInput: `ม.${userTokens[matchIdx].raw}`,
        factQuote: mapped.factQuote,
        reason: mapped.reason,
      });
    } else {
      missed.push({
        code: exp.displayCode,
        normalizedNumber: exp.canonical,
        factQuote: mapped.factQuote,
        reason: mapped.reason,
      });
    }
  }

  const extra: ExtraStatuteItem[] = [];
  userTokens.forEach((ut, idx) => {
    if (usedUserIndices.has(idx)) return;
    // Ignore duplicate baseNumber if already matched
    if (matched.some((m) => m.normalizedNumber === ut.canonical || m.normalizedNumber.startsWith(`${ut.baseNumber}(`))) {
      return;
    }
    const knownProv = subjectProvisions.find((p) =>
      parseStatuteTokens(p.code).some((t) => t.baseNumber === ut.baseNumber),
    );
    extra.push({
      userInput: `ม.${ut.raw}`,
      normalizedNumber: ut.canonical,
      reason: knownProv
        ? `${knownProv.code} (${knownProv.title}) ไม่ได้เป็นประเด็นหลักในธงคำตอบของโจทย์ข้อนี้`
        : `มาตรา ${ut.raw} ไม่ปรากฏในชุดมาตราหลักของโจทย์ข้อนี้`,
    });
  });

  const totalExpected = expectedList.length;
  const completenessPercent =
    totalExpected > 0 ? Math.round((matched.length / totalExpected) * 100) : 0;
  const totalEntered = matched.length + extra.length;
  const accuracyPercent =
    totalEntered > 0 ? Math.round((matched.length / totalEntered) * 100) : 0;
  const isComplete = missed.length === 0 && extra.length === 0 && totalExpected > 0;

  let summaryFeedback: string;
  if (totalExpected === 0) {
    summaryFeedback =
      'โจทย์ข้อนี้ยังไม่มีรายการเลขมาตราอ้างอิงเฉพาะ สามารถกด "เจาะลึกทุกท่อนด้วย AI" หรือฝึกเขียนคำตอบอัตนัยได้';
  } else if (isComplete) {
    summaryFeedback = `จับมาตราได้ครบและแม่นยำทุกมาตรา (${matched.length}/${totalExpected})! พร้อมวางหลักปรับบทเข้าห้องสอบได้เลย`;
  } else if (missed.length === 0 && extra.length > 0) {
    summaryFeedback = `เก็บมาตราหลักครบแล้ว (${matched.length}/${totalExpected}) แต่มี ${extra.length} มาตราที่อาจเกินหรือเป็นกับดักในโจทย์ ลองเช็กเหตุผลด้านล่าง`;
  } else {
    summaryFeedback = `จับได้ ${matched.length}/${totalExpected} มาตรา (ยังขาดอีก ${missed.length} มาตรา${
      extra.length > 0 ? ` และเกินมา ${extra.length} มาตรา` : ''
    }) ดูไฮไลต์ท่อนในโจทย์ด้านล่างเพื่อจับจุดสังเกต`;
  }

  return {
    source: 'offline',
    matched,
    missed,
    extra,
    completenessPercent,
    accuracyPercent,
    isComplete,
    summaryFeedback,
  };
}

/**
 * Splits a hypothetical prompt into plain + annotated highlight segments so
 * each factQuote lights up inline next to its statute code.
 */
export function buildAnnotatedPromptSegments(
  prompt: string,
  result: StatuteSpottingResult,
): AnnotatedPromptSegment[] {
  interface QuoteSpan {
    start: number;
    end: number;
    status: 'matched' | 'missed';
    badges: AnnotatedSegmentBadge[];
  }

  const candidates: Array<{
    quote: string;
    status: 'matched' | 'missed';
    code: string;
    reason: string;
  }> = [
    ...result.matched.map((m) => ({
      quote: m.factQuote.trim(),
      status: 'matched' as const,
      code: m.code,
      reason: m.reason,
    })),
    ...result.missed.map((m) => ({
      quote: m.factQuote.trim(),
      status: 'missed' as const,
      code: m.code,
      reason: m.reason,
    })),
  ].filter((c) => c.quote.length >= 6);

  const spans: QuoteSpan[] = [];
  for (const cand of candidates) {
    const idx = prompt.indexOf(cand.quote);
    if (idx === -1) continue;
    const end = idx + cand.quote.length;
    const exactExisting = spans.find((s) => s.start === idx && s.end === end);
    if (exactExisting) {
      if (!exactExisting.badges.some((b) => b.code === cand.code)) {
        exactExisting.badges.push({
          code: cand.code,
          status: cand.status,
          reason: cand.reason,
        });
      }
      if (cand.status === 'missed') {
        exactExisting.status = 'missed';
      }
      continue;
    }
    const overlaps = spans.some((s) => !(end <= s.start || idx >= s.end));
    if (!overlaps) {
      spans.push({
        start: idx,
        end,
        status: cand.status,
        badges: [
          {
            code: cand.code,
            status: cand.status,
            reason: cand.reason,
          },
        ],
      });
    }
  }

  spans.sort((a, b) => a.start - b.start);

  const segments: AnnotatedPromptSegment[] = [];
  let cursor = 0;
  for (const span of spans) {
    if (span.start > cursor) {
      segments.push({
        text: prompt.slice(cursor, span.start),
        status: 'plain',
      });
    }
    segments.push({
      text: prompt.slice(span.start, span.end),
      status: span.status,
      badges: span.badges,
    });
    cursor = span.end;
  }
  if (cursor < prompt.length) {
    segments.push({
      text: prompt.slice(cursor),
      status: 'plain',
    });
  }

  return segments;
}

function extractJsonText(rawText: string): string {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

/**
 * Deep AI Statute Spotting evaluation via Gemini 2.5 Flash:
 * verifies completeness, maps EVERY required statute to an exact verbatim substring
 * inside `question.prompt`, and explains why any extra user statutes do not apply.
 */
export async function evaluateStatuteSpottingWithGemini(
  userInput: string,
  question: PracticeQuestion,
  subjectProvisions: LegalProvision[],
  apiKey: string,
): Promise<StatuteSpottingResult> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error('กรุณาตั้งค่า Gemini API Key ก่อนใช้งานโหมดวิเคราะห์เชิงลึกด้วย AI');
  }

  const provReference = subjectProvisions
    .slice(0, 20)
    .map((p) => `- ${p.code}: ${p.title}`)
    .join('\n');

  const promptText = [
    'คุณเป็นอาจารย์สอนกฎหมายโรงเรียนนายร้อยตำรวจ (นรต.) ผู้เชี่ยวชาญการฝึก "จับมาตราจากโจทย์ตุ๊กตา"',
    'วิเคราะห์ว่าผู้เรียนพิมพ์เลขมาตราครบและถูกต้องตามข้อเท็จจริงในโจทย์หรือไม่ พร้อมคัดลอก "ท่อนข้อความตรงตัว" (verbatim substring) จากโจทย์ที่เข้าแต่ละมาตรามาให้ชัดเจน',
    'ตอบกลับเป็น JSON เท่านั้นตามสคีมานี้:',
    '{"matched":[{"code":"string","matchedUserInput":"string","factQuote":"exact substring from prompt","reason":"string"}],"missed":[{"code":"string","factQuote":"exact substring from prompt","reason":"string"}],"extra":[{"userInput":"string","reason":"string"}],"summaryFeedback":"string"}',
    'กฎสำคัญ: factQuote ต้องเป็นข้อความที่คัดลอกตรงตัว (verbatim) จาก "โจทย์ตุ๊กตา" ด้านล่าง เพื่อให้ระบบไฮไลต์ท่อนนั้นบนหน้าจอได้แม่นยำ',
    `ชื่อโจทย์: ${question.title}`,
    `โจทย์ตุ๊กตา:\n${question.prompt}`,
    `มาตราอ้างอิงในธงคำตอบ: ${question.relatedProvisions.join(', ') || '-'}`,
    `ธงคำตอบ:\n${question.modelAnswer}`,
    `คลังมาตราในวิชานี้:\n${provReference}`,
    `มาตราที่ผู้เรียนพิมพ์ตอบมา:\n${userInput.trim() || '(ไม่ได้ระบุ)'}`,
  ].join('\n\n');

  const response = await fetch(GEMINI_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': trimmedKey,
    },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: promptText }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.15,
      },
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(
      `Gemini AI request failed (${response.status})${detail ? `: ${detail}` : ''}`,
    );
  }

  const payload = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const candidateText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof candidateText !== 'string' || !candidateText.trim()) {
    throw new Error('Gemini AI ตอบกลับว่างเปล่า');
  }

  const parsed = JSON.parse(extractJsonText(candidateText)) as Record<
    string,
    unknown
  >;

  const toSpotted = (arr: unknown): SpottedStatuteItem[] => {
    if (!Array.isArray(arr)) return [];
    return arr
      .filter(
        (x): x is Record<string, unknown> =>
          Boolean(x) && typeof x === 'object' && !Array.isArray(x),
      )
      .filter(
        (x) =>
          typeof x.code === 'string' &&
          typeof x.factQuote === 'string' &&
          typeof x.reason === 'string',
      )
      .map((x) => ({
        code: x.code as string,
        normalizedNumber: parseStatuteTokens(x.code as string)[0]?.canonical ?? (x.code as string),
        matchedUserInput:
          typeof x.matchedUserInput === 'string'
            ? x.matchedUserInput
            : undefined,
        factQuote: x.factQuote as string,
        reason: x.reason as string,
      }));
  };

  const toExtra = (arr: unknown): ExtraStatuteItem[] => {
    if (!Array.isArray(arr)) return [];
    return arr
      .filter(
        (x): x is Record<string, unknown> =>
          Boolean(x) && typeof x === 'object' && !Array.isArray(x),
      )
      .filter(
        (x) => typeof x.userInput === 'string' && typeof x.reason === 'string',
      )
      .map((x) => ({
        userInput: x.userInput as string,
        normalizedNumber:
          parseStatuteTokens(x.userInput as string)[0]?.canonical ??
          (x.userInput as string),
        reason: x.reason as string,
      }));
  };

  const matched = toSpotted(parsed.matched);
  const missed = toSpotted(parsed.missed);
  const extra = toExtra(parsed.extra);
  const totalExpected = matched.length + missed.length;
  const totalEntered = matched.length + extra.length;

  return {
    source: 'ai',
    matched,
    missed,
    extra,
    completenessPercent:
      totalExpected > 0 ? Math.round((matched.length / totalExpected) * 100) : 0,
    accuracyPercent:
      totalEntered > 0 ? Math.round((matched.length / totalEntered) * 100) : 0,
    isComplete: missed.length === 0 && extra.length === 0 && totalExpected > 0,
    summaryFeedback:
      typeof parsed.summaryFeedback === 'string'
        ? parsed.summaryFeedback
        : 'วิเคราะห์ความครบถ้วนและท่อนข้อเท็จจริงที่เข้าข้อกฎหมายเรียบร้อยแล้ว',
  };
}
