import {
  BookOpen,
  Brain,
  Car,
  Cpu,
  FileSearch,
  FolderLock,
  Gavel,
  Landmark,
  Scale,
  ShieldAlert,
  Sprout,
  type LucideIcon,
} from 'lucide-react';
import type { HighlightCategory, SubjectData, SubjectId } from '../types/study';

export interface SubjectAccentTheme {
  badgeBg: string;
  badgeText: string;
  border: string;
  spineColor: string;
  progressBar: string;
  softBg: string;
  iconText: string;
  activeNav: string;
}

/**
 * Curated archival pigment palette (muted ink and bookbinder spines, zero neon).
 */
const ACCENT_THEMES: Record<string, SubjectAccentTheme> = {
  indigo: {
    badgeBg: 'bg-[#DCE5F0] dark:bg-[#1B365D]/35',
    badgeText: 'text-[#142B4D] dark:text-[#BDD4EE]',
    border: 'border-[#9FB4CF] dark:border-[#3A5A85]',
    spineColor: 'border-t-[#1B365D] dark:border-t-[#7AA1D2]',
    progressBar: 'bg-[#1B365D] dark:bg-[#7AA1D2]',
    softBg: 'bg-[#E6ECF4]/70 dark:bg-[#1B365D]/20',
    iconText: 'text-[#1B365D] dark:text-[#8FB3DF]',
    activeNav:
      'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-strong)]',
  },
  rose: {
    badgeBg: 'bg-[#F4E4E6] dark:bg-[#8B2332]/30',
    badgeText: 'text-[#7A1C2A] dark:text-[#F0A4AE]',
    border: 'border-[#CFA0A7] dark:border-[#8B3B47]',
    spineColor: 'border-t-[#8B2332] dark:border-t-[#DF6E7B]',
    progressBar: 'bg-[#8B2332] dark:bg-[#DF6E7B]',
    softBg: 'bg-[#F7EBED]/70 dark:bg-[#8B2332]/18',
    iconText: 'text-[#8B2332] dark:text-[#E5808C]',
    activeNav:
      'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-strong)]',
  },
  amber: {
    badgeBg: 'bg-[#F3EAD6] dark:bg-[#875F18]/30',
    badgeText: 'text-[#6A480E] dark:text-[#E8C57B]',
    border: 'border-[#CCB586] dark:border-[#8A6827]',
    spineColor: 'border-t-[#875F18] dark:border-t-[#D9AD5B]',
    progressBar: 'bg-[#875F18] dark:bg-[#D9AD5B]',
    softBg: 'bg-[#F7F0E2]/70 dark:bg-[#875F18]/18',
    iconText: 'text-[#875F18] dark:text-[#DFB668]',
    activeNav:
      'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-strong)]',
  },
  orange: {
    badgeBg: 'bg-[#F4E6DB] dark:bg-[#8F4A23]/30',
    badgeText: 'text-[#733818] dark:text-[#EAB28C]',
    border: 'border-[#CEAE96] dark:border-[#8E5634]',
    spineColor: 'border-t-[#8F4A23] dark:border-t-[#DC8E5F]',
    progressBar: 'bg-[#8F4A23] dark:bg-[#DC8E5F]',
    softBg: 'bg-[#F8EFE7]/70 dark:bg-[#8F4A23]/18',
    iconText: 'text-[#8F4A23] dark:text-[#E09B70]',
    activeNav:
      'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-strong)]',
  },
  sky: {
    badgeBg: 'bg-[#DFEBE9] dark:bg-[#1F5654]/30',
    badgeText: 'text-[#184442] dark:text-[#9FD3CE]',
    border: 'border-[#9DBBB7] dark:border-[#346E6B]',
    spineColor: 'border-t-[#1F5654] dark:border-t-[#6CB5AE]',
    progressBar: 'bg-[#1F5654] dark:bg-[#6CB5AE]',
    softBg: 'bg-[#E9F1F0]/70 dark:bg-[#1F5654]/18',
    iconText: 'text-[#1F5654] dark:text-[#7AC2BB]',
    activeNav:
      'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-strong)]',
  },
  blue: {
    badgeBg: 'bg-[#E0E7EC] dark:bg-[#2E4C63]/35',
    badgeText: 'text-[#213B4F] dark:text-[#B4CCE0]',
    border: 'border-[#A2B4C2] dark:border-[#446680]',
    spineColor: 'border-t-[#2E4C63] dark:border-t-[#7FA3BF]',
    progressBar: 'bg-[#2E4C63] dark:bg-[#7FA3BF]',
    softBg: 'bg-[#EAEFF2]/70 dark:bg-[#2E4C63]/20',
    iconText: 'text-[#2E4C63] dark:text-[#8FB0CA]',
    activeNav:
      'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-strong)]',
  },
  cyan: {
    badgeBg: 'bg-[#E2EAE8] dark:bg-[#2C554C]/30',
    badgeText: 'text-[#1F4139] dark:text-[#A4CFC5]',
    border: 'border-[#A1B9B3] dark:border-[#3F6E64]',
    spineColor: 'border-t-[#2C554C] dark:border-t-[#72B0A2]',
    progressBar: 'bg-[#2C554C] dark:bg-[#72B0A2]',
    softBg: 'bg-[#ECF2F0]/70 dark:bg-[#2C554C]/18',
    iconText: 'text-[#2C554C] dark:text-[#81BCAF]',
    activeNav:
      'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-strong)]',
  },
  slate: {
    badgeBg: 'bg-[#E6E2D8] dark:bg-[#49433B]/40',
    badgeText: 'text-[#36312A] dark:text-[#D5CEC2]',
    border: 'border-[#B4ACA0] dark:border-[#635B50]',
    spineColor: 'border-t-[#4A443B] dark:border-t-[#A49A8B]',
    progressBar: 'bg-[#4A443B] dark:bg-[#A49A8B]',
    softBg: 'bg-[#ECE9E1]/70 dark:bg-[#49433B]/20',
    iconText: 'text-[#4A443B] dark:text-[#B4AA9B]',
    activeNav:
      'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-strong)]',
  },
  purple: {
    badgeBg: 'bg-[#EAE3EB] dark:bg-[#5B3B5E]/30',
    badgeText: 'text-[#472B4A] dark:text-[#D5B5D8]',
    border: 'border-[#BCA9BF] dark:border-[#765279]',
    spineColor: 'border-t-[#5B3B5E] dark:border-t-[#B38BB7]',
    progressBar: 'bg-[#5B3B5E] dark:bg-[#B38BB7]',
    softBg: 'bg-[#F0EBF1]/70 dark:bg-[#5B3B5E]/18',
    iconText: 'text-[#5B3B5E] dark:text-[#BF99C3]',
    activeNav:
      'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-strong)]',
  },
  violet: {
    badgeBg: 'bg-[#E8E4EC] dark:bg-[#4B3F63]/35',
    badgeText: 'text-[#392E4F] dark:text-[#C8BBE0]',
    border: 'border-[#B5ACC6] dark:border-[#655780]',
    spineColor: 'border-t-[#4B3F63] dark:border-t-[#A293BF]',
    progressBar: 'bg-[#4B3F63] dark:bg-[#A293BF]',
    softBg: 'bg-[#EFECE3]/70 dark:bg-[#4B3F63]/20',
    iconText: 'text-[#4B3F63] dark:text-[#B0A2CC]',
    activeNav:
      'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-strong)]',
  },
  emerald: {
    badgeBg: 'bg-[#E1ECE3] dark:bg-[#2B593B]/30',
    badgeText: 'text-[#1E452B] dark:text-[#A4D3B2]',
    border: 'border-[#A2BEA8] dark:border-[#3E7451]',
    spineColor: 'border-t-[#2B593B] dark:border-t-[#73B589]',
    progressBar: 'bg-[#2B593B] dark:bg-[#73B589]',
    softBg: 'bg-[#EAF2EC]/70 dark:bg-[#2B593B]/18',
    iconText: 'text-[#2B593B] dark:text-[#82C297]',
    activeNav:
      'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-strong)]',
  },
};

