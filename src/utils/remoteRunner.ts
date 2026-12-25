import { Language, RunResponse, TestCase, TestCaseResult } from '../types';

const WANDBOX_COMPILERS: Record<Exclude<Language, 'javascript'>, string> = {
  java: 'openjdk-jdk-22+36',
  python: 'cpython-head',
  cpp: 'gcc-head',
};

function normalizeOutput(str: string): string {
  return (str || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
}

function runJavaScriptInBrowser(
  code: string,
  stdin: string
): { ok: boolean; stdout: string; error?: string; errorTitle?: string; timeMs: number } {
  const start = performance.now();
  const logs: string[] = [];
  const fakeConsole = {
    log: (...args: unknown[]) => logs.push(args.map((a) => String(a)).join(' ')),
    error: (...args: unknown[]) => logs.push(args.map((a) => String(a)).join(' ')),
    warn: (...args: unknown[]) => logs.push(args.map((a) => String(a)).join(' ')),
  };
  const fakeRequire = (mod: string) => {
    if (mod === 'fs') {
      return {
        readFileSync: () => stdin,
      };
    }
    throw new Error(`Module "${mod}" is not available in browser mode.`);
  };

  try {
    const fn = new Function('console', 'require', code);
    fn(fakeConsole, fakeRequire);
    return {
      ok: true,
      stdout: logs.join('\n'),
      timeMs: Math.round(performance.now() - start),
    };
  } catch (err) {
    return {
      ok: false,
      stdout: logs.join('\n'),
      error: err instanceof Error ? `${err.name}: ${err.message}` : String(err),
      timeMs: Math.round(performance.now() - start),
    };
  }
}

async function runOnWandbox(
  language: Exclude<Language, 'javascript'>,
  code: string,
  stdin: string
): Promise<{ ok: boolean; stdout: string; error?: string; errorTitle?: string; timeMs: number }> {
  const start = performance.now();
  const preparedCode =
    language === 'java'
      ? code.replace(/\bpublic\s+class\s+Main\b/g, 'public class prog').replace(/\bclass\s+Main\b/g, 'class prog')
      : code;

  const resp = await fetch('https://wandbox.org/api/compile.json', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      compiler: WANDBOX_COMPILERS[language],
      code: preparedCode,
      stdin,
    }),
  });

  if (!resp.ok) {
    throw new Error(`Remote runner returned HTTP ${resp.status}`);
  }

  const data = await resp.json();
  const timeMs = Math.round(performance.now() - start);

  if (data.compiler_error) {
    return {
      ok: false,
      stdout: '',
      errorTitle: 'Compilation Error',
      error: String(data.compiler_error).replace(/prog\.java/g, 'Main.java'),
      timeMs,
    };
  }

  if (data.status !== '0' && data.status !== 0) {
    return {
      ok: false,
      stdout: data.program_output || '',
      errorTitle: 'Runtime Error',
      error: String(data.program_error || data.signal || `Exited with status ${data.status}`).replace(/prog\.java/g, 'Main.java'),
      timeMs,
    };
  }

  return {
    ok: true,
    stdout: data.program_output || '',
    timeMs,
  };
}

export async function runRemoteFallback(
  language: Language,
  code: string,
  stdin: string,
  testCases?: TestCase[]
): Promise<RunResponse> {
  if (Array.isArray(testCases) && testCases.length > 0) {
    const results: TestCaseResult[] = [];
    let passedCount = 0;

    for (const tc of testCases) {
      const res =
        language === 'javascript'
          ? runJavaScriptInBrowser(code, tc.input ?? '')
          : await runOnWandbox(language, code, tc.input ?? '');

      if (!res.ok && res.errorTitle === 'Compilation Error') {
        return {
          ok: false,
          mode: 'tests',
          error: res.error,
          errorTitle: res.errorTitle,
        };
      }

      const actual = normalizeOutput(res.stdout);
      const expected = normalizeOutput(tc.expectedOutput);
      const passed = res.ok && actual === expected;
      if (passed) passedCount++;

      results.push({
        id: tc.id,
        input: tc.input ?? '',
        expectedOutput: expected,
        actualOutput: actual,
        passed,
        error: res.ok ? undefined : res.error,
        timeMs: res.timeMs,
      });
    }

    return {
      ok: true,
      mode: 'tests',
      results,
      passedCount,
      totalCount: results.length,
    };
  }

  const single =
    language === 'javascript'
      ? runJavaScriptInBrowser(code, stdin)
      : await runOnWandbox(language, code, stdin);

  return {
    ok: single.ok,
    mode: 'stdin',
    stdout: single.stdout,
    timeMs: single.timeMs,
    error: single.error,
    errorTitle: single.errorTitle ?? (single.ok ? undefined : 'Runtime Error'),
  };
}
