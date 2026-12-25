export type Difficulty = 'Easy' | 'Medium' | 'Hard' | '';
export type ItemKind = 'learning' | 'practice';
export type Language = 'python' | 'javascript' | 'cpp' | 'java';

export interface SheetItem {
  id: number;
  step: number;
  sub: string;
  title: string;
  kind: ItemKind;
  diff: Difficulty;
  dur: string;
  tuf: string;
  yt: string;
  article: string;
  lc: string;
  gfg: string;
  tags: string[];
  patterns: string[];
}

export interface SheetData {
  steps: string[];
  items: SheetItem[];
}

export interface TestCase {
  id: string;
  input: string;
  expectedOutput: string;
  explanation?: string;
}

export interface ProblemDetail {
  description: string;
  inputFormat?: string;
  outputFormat?: string;
  constraints: string[];
  examples: {
    input: string;
    output: string;
    explanation?: string;
  }[];
  testCases: TestCase[];
  starterCode?: Partial<Record<Language, string>>;
  hints?: string[];
  approach?: string;
  timeComplexity?: string;
  spaceComplexity?: string;
}

export interface TestCaseResult {
  id: string;
  input: string;
  expectedOutput: string;
  actualOutput: string;
  passed: boolean;
  error?: string;
  errorHint?: string;
  errorLine?: number;
  timeMs: number;
}

export interface RunResponse {
  ok: boolean;
  mode: 'stdin' | 'tests';
  stdout?: string;
  stderr?: string;
  timeMs?: number;
  results?: TestCaseResult[];
  passedCount?: number;
  totalCount?: number;
  error?: string;
  errorTitle?: string;
  errorHint?: string;
  errorLine?: number;
}