const DEFAULT_FALLBACK_COLOR_BY_SUBJECT: Record<SubjectId, string> = {
  'crim-proc-2': 'indigo',
  'special-crim': 'rose',
  torts: 'amber',
  nobor: 'orange',
  'crim-invest': 'sky',
  'traffic-2': 'blue',
  cybercrime: 'cyan',
  'crim-records': 'slate',
  'legal-history': 'purple',
  psychology: 'violet',
  'sufficiency-econ': 'emerald',
};

const SUBJECT_CATALOG_CODES: Record<SubjectId, string> = {
  'crim-proc-2': 'LAW-01',
  'special-crim': 'LAW-02',
  torts: 'LAW-03',
  nobor: 'LAW-04',
  'crim-invest': 'LAW-05',
  'traffic-2': 'LAW-06',
  cybercrime: 'LAW-07',
  'crim-records': 'POL-01',
  'legal-history': 'POL-02',
  psychology: 'POL-03',
  'sufficiency-econ': 'POL-04',
};

export function getSubjectCatalogCode(subjectId: SubjectId): string {
  return SUBJECT_CATALOG_CODES[subjectId] ?? 'SUB-00';
}

export function getSubjectTheme(
  subject: Pick<SubjectData, 'id' | 'accentColor'>,
): SubjectAccentTheme {
  const normalized = subject.accentColor.trim().toLowerCase();
  for (const [key, theme] of Object.entries(ACCENT_THEMES)) {
    if (normalized === key || normalized.includes(key)) {
      return theme;
    }
  }
  const fallbackKey = DEFAULT_FALLBACK_COLOR_BY_SUBJECT[subject.id] ?? 'indigo';
  return ACCENT_THEMES[fallbackKey] ?? ACCENT_THEMES.indigo;
}

