import type { StudyWorkspaceTab, SubjectId } from '../types/study';

export type GlobalViewId =
  | 'dashboard'
  | 'exam-hub'
  | 'po82-hub'
  | 'must-memorize'
  | 'exam-toolkit';

export type AppRoute =
  | { kind: 'global'; view: GlobalViewId }
  | {
      kind: 'subject';
      subjectId: SubjectId;
      tab: StudyWorkspaceTab;
      itemId?: string;
    };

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

/**
 * Parses a browser URL pathname into a strongly typed AppRoute.
 * Supports clean History API URLs for deep-linking and Back/Forward history.
 */
export function parseRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') {
    return { kind: 'global', view: 'dashboard' };
  }
  if (clean === '/exam-hub') {
    return { kind: 'global', view: 'exam-hub' };
  }
  if (clean === '/po82') {
    return { kind: 'global', view: 'po82-hub' };
  }
  if (clean === '/must-memorize') {
    return { kind: 'global', view: 'must-memorize' };
  }
  if (clean === '/toolkit') {
    return { kind: 'global', view: 'exam-toolkit' };
  }

  const segments = clean.split('/').filter(Boolean);
  if (segments[0] === 'subject' && segments.length >= 2) {
    const rawSubject = segments[1] as SubjectId;
    if (VALID_SUBJECT_IDS.has(rawSubject)) {
      const rawTab = segments[2] as StudyWorkspaceTab | undefined;
      const tab: StudyWorkspaceTab =
        rawTab && VALID_TABS.has(rawTab) ? rawTab : 'summary';
      let itemId: string | undefined;
      if (segments[3]) {
        try {
          itemId = decodeURIComponent(segments[3]);
        } catch {
          itemId = segments[3];
        }
      }
      return {
        kind: 'subject',
        subjectId: rawSubject,
        tab,
        ...(itemId ? { itemId } : {}),
      };
    }
  }

  return { kind: 'global', view: 'dashboard' };
}

/**
 * Serializes an AppRoute back into a canonical browser pathname.
 */
export function buildRoutePath(route: AppRoute): string {
  if (route.kind === 'global') {
    switch (route.view) {
      case 'dashboard':
        return '/';
      case 'exam-hub':
        return '/exam-hub';
      case 'po82-hub':
        return '/po82';
      case 'must-memorize':
        return '/must-memorize';
      case 'exam-toolkit':
        return '/toolkit';
    }
  }

  const base = `/subject/${route.subjectId}/${route.tab}`;
  if (route.itemId) {
    return `${base}/${encodeURIComponent(route.itemId)}`;
  }
  return base;
}
