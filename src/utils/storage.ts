import { Language, TestCase } from '../types';

const KEYS = {
  SOLVED: 'tuf_a2z_solved_ids',
  STARRED: 'tuf_a2z_starred_ids',
  CODE_PREFIX: 'dsa_studio_code_v2_',
  NOTES_PREFIX: 'tuf_a2z_notes_',
  TESTS_PREFIX: 'tuf_a2z_tests_',
  LAST_LANG: 'dsa_studio_last_lang_v2',
  LAST_PROBLEM: 'dsa_studio_last_problem',
  STUDIO_PREFS: 'dsa_studio_prefs',
};

export interface StudioPrefs {
  studioName: string;
  dailyGoal: number;
  streak: number;
  lastActiveDate: string;
  solvedToday: number;
}

function getTodayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export function loadStudioPrefs(): StudioPrefs {
  const today = getTodayStr();
  const defaults: StudioPrefs = {
    studioName: 'My DSA Studio',
    dailyGoal: 3,
    streak: 0,
    lastActiveDate: today,
    solvedToday: 0,
  };
  try {
    const raw = localStorage.getItem(KEYS.STUDIO_PREFS);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<StudioPrefs>;
    const lastDate = parsed.lastActiveDate || today;
    let streak = parsed.streak || 0;
    let solvedToday = parsed.solvedToday || 0;
    if (lastDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      if (lastDate !== yesterday) {
        streak = 0;
      }
      solvedToday = 0;
    }
    return {
      studioName: parsed.studioName || defaults.studioName,
      dailyGoal: parsed.dailyGoal || defaults.dailyGoal,
      streak,
      lastActiveDate: today,
      solvedToday,
    };
  } catch {
    return defaults;
  }
}

export function saveStudioPrefs(prefs: StudioPrefs): void {
  try {
    localStorage.setItem(KEYS.STUDIO_PREFS, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function loadIdSet(key: 'SOLVED' | 'STARRED'): Set<number> {
  try {
    const raw = localStorage.getItem(KEYS[key]);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr) : new Set();
  } catch {
    return new Set();
  }
}

export function saveIdSet(key: 'SOLVED' | 'STARRED', set: Set<number>): void {
  try {
    localStorage.setItem(KEYS[key], JSON.stringify(Array.from(set)));
  } catch {
    // ignore storage quota errors
  }
}

export function loadCode(problemId: number, language: Language): string | null {
  try {
    return localStorage.getItem(`${KEYS.CODE_PREFIX}${problemId}_${language}`);
  } catch {
    return null;
  }
}

export function saveCode(problemId: number, language: Language, code: string): void {
  try {
    localStorage.setItem(`${KEYS.CODE_PREFIX}${problemId}_${language}`, code);
  } catch {
    // ignore
  }
}

export function loadNotes(problemId: number): string {
  try {
    return localStorage.getItem(`${KEYS.NOTES_PREFIX}${problemId}`) || '';
  } catch {
    return '';
  }
}

export function saveNotes(problemId: number, notes: string): void {
  try {
    localStorage.setItem(`${KEYS.NOTES_PREFIX}${problemId}`, notes);
  } catch {
    // ignore
  }
}

export function loadCustomTests(problemId: number): TestCase[] {
  try {
    const raw = localStorage.getItem(`${KEYS.TESTS_PREFIX}${problemId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomTests(problemId: number, tests: TestCase[]): void {
  try {
    localStorage.setItem(`${KEYS.TESTS_PREFIX}${problemId}`, JSON.stringify(tests));
  } catch {
    // ignore
  }
}

export function loadLastLanguage(): Language {
  try {
    const val = localStorage.getItem(KEYS.LAST_LANG) as Language | null;
    if (val && ['python', 'javascript', 'cpp', 'java'].includes(val)) return val;
  } catch {
    // ignore
  }
  return 'java';
}

export function saveLastLanguage(lang: Language): void {
  try {
    localStorage.setItem(KEYS.LAST_LANG, lang);
  } catch {
    // ignore
  }
}

export function loadLastProblemId(): number | null {
  try {
    const raw = localStorage.getItem(KEYS.LAST_PROBLEM);
    if (!raw) return null;
    const id = parseInt(raw, 10);
    return Number.isFinite(id) ? id : null;
  } catch {
    return null;
  }
}

export function saveLastProblemId(id: number): void {
  try {
    localStorage.setItem(KEYS.LAST_PROBLEM, String(id));
  } catch {
    // ignore
  }
}