const SUBJECT_ICONS: Record<SubjectId, LucideIcon> = {
  'crim-proc-2': Gavel,
  'special-crim': ShieldAlert,
  torts: Scale,
  nobor: BookOpen,
  'crim-invest': FileSearch,
  'traffic-2': Car,
  cybercrime: Cpu,
  'crim-records': FolderLock,
  'legal-history': Landmark,
  psychology: Brain,
  'sufficiency-econ': Sprout,
};

export function getSubjectIcon(subjectId: SubjectId): LucideIcon {
  return SUBJECT_ICONS[subjectId] ?? BookOpen;
}

export interface HighlightCategoryMeta {
  category: HighlightCategory;
  label: string;
  shortLabel: string;
  chipClass: string;
  markClass: string;
  dotClass: string;
}

/**
 * Muted archival ink & highlighter tints for the 4 legal highlight categories
 * across both Archival Paper Light Mode and Night Chambers Dark Mode.
 */
export const HIGHLIGHT_CATEGORY_META: Record<
  HighlightCategory,
  HighlightCategoryMeta
> = {
  element: {
    category: 'element',
    label: 'องค์ประกอบ / หลักเกณฑ์',
    shortLabel: 'องค์ประกอบ',
    chipClass:
      'bg-[#F3EAD6] text-[#6A480E] border-[#CCB586] dark:bg-amber-950/35 dark:text-amber-200 dark:border-amber-700/60',
    markClass:
      'bg-[#F3E5C2] text-[#2A1D06] border-b-2 border-[#B7882A] px-1 rounded-[2px] dark:bg-amber-500/20 dark:text-amber-100 dark:border-amber-400/70',
    dotClass: 'bg-[#875F18] dark:bg-amber-400',
  },
  condition: {
    category: 'condition',
    label: 'เงื่อนไข / ข้อยกเว้น',
    shortLabel: 'เงื่อนไข',
    chipClass:
      'bg-[#F4E4E6] text-[#7A1C2A] border-[#CFA0A7] dark:bg-rose-950/35 dark:text-rose-200 dark:border-rose-700/60',
    markClass:
      'bg-[#F4DADF] text-[#3B0C14] border-b-2 border-[#A63A49] px-1 rounded-[2px] dark:bg-rose-500/20 dark:text-rose-100 dark:border-rose-400/70',
    dotClass: 'bg-[#8B2332] dark:bg-rose-400',
  },
  penalty: {
    category: 'penalty',
    label: 'โทษ / ผลทางกฎหมาย',
    shortLabel: 'โทษ/ผล',
    chipClass:
      'bg-[#DCE5F0] text-[#142B4D] border-[#9FB4CF] dark:bg-blue-950/40 dark:text-blue-200 dark:border-blue-700/60',
    markClass:
      'bg-[#D8E4F2] text-[#0E203B] border-b-2 border-[#2A5085] px-1 rounded-[2px] dark:bg-blue-500/20 dark:text-blue-100 dark:border-blue-400/70',
    dotClass: 'bg-[#1B365D] dark:bg-blue-400',
  },
  keyword: {
    category: 'keyword',
    label: 'คำสำคัญ / วลีเน้น',
    shortLabel: 'คำสำคัญ',
    chipClass:
      'bg-[#E1ECE3] text-[#1E452B] border-[#A2BEA8] dark:bg-emerald-950/35 dark:text-emerald-200 dark:border-emerald-700/60',
    markClass:
      'bg-[#D7E9DB] text-[#112A19] border-b-2 border-[#3A784E] px-1 rounded-[2px] dark:bg-emerald-500/20 dark:text-emerald-100 dark:border-emerald-400/70',
    dotClass: 'bg-[#2B593B] dark:bg-emerald-400',
  },
};

