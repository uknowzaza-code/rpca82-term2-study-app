import type { HighlightSpan } from '../types/study';

export interface TextSegment {
  text: string;
  highlight?: HighlightSpan;
  index: number;
  isCustom?: boolean;
}

interface CandidateMatch {
  start: number;
  end: number;
  length: number;
  highlight: HighlightSpan;
  isCustom: boolean;
  order: number;
}

function collectOccurrences(
  fullText: string,
  span: HighlightSpan,
  isCustom: boolean,
  startOrder: number,
  out: CandidateMatch[],
): number {
  const { phrase } = span;
  if (phrase.length === 0) {
    return startOrder;
  }

  let order = startOrder;
  let searchFrom = 0;

  while (searchFrom <= fullText.length - phrase.length) {
    const foundAt = fullText.indexOf(phrase, searchFrom);
    if (foundAt === -1) {
      break;
    }

    out.push({
      start: foundAt,
      end: foundAt + phrase.length,
      length: phrase.length,
      highlight: span,
      isCustom,
      order,
    });
    order += 1;
    searchFrom = foundAt + 1;
  }

  return order;
}

function overlapsAny(candidate: CandidateMatch, accepted: CandidateMatch[]): boolean {
  for (const item of accepted) {
    if (candidate.start < item.end && candidate.end > item.start) {
      return true;
    }
  }
  return false;
}

/**
 * Splits `fullText` into ordered segments preserving 100% of characters,
 * resolving overlapping highlight and custom phrase matches in favor of
 * longer spans first, then earlier spans, then built-in highlights.
 */
export function parseHighlightedText(
  fullText: string,
  highlights: HighlightSpan[],
  customPhrases?: string[],
): TextSegment[] {
  if (fullText.length === 0) {
    return [];
  }

  const candidates: CandidateMatch[] = [];
  let order = 0;

  for (const span of highlights) {
    order = collectOccurrences(fullText, span, false, order, candidates);
  }

  if (customPhrases) {
    for (const phrase of customPhrases) {
      if (phrase.length === 0) {
        continue;
      }
      const customSpan: HighlightSpan = { phrase, category: 'keyword' };
      order = collectOccurrences(fullText, customSpan, true, order, candidates);
    }
  }

  if (candidates.length === 0) {
    return [{ text: fullText, index: 0 }];
  }

  candidates.sort((a, b) => {
    if (b.length !== a.length) {
      return b.length - a.length;
    }
    if (a.start !== b.start) {
      return a.start - b.start;
    }
    if (a.isCustom !== b.isCustom) {
      return a.isCustom ? 1 : -1;
    }
    return a.order - b.order;
  });

  const accepted: CandidateMatch[] = [];
  for (const candidate of candidates) {
    if (!overlapsAny(candidate, accepted)) {
      accepted.push(candidate);
    }
  }

  accepted.sort((a, b) => a.start - b.start);

  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const match of accepted) {
    if (match.start > cursor) {
      segments.push({
        text: fullText.slice(cursor, match.start),
        index: segments.length,
      });
    }

    const segment: TextSegment = {
      text: fullText.slice(match.start, match.end),
      highlight: match.highlight,
      index: segments.length,
    };
    if (match.isCustom) {
      segment.isCustom = true;
    }
    segments.push(segment);
    cursor = match.end;
  }

  if (cursor < fullText.length) {
    segments.push({
      text: fullText.slice(cursor),
      index: segments.length,
    });
  }

  return segments;
}
