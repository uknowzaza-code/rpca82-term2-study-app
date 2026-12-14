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
  progressBar: string;
  softBg: string;
  iconText: string;
  activeNav: string;
}

const ACCENT_THEMES: Record<string, SubjectAccentTheme> = {
  indigo: {
    badgeBg: 'bg-indigo-50/90 dark:bg-indigo-950/40',
    badgeText: 'text-indigo-800 dark:text-indigo-300',
    border: 'border-indigo-200/80 dark:border-indigo-800/50',
    progressBar: 'bg-[var(--signal-primary)]',
    softBg: 'bg-indigo-50/50 dark:bg-indigo-950/25',
    iconText: 'text-indigo-700 dark:text-indigo-300',
    activeNav:
      'bg-[var(--signal-subtle)] text-[var(--text-primary)] border-[var(--border-medium)]',
  },
  rose: {
    badgeBg: 'bg-rose-50/90 dark:bg-rose-950/35',
    badgeText: 'text-rose-800 dark:text-rose-300',
    border: 'border-rose-200/80 dark:border-rose-800/50',
    progressBar: 'bg-[var(--signal-primary)]',
    softBg: 'bg-rose-50/50 dark:bg-rose-950/20',
    iconText: 'text-rose-700 dark:text-rose-300',
    activeNav:
      'bg-[var(--signal-subtle)] text-[var(--text-primary)] border-[var(--border-medium)]',
  },
  amber: {
    badgeBg: 'bg-amber-50/90 dark:bg-amber-950/35',
    badgeText: 'text-amber-800 dark:text-amber-300',
    border: 'border-amber-200/80 dark:border-amber-800/50',
    progressBar: 'bg-[var(--signal-primary)]',
    softBg: 'bg-amber-50/50 dark:bg-amber-950/20',
    iconText: 'text-amber-700 dark:text-amber-300',
    activeNav:
      'bg-[var(--signal-subtle)] text-[var(--text-primary)] border-[var(--border-medium)]',
  },
  orange: {
    badgeBg: 'bg-orange-50/90 dark:bg-orange-950/35',
    badgeText: 'text-orange-800 dark:text-orange-300',
    border: 'border-orange-200/80 dark:border-orange-800/50',
    progressBar: 'bg-[var(--signal-primary)]',
    softBg: 'bg-orange-50/50 dark:bg-orange-950/20',
    iconText: 'text-orange-700 dark:text-orange-300',
    activeNav:
      'bg-[var(--signal-subtle)] text-[var(--text-primary)] border-[var(--border-medium)]',
  },
  sky: {
    badgeBg: 'bg-sky-50/90 dark:bg-sky-950/35',
    badgeText: 'text-sky-800 dark:text-sky-300',
    border: 'border-sky-200/80 dark:border-sky-800/50',
    progressBar: 'bg-[var(--signal-primary)]',
    softBg: 'bg-sky-50/50 dark:bg-sky-950/20',
    iconText: 'text-sky-700 dark:text-sky-300',
    activeNav:
      'bg-[var(--signal-subtle)] text-[var(--text-primary)] border-[var(--border-medium)]',
  },
  blue: {
    badgeBg: 'bg-blue-50/90 dark:bg-blue-950/35',
    badgeText: 'text-blue-800 dark:text-blue-300',
    border: 'border-blue-200/80 dark:border-blue-800/50',
    progressBar: 'bg-[var(--signal-primary)]',
    softBg: 'bg-blue-50/50 dark:bg-blue-950/20',
    iconText: 'text-blue-700 dark:text-blue-300',
    activeNav:
      'bg-[var(--signal-subtle)] text-[var(--text-primary)] border-[var(--border-medium)]',
  },
  cyan: {
    badgeBg: 'bg-cyan-50/90 dark:bg-cyan-950/35',
    badgeText: 'text-cyan-800 dark:text-cyan-300',
    border: 'border-cyan-200/80 dark:border-cyan-800/50',
    progressBar: 'bg-[var(--signal-primary)]',
    softBg: 'bg-cyan-50/50 dark:bg-cyan-950/20',
    iconText: 'text-cyan-700 dark:text-cyan-300',
    activeNav:
      'bg-[var(--signal-subtle)] text-[var(--text-primary)] border-[var(--border-medium)]',
  },
  slate: {
    badgeBg: 'bg-stone-100 dark:bg-zinc-800/80',
    badgeText: 'text-stone-700 dark:text-zinc-300',
    border: 'border-stone-200 dark:border-zinc-700',
    progressBar: 'bg-[var(--signal-primary)]',
    softBg: 'bg-stone-100/70 dark:bg-zinc-800/50',
    iconText: 'text-stone-700 dark:text-zinc-300',
    activeNav:
      'bg-[var(--signal-subtle)] text-[var(--text-primary)] border-[var(--border-medium)]',
  },
  purple: {
    badgeBg: 'bg-purple-50/90 dark:bg-purple-950/35',
    badgeText: 'text-purple-800 dark:text-purple-300',
    border: 'border-purple-200/80 dark:border-purple-800/50',
    progressBar: 'bg-[var(--signal-primary)]',
    softBg: 'bg-purple-50/50 dark:bg-purple-950/20',
    iconText: 'text-purple-700 dark:text-purple-300',
    activeNav:
      'bg-[var(--signal-subtle)] text-[var(--text-primary)] border-[var(--border-medium)]',
  },
  violet: {
    badgeBg: 'bg-violet-50/90 dark:bg-violet-950/35',
    badgeText: 'text-violet-800 dark:text-violet-300',
    border: 'border-violet-200/80 dark:border-violet-800/50',
    progressBar: 'bg-[var(--signal-primary)]',
    softBg: 'bg-violet-50/50 dark:bg-violet-950/20',
    iconText: 'text-violet-700 dark:text-violet-300',
    activeNav:
      'bg-[var(--signal-subtle)] text-[var(--text-primary)] border-[var(--border-medium)]',
  },
  emerald: {
    badgeBg: 'bg-emerald-50/90 dark:bg-emerald-950/35',
    badgeText: 'text-emerald-800 dark:text-emerald-300',
    border: 'border-emerald-200/80 dark:border-emerald-800/50',
    progressBar: 'bg-[var(--signal-primary)]',
    softBg: 'bg-emerald-50/50 dark:bg-emerald-950/20',
    iconText: 'text-emerald-700 dark:text-emerald-300',
    activeNav:
      'bg-[var(--signal-subtle)] text-[var(--text-primary)] border-[var(--border-medium)]',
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
 * Muted, eye-friendly semantic tints for the 4 legal highlight categories
 * across both Warm Paper Light Mode and Quiet Studio Charcoal Dark Mode.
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
      'bg-amber-50/90 text-amber-900 border-amber-300/80 dark:bg-amber-950/35 dark:text-amber-200 dark:border-amber-700/60',
    markClass:
      'bg-amber-100/75 text-amber-950 border-b-2 border-amber-400/90 px-1 rounded-[4px] dark:bg-amber-500/18 dark:text-amber-100 dark:border-amber-400/65',
    dotClass: 'bg-amber-500 dark:bg-amber-400',
  },
  condition: {
    category: 'condition',
    label: 'เงื่อนไข / ข้อยกเว้น',
    shortLabel: 'เงื่อนไข',
    chipClass:
      'bg-rose-50/90 text-rose-900 border-rose-300/80 dark:bg-rose-950/35 dark:text-rose-200 dark:border-rose-700/60',
    markClass:
      'bg-rose-100/70 text-rose-950 border-b-2 border-rose-400/90 px-1 rounded-[4px] dark:bg-rose-500/18 dark:text-rose-100 dark:border-rose-400/65',
    dotClass: 'bg-rose-500 dark:bg-rose-400',
  },
  penalty: {
    category: 'penalty',
    label: 'โทษ / ผลทางกฎหมาย',
    shortLabel: 'โทษ/ผล',
    chipClass:
      'bg-indigo-50/90 text-indigo-900 border-indigo-300/80 dark:bg-indigo-950/40 dark:text-indigo-200 dark:border-indigo-700/60',
    markClass:
      'bg-indigo-100/70 text-indigo-950 border-b-2 border-indigo-400/90 px-1 rounded-[4px] dark:bg-indigo-500/20 dark:text-indigo-100 dark:border-indigo-400/65',
    dotClass: 'bg-indigo-500 dark:bg-indigo-400',
  },
  keyword: {
    category: 'keyword',
    label: 'คำสำคัญ / วลีเน้น',
    shortLabel: 'คำสำคัญ',
    chipClass:
      'bg-emerald-50/90 text-emerald-900 border-emerald-300/80 dark:bg-emerald-950/35 dark:text-emerald-200 dark:border-emerald-700/60',
    markClass:
      'bg-emerald-100/70 text-emerald-950 border-b-2 border-emerald-400/90 px-1 rounded-[4px] dark:bg-emerald-500/18 dark:text-emerald-100 dark:border-emerald-400/65',
    dotClass: 'bg-emerald-500 dark:bg-emerald-400',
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