export const HIGHLIGHT_CATEGORIES: HighlightCategory[] = [
  'element',
  'condition',
  'penalty',
  'keyword',
];

export type SubjectTabId =
  | 'summary'
  | 'statutes'
  | 'dikas'
  | 'flashcards'
  | 'practice'
  | 'sources';

export interface SubjectTerminology {
  hasStatutes: boolean;
  hasRealDikas: boolean;
  statuteTabLabel: string;
  statuteShortLabel: string;
  dikaTabLabel: string;
  progressLabel: string;
  masteredLabel: string;
}

/**
 * Adapts legal terminology per subject so non-statute subjects (e.g. psychology,
 * legal history, criminal records) do not show "มาตรา" or "ตัวบท" labels.
 */
export function getSubjectTerminology(
  subject:
    | Pick<SubjectData, 'group' | 'provisions' | 'dikas'>
    | { hasStatutes: boolean; hasRealDikas: boolean },
): SubjectTerminology {
  let hasStatutes: boolean;
  let hasRealDikas: boolean;
  if ('hasStatutes' in subject) {
    hasStatutes = subject.hasStatutes;
    hasRealDikas = subject.hasRealDikas;
  } else {
    const matraCount = subject.provisions.filter((p) =>
      /(มาตรา|ม\.\s*\d)/.test(p.code),
    ).length;
    hasStatutes =
      subject.group === 'law' || matraCount > subject.provisions.length / 2;
    hasRealDikas = subject.dikas.some((d) => /ฎีกา/.test(d.caseNumber));
  }

  return {
    hasStatutes,
    hasRealDikas,
    statuteTabLabel: hasStatutes ? 'ตัวบท & ย่อ' : 'หลักสำคัญ & ย่อ',
    statuteShortLabel: hasStatutes ? 'ตัวบท' : 'หลักวิชา',
    dikaTabLabel: hasRealDikas ? 'ฎีกา' : 'กรณีศึกษา',
    progressLabel: hasStatutes ? 'ความคืบหน้าตัวบท' : 'ความคืบหน้าหลักวิชา',
    masteredLabel: hasStatutes ? 'จำตัวบทได้แล้ว' : 'จำหลักสำคัญได้แล้ว',
  };
}
