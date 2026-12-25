import express from 'express';
import cors from 'cors';
import { execFile, spawn } from 'child_process';
import fs from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.resolve(__dirname, '..', 'dist');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

function checkCommand(cmd, args = ['--version']) {
  return new Promise((resolve) => {
    execFile(cmd, args, { timeout: 3000 }, (err) => {
      resolve(!err);
    });
  });
}

let cachedRuntimes = null;
async function getAvailableRuntimes() {
  if (cachedRuntimes) return cachedRuntimes;
  const [node, python, python3, gpp, javac] = await Promise.all([
    checkCommand('node', ['--version']),
    checkCommand('python', ['--version']),
    checkCommand('python3', ['--version']),
    checkCommand('g++', ['--version']),
    checkCommand('javac', ['-version']),
  ]);
  cachedRuntimes = {
    javascript: node,
    python: python || python3,
    pythonCmd: python ? 'python' : 'python3',
    cpp: gpp,
    java: javac,
  };
  return cachedRuntimes;
}

function runProcess(cmd, args, cwd, stdinData = '', timeoutMs = 5000) {
  return new Promise((resolve) => {
    const start = Date.now();
    const child = spawn(cmd, args, { cwd, stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    let killed = false;

    const timer = setTimeout(() => {
      killed = true;
      child.kill('SIGKILL');
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      if (stdout.length < 200000) stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk) => {
      if (stderr.length < 200000) stderr += chunk.toString();
    });

    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({
        stdout,
        stderr: err.message,
        code: -1,
        timeMs: Date.now() - start,
        timedOut: false,
      });
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({
        stdout,
        stderr: killed ? 'Time Limit Exceeded (5s)' : stderr,
        code: killed ? -1 : code,
        timeMs: Date.now() - start,
        timedOut: killed,
      });
    });

    if (stdinData !== undefined && stdinData !== null) {
      child.stdin.write(stdinData);
    }
    child.stdin.end();
  });
}

