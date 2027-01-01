import type {
  PracticeQuestion,
  RubricPoint,
  StatuteFactMapping,
  SubjectData,
} from '../types/study';

export type CaseDifficulty = 'standard' | 'trap';

export interface GenerateCaseOptions {
  selectedProvisionIds: string[];
  difficulty: CaseDifficulty;
  customFocusHint?: string;
}

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

function extractJsonText(rawText: string): string {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function isPlainObj(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

/**
 * Generates a fresh RPCA-style hypothetical exam case ("โจทย์ตุ๊กตา") grounded
 * strictly in the selected subject's syllabus provisions, complete with:
 * - realistic Thai fact pattern (`prompt`)
 * - structured 3-part model answer (`modelAnswer`)
 * - weighted offline rubric (`rubric`)
 * - exact verbatim `statuteMappings` linking prompt segments to each statute!
 */
export async function generateHypotheticalCaseWithGemini(
  subject: SubjectData,
  options: GenerateCaseOptions,
  apiKey: string,
): Promise<PracticeQuestion> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error('กรุณาใส่ Gemini API Key ในหน้าตั้งค่าก่อนสร้างโจทย์ตุ๊กตาใหม่ด้วย AI');
  }

  const chosenProvisions =
    options.selectedProvisionIds.length > 0
      ? subject.provisions.filter((p) =>
          options.selectedProvisionIds.includes(p.id),
        )
      : subject.provisions.slice(0, 4);

  const provisionContext = chosenProvisions
    .map(
      (p) =>
        `### ${p.code}: ${p.title}\nสาระย่อ: ${p.shortText}\nองค์ประกอบ: ${p.elements.join(' | ')}\nจุดเน้นข้อสอบ: ${p.examTips.join(' | ')}`,
    )
    .join('\n\n');

  const po82Context = (subject.po82Guide?.hotTopics ?? [])
    .slice(0, 3)
    .map((t) => `- ${t.title} (${t.relatedProvisions.join(', ')})`)
    .join('\n');

  const difficultyInstruction =
    options.difficulty === 'trap'
      ? 'ระดับความยาก: ซับซ้อน (มีข้อเท็จจริงลวง/ข้อยกเว้น/จุดตัดอายุความหรือเงื่อนไขที่ต้องวินิจฉัยแยกประเด็นอย่างน้อย 2-3 จุด)'
      : 'ระดับความยาก: มาตรฐานข้อสอบปลายภาค นรต. (ชัดเจน 2-3 ประเด็นหลัก มีตัวละครสมมติ เช่น นาย ก. นาย ข. ร.ต.ต. ค.)';

  const promptText = [
    `คุณเป็นอาจารย์ออกข้อสอบวิชา "${subject.name}" โรงเรียนนายร้อยตำรวจ (นรต.82)`,
    'จงแต่ง "โจทย์ตุ๊กตา" (ข้อสอบอัตนัยกรณีศึกษา) ขึ้นมาใหม่ 1 ข้อ โดยอ้างอิงเฉพาะหลักกฎหมายและมาตราที่ให้ไว้ด้านล่างเท่านั้น ห้ามแต่งเลขมาตราขึ้นเอง',
    difficultyInstruction,
    options.customFocusHint?.trim()
      ? `จุดเน้นเพิ่มเติมจากผู้เรียน: ${options.customFocusHint.trim()}`
      : '',
    'ตอบเป็น JSON เท่านั้นตามสคีมานี้:',
    '{"title":"string","prompt":"string (2-3 paragraphs realistic Thai case)","relatedProvisions":["string"],"modelAnswer":"string (วางหลักกฎหมาย / วินิจฉัยปรับบท / สรุป)","rubric":[{"id":"r1","label":"string","keywords":["string"],"weight":30,"explanation":"string"}],"statuteMappings":[{"provisionCode":"string","factQuote":"exact verbatim substring copied from prompt","reason":"string","isCore":true}]}',
    'กฎบังคับ:',
    '1. rubric ต้องมี 3-5 ข้อ รวม weight = 100 และ keywords แต่ละข้อมี 2-4 คำสำคัญภาษาไทย',
    '2. statuteMappings ต้องระบุทุกมาตรา/หลักที่ใช้ในโจทย์ และ factQuote ต้องเป็นข้อความที่คัดลอกตรงตัว (verbatim) จากฟิลด์ prompt เพื่อใช้ไฮไลต์ท่อนที่เข้ามาตรานั้นๆ',
    `หลัก/มาตราที่ใช้เป็นฐานในการออกโจทย์:\n${provisionContext}`,
    po82Context ? `แนวข้อสอบโผ 82 ของวิชานี้:\n${po82Context}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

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
        temperature: 0.65,
      },
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(
      `สร้างโจทย์ตุ๊กตาไม่สำเร็จ (${response.status})${detail ? `: ${detail}` : ''}`,
    );
  }

  const payload = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const candidateText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof candidateText !== 'string' || !candidateText.trim()) {
    throw new Error('Gemini AI ไม่ได้ส่งข้อมูลโจทย์ตุ๊กตากลับมา');
  }

  const parsed: unknown = JSON.parse(extractJsonText(candidateText));
  if (!isPlainObj(parsed)) {
    throw new Error('รูปแบบ JSON โจทย์ตุ๊กตาไม่ถูกต้อง');
  }

  const title =
    typeof parsed.title === 'string' && parsed.title.trim()
      ? parsed.title.trim()
      : `โจทย์ตุ๊กตา AI (${subject.shortName})`;
  const prompt =
    typeof parsed.prompt === 'string' ? parsed.prompt.trim() : '';
  const modelAnswer =
    typeof parsed.modelAnswer === 'string' ? parsed.modelAnswer.trim() : '';

  if (!prompt || !modelAnswer) {
    throw new Error('ข้อมูลโจทย์หรือธงคำตอบจาก AI ไม่ครบถ้วน');
  }

  const relatedProvisions = Array.isArray(parsed.relatedProvisions)
    ? parsed.relatedProvisions.filter((x): x is string => typeof x === 'string')
    : chosenProvisions.map((p) => p.code);

  const rubric: RubricPoint[] = Array.isArray(parsed.rubric)
    ? parsed.rubric
        .filter(isPlainObj)
        .map((r, idx) => ({
          id: typeof r.id === 'string' ? r.id : `ai-r-${idx + 1}`,
          label:
            typeof r.label === 'string' ? r.label : `ประเด็นที่ ${idx + 1}`,
          keywords: Array.isArray(r.keywords)
            ? r.keywords.filter((k): k is string => typeof k === 'string')
            : [],
          weight:
            typeof r.weight === 'number' && Number.isFinite(r.weight)
              ? r.weight
              : 25,
          explanation:
            typeof r.explanation === 'string' ? r.explanation : '',
        }))
    : [];

  const statuteMappings: StatuteFactMapping[] = Array.isArray(
    parsed.statuteMappings,
  )
    ? parsed.statuteMappings
        .filter(isPlainObj)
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
    : [];

  return {
    id: `ai-case-${subject.id}-${Date.now()}`,
    subjectId: subject.id,
    type: 'essay',
    title,
    prompt,
    relatedProvisions,
    modelAnswer,
    rubric:
      rubric.length > 0
        ? rubric
        : [
            {
              id: 'ai-r-1',
              label: 'วางหลักกฎหมายและมาตราที่เกี่ยวข้อง',
              keywords: relatedProvisions,
              weight: 40,
              explanation: 'ระบุมาตราและองค์ประกอบครบถ้วน',
            },
            {
              id: 'ai-r-2',
              label: 'วินิจฉัยปรับบทเข้าข้อเท็จจริงและสรุป',
              keywords: ['ดังนั้น', 'สรุป'],
              weight: 60,
              explanation: 'ปรับบทเข้าข้อเท็จจริงครบทุกประเด็นพร้อมสรุปผล',
            },
          ],
    sourceFile: 'AI Hypothetical Case Generator (Gemini)',
    examTag: 'course',
    isCustomAi: true,
    statuteMappings,
  };
}
