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
    badgeBg: 'bg-indigo-50',
    badgeText: 'text-indigo-700',
    border: 'border-indigo-200',
    progressBar: 'bg-indigo-600',
    softBg: 'bg-indigo-50/70',
    iconText: 'text-indigo-600',
    activeNav: 'bg-indigo-50 text-indigo-900 border-indigo-200',
  },
  rose: {
    badgeBg: 'bg-rose-50',
    badgeText: 'text-rose-700',
    border: 'border-rose-200',
    progressBar: 'bg-rose-600',
    softBg: 'bg-rose-50/70',
    iconText: 'text-rose-600',
    activeNav: 'bg-rose-50 text-rose-900 border-rose-200',
  },
  amber: {
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-800',
    border: 'border-amber-200',
    progressBar: 'bg-amber-500',
    softBg: 'bg-amber-50/70',
    iconText: 'text-amber-600',
    activeNav: 'bg-amber-50 text-amber-950 border-amber-200',
  },
  orange: {
    badgeBg: 'bg-orange-50',
    badgeText: 'text-orange-800',
    border: 'border-orange-200',
    progressBar: 'bg-orange-500',
    softBg: 'bg-orange-50/70',
    iconText: 'text-orange-600',
    activeNav: 'bg-orange-50 text-orange-950 border-orange-200',
  },
  sky: {
    badgeBg: 'bg-sky-50',
    badgeText: 'text-sky-700',
    border: 'border-sky-200',
    progressBar: 'bg-sky-600',
    softBg: 'bg-sky-50/70',
    iconText: 'text-sky-600',
    activeNav: 'bg-sky-50 text-sky-900 border-sky-200',
  },
  blue: {
    badgeBg: 'bg-blue-50',
    badgeText: 'text-blue-700',
    border: 'border-blue-200',
    progressBar: 'bg-blue-600',
    softBg: 'bg-blue-50/70',
    iconText: 'text-blue-600',
    activeNav: 'bg-blue-50 text-blue-900 border-blue-200',
  },
  cyan: {
    badgeBg: 'bg-cyan-50',
    badgeText: 'text-cyan-800',
    border: 'border-cyan-200',
    progressBar: 'bg-cyan-600',
    softBg: 'bg-cyan-50/70',
    iconText: 'text-cyan-600',
    activeNav: 'bg-cyan-50 text-cyan-950 border-cyan-200',
  },
  slate: {
    badgeBg: 'bg-slate-100',
    badgeText: 'text-slate-700',
    border: 'border-slate-300',
    progressBar: 'bg-slate-700',
    softBg: 'bg-slate-100/70',
    iconText: 'text-slate-700',
    activeNav: 'bg-slate-100 text-slate-900 border-slate-300',
  },
  purple: {
    badgeBg: 'bg-purple-50',
    badgeText: 'text-purple-700',
    border: 'border-purple-200',
    progressBar: 'bg-purple-600',
    softBg: 'bg-purple-50/70',
    iconText: 'text-purple-600',
    activeNav: 'bg-purple-50 text-purple-900 border-purple-200',
  },
  violet: {
    badgeBg: 'bg-violet-50',
    badgeText: 'text-violet-700',
    border: 'border-violet-200',
    progressBar: 'bg-violet-600',
    softBg: 'bg-violet-50/70',
    iconText: 'text-violet-600',
    activeNav: 'bg-violet-50 text-violet-900 border-violet-200',
  },
  emerald: {
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-700',
    border: 'border-emerald-200',
    progressBar: 'bg-emerald-600',
    softBg: 'bg-emerald-50/70',
    iconText: 'text-emerald-600',
    activeNav: 'bg-emerald-50 text-emerald-900 border-emerald-200',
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

export function getSubjectTheme(subject: Pick<SubjectData, 'id' | 'accentColor'>): SubjectAccentTheme {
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

export const HIGHLIGHT_CATEGORY_META: Record<HighlightCategory, HighlightCategoryMeta> = {
  element: {
    category: 'element',
    label: 'องค์ประกอบ / หลักเกณฑ์',
    shortLabel: 'องค์ประกอบ',
    chipClass: 'bg-amber-50 text-amber-900 border-amber-300',
    markClass: 'bg-amber-100/90 text-amber-950 border-b-2 border-amber-400 px-1 rounded-xs',
    dotClass: 'bg-amber-500',
  },
  condition: {
    category: 'condition',
    label: 'เงื่อนไข / ข้อยกเว้น',
    shortLabel: 'เงื่อนไข',
    chipClass: 'bg-rose-50 text-rose-900 border-rose-300',
    markClass: 'bg-rose-100/90 text-rose-950 border-b-2 border-rose-400 px-1 rounded-xs',
    dotClass: 'bg-rose-500',
  },
  penalty: {
    category: 'penalty',
    label: 'โทษ / ผลทางกฎหมาย',
    shortLabel: 'โทษ/ผล',
    chipClass: 'bg-indigo-50 text-indigo-900 border-indigo-300',
    markClass: 'bg-indigo-100/90 text-indigo-950 border-b-2 border-indigo-400 px-1 rounded-xs',
    dotClass: 'bg-indigo-500',
  },
  keyword: {
    category: 'keyword',
    label: 'คำสำคัญ / วลีเน้น',
    shortLabel: 'คำสำคัญ',
    chipClass: 'bg-emerald-50 text-emerald-900 border-emerald-300',
    markClass: 'bg-emerald-100/90 text-emerald-950 border-b-2 border-emerald-400 px-1 rounded-xs',
    dotClass: 'bg-emerald-500',
  },
};

export const HIGHLIGHT_CATEGORIES: HighlightCategory[] = [
  'element',
  'condition',
  'penalty',
  'keyword',
];

export type SubjectTabId = 'statutes' | 'dikas' | 'flashcards' | 'practice' | 'sources';