function normalizeOutput(str) {
  return (str || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
}

function analyzeError(rawErr, language, workDir, isCompile = false) {
  let clean = (rawErr || '').trim();
  if (workDir) {
    const escaped = workDir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    clean = clean.replace(new RegExp(escaped + '[/\\\\]?', 'gi'), '');
  }

  let line;
  const linePatterns = [
    /Main\.java:(\d+)/,
    /\(Main\.java:(\d+)\)/,
    /line (\d+)/i,
    /solution\.(?:cpp|js):(\d+)/,
  ];
  for (const pat of linePatterns) {
    const m = clean.match(pat);
    if (m) {
      line = parseInt(m[1], 10);
      break;
    }
  }

  let title = isCompile ? 'Compilation Error' : 'Runtime Error';
  let hint = '';

  if (/Time Limit Exceeded/i.test(clean)) {
    title = 'Time Limit Exceeded (5s)';
    hint = 'Your program took longer than 5 seconds. Check for an infinite loop (e.g. a while condition that never becomes false) or optimize your time complexity.';
  } else if (language === 'java') {
    if (/should be declared in a file named/i.test(clean)) {
      hint = 'In this runner, your public class must be named "Main" (e.g. `public class Main`).';
    } else if (/';' expected/i.test(clean)) {
      hint = 'You are missing a semicolon `;` on or just before this line.';
    } else if (/cannot find symbol/i.test(clean)) {
      hint = 'Java does not recognize a variable, method, or class name. Check for typos, missing declarations, or missing `import` statements.';
    } else if (/incompatible types/i.test(clean)) {
      hint = 'Type mismatch: you are assigning or returning a value of the wrong data type (e.g. `long` into `int` without casting).';
    } else if (/reached end of file while parsing/i.test(clean)) {
      hint = 'Unclosed curly brace `{` or parenthesis `(`. Check that every opening `{` has a matching `}`.';
    } else if (/NoSuchElementException/i.test(clean)) {
      hint = 'Your code tried to read more input (`sc.nextInt()` / `sc.next()`) than what was provided in Custom Stdin or the Test Case.';
    } else if (/InputMismatchException/i.test(clean)) {
      hint = 'Input type mismatch: `Scanner` expected a different type (e.g. an integer) than what was in the input.';
    } else if (/ArrayIndexOutOfBoundsException|IndexOutOfBoundsException|StringIndexOutOfBoundsException/i.test(clean)) {
      hint = 'Index out of bounds: you accessed an index `< 0` or `>= length`. Double-check your loop bounds.';
    } else if (/NullPointerException/i.test(clean)) {
      hint = 'NullPointerException: you called a method or accessed a field on an object that is `null`.';
    } else if (/ArithmeticException.*\/ by zero/i.test(clean)) {
      hint = 'Division by zero: check that your divisor is not `0` before dividing or taking modulo `%`.';
    } else if (/StackOverflowError/i.test(clean)) {
      hint = 'StackOverflowError: your recursion went too deep or is missing a base case.';
    }
  } else if (language === 'python') {
    if (/IndentationError/i.test(clean)) {
      hint = 'IndentationError: check your spaces/tabs — Python requires consistent indentation.';
    } else if (/SyntaxError/i.test(clean)) {
      hint = 'SyntaxError: check for missing colons `:`, unclosed parentheses `()`, or typos.';
    } else if (/EOFError/i.test(clean)) {
      hint = 'EOFError: `input()` reached the end of stdin. Make sure Custom Stdin has enough lines of input.';
    } else if (/IndexError/i.test(clean)) {
      hint = 'IndexError: list/string index out of range. Check your loop bounds.';
    } else if (/KeyError/i.test(clean)) {
      hint = 'KeyError: accessed a dictionary key that does not exist (consider `dict.get(key)` or `collections.defaultdict`).';
    } else if (/RecursionError/i.test(clean)) {
      hint = 'RecursionError: maximum recursion depth exceeded. Check your base case or use `sys.setrecursionlimit(...)`.';
    }
  } else if (language === 'javascript') {
    if (/ReferenceError/i.test(clean)) {
      hint = 'ReferenceError: you used a variable or function that has not been declared.';
    } else if (/TypeError/i.test(clean)) {
      hint = 'TypeError: you tried to access a property or call a method on `undefined` or `null`.';
    } else if (/SyntaxError/i.test(clean)) {
      hint = 'SyntaxError: check for missing brackets, parentheses, or typos.';
    }
  } else if (language === 'cpp') {
    if (/expected ';'/i.test(clean)) {
      hint = 'Missing semicolon `;` at the end of a statement.';
    } else if (/was not declared in this scope/i.test(clean)) {
      hint = 'Undeclared identifier: check spelling, variable scope, or missing `#include`.';
    }
  }

  return { clean, title, hint, line };
}

app.get('/api/health', async (_req, res) => {
  const runtimes = await getAvailableRuntimes();
  res.json({ ok: true, runtimes });
});

app.post('/api/run', async (req, res) => {
  const { language, code, stdin = '', testCases } = req.body || {};

  if (!language || typeof code !== 'string') {
    return res.status(400).json({ ok: false, error: 'Missing language or code' });
  }

  const runtimes = await getAvailableRuntimes();
  if (!runtimes[language]) {
    return res.status(400).json({
      ok: false,
      error: `Runtime for "${language}" is not installed on this machine.`,
    });
  }

  const workDir = path.join(os.tmpdir(), `tuf-run-${crypto.randomUUID()}`);
  await fs.mkdir(workDir, { recursive: true });

  try {
    let execCmd = '';
    let execArgs = [];

    if (language === 'javascript') {
      const filePath = path.join(workDir, 'solution.js');
      await fs.writeFile(filePath, code, 'utf8');
      execCmd = 'node';
      execArgs = [filePath];
    } else if (language === 'python') {
      const filePath = path.join(workDir, 'solution.py');
      await fs.writeFile(filePath, code, 'utf8');
      execCmd = runtimes.pythonCmd;
      execArgs = [filePath];
    } else if (language === 'cpp') {
      const srcPath = path.join(workDir, 'solution.cpp');
      const binPath = path.join(workDir, process.platform === 'win32' ? 'solution.exe' : 'solution');
      await fs.writeFile(srcPath, code, 'utf8');
      const compile = await runProcess('g++', ['-O2', '-std=c++17', srcPath, '-o', binPath], workDir, '', 10000);
      if (compile.code !== 0) {
        const info = analyzeError(compile.stderr || compile.stdout, language, workDir, true);
        return res.json({
          ok: false,
          mode: Array.isArray(testCases) ? 'tests' : 'stdin',
          error: info.clean,
          errorTitle: info.title,
          errorHint: info.hint,
          errorLine: info.line,
        });
      }
      execCmd = binPath;
      execArgs = [];
    } else if (language === 'java') {
      const srcPath = path.join(workDir, 'Main.java');
      await fs.writeFile(srcPath, code, 'utf8');
      const compile = await runProcess('javac', [srcPath], workDir, '', 10000);
      if (compile.code !== 0) {
        const info = analyzeError(compile.stderr || compile.stdout, language, workDir, true);
        return res.json({
          ok: false,
          mode: Array.isArray(testCases) ? 'tests' : 'stdin',
          error: info.clean,
          errorTitle: info.title,
          errorHint: info.hint,
          errorLine: info.line,
        });
      }
      execCmd = 'java';
      execArgs = ['-cp', workDir, 'Main'];
    } else {
      return res.status(400).json({ ok: false, error: `Unsupported language: ${language}` });
    }

    if (Array.isArray(testCases) && testCases.length > 0) {
      const results = [];
      let passedCount = 0;

      for (const tc of testCases) {
        const run = await runProcess(execCmd, execArgs, workDir, tc.input ?? '', 5000);
        const actual = normalizeOutput(run.stdout);
        const expected = normalizeOutput(tc.expectedOutput);
        const passed = run.code === 0 && actual === expected;
        if (passed) passedCount++;
        const errInfo = run.code !== 0
          ? analyzeError(run.stderr || `Exited with code ${run.code}`, language, workDir, false)
          : null;
        results.push({
          id: tc.id,
          input: tc.input ?? '',
          expectedOutput: expected,
          actualOutput: actual,
          passed,
          error: errInfo ? errInfo.clean : undefined,
          errorHint: errInfo ? errInfo.hint : undefined,
          errorLine: errInfo ? errInfo.line : undefined,
          timeMs: run.timeMs,
        });
      }

      return res.json({
        ok: true,
        mode: 'tests',
        results,
        passedCount,
        totalCount: results.length,
      });
    }

    const run = await runProcess(execCmd, execArgs, workDir, stdin, 5000);
    const errInfo = run.code !== 0
      ? analyzeError(run.stderr || `Process exited with code ${run.code}`, language, workDir, false)
      : null;
    return res.json({
      ok: run.code === 0,
      mode: 'stdin',
      stdout: run.stdout,
      stderr: run.stderr,
      timeMs: run.timeMs,
      error: errInfo ? errInfo.clean : undefined,
      errorTitle: errInfo ? errInfo.title : undefined,
      errorHint: errInfo ? errInfo.hint : undefined,
      errorLine: errInfo ? errInfo.line : undefined,
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Execution failed',
    });
  } finally {
    await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
});

if (existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

const server = app.listen(PORT, () => {
  console.log(`DSA Studio server listening on http://localhost:${PORT}`);
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    server.close(() => process.exit(0));
  });
}
