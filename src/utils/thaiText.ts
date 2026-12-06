const THAI_DIGIT_OFFSET = 0x0e50 - 0x0030;

/**
 * Converts Thai numerals (๐-๙) into Arabic digits (0-9).
 */
export function thaiDigitsToArabic(text: string): string {
  return text.replace(/[\u0E50-\u0E59]/g, (char) =>
    String.fromCharCode(char.charCodeAt(0) - THAI_DIGIT_OFFSET),
  );
}

/**
 * Normalizes Thai legal text for search and keyword matching:
 * converts Thai digits, standardizes common legal abbreviations
 * (ม./มาตรา, ฎ./ฎีกา, ป.วิ.อ./วิ.อาญา, ป.พ.พ., พ.ร.บ.),
 * collapses whitespace, and lowercases.
 */
export function normalizeThaiLegalText(text: string): string {
  if (!text) {
    return '';
  }

  let normalized = thaiDigitsToArabic(text.normalize('NFC'))
    .replace(/[\u200B-\u200D\uFEFF]/g, '');

  // Standardize Criminal Procedure Code variants before section/dika normalization
  normalized = normalized.replace(
    /(?:ประมวลกฎหมายวิธีพิจารณาความอาญา|ป\.\s*วิ\.\s*อาญา|ป\.\s*วิ\.\s*อ\.?|วิ\.\s*อาญา)/g,
    'ป.วิ.อาญา ',
  );

  // Standardize Civil and Commercial Code and Acts
  normalized = normalized.replace(
    /(?:ประมวลกฎหมายแพ่งและพาณิชย์|ป\.\s*พ\.\s*พ\.?)/g,
    'ป.พ.พ.',
  );
  normalized = normalized.replace(/(?:พระราชบัญญัติ|พ\.\s*ร\.\s*บ\.?)/g, 'พ.ร.บ.');

  // Standardize section references: ม.161 / ม. 161 / มาตรา161 -> มาตรา 161
  normalized = normalized.replace(/(^|[\s(\[/])ม\.\s*(?=\d|$|\s)/g, '$1มาตรา ');
  normalized = normalized.replace(/มาตรา\s*(\d+)/g, 'มาตรา $1');

  // Standardize Supreme Court judgment references: ฎ.479/2555 / คำพิพากษาฎีกาที่ 479/2555 -> ฎีกา 479/2555
  normalized = normalized.replace(
    /(?:คำพิพากษา(?:ศาล)?ฎีกา(?:ที่)?|ฎีกา(?:ที่)?)\s*(?=\d)/g,
    'ฎีกา ',
  );
  normalized = normalized.replace(/(^|[\s(\[/])ฎ\.\s*(?=\d|$|\s)/g, '$1ฎีกา ');
  normalized = normalized.replace(/ฎีกา\s*(\d+)/g, 'ฎีกา $1');

  return normalized.replace(/\s+/g, ' ').trim().toLowerCase();
}
