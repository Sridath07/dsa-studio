import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Editor, { Monaco } from '@monaco-editor/react';
import type { editor as MonacoEditor } from 'monaco-editor';
import {
  Play,
  Send,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  Youtube,
  FileText,
  Lightbulb,
  StickyNote,
  BookOpen,
  Plus,
  Trash2,
  Star,
  Terminal,
  FlaskConical,
  Loader2,
  GripVertical,
  Copy,
  Check,
  Maximize2,
  Minimize2,
  WrapText,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Settings2,
} from 'lucide-react';
import { Language, RunResponse, SheetItem, TestCase } from '../types';
import { DEFAULT_STARTER_CODE, getProblemDetail } from '../data/problems';
import { DSA_SNIPPETS } from '../data/snippets';
import {
  loadCode,
  loadCustomTests,
  loadLastLanguage,
  loadNotes,
  saveCode,
  saveCustomTests,
  saveLastLanguage,
  saveNotes,
} from '../utils/storage';
import { runRemoteFallback } from '../utils/remoteRunner';

interface ProblemWorkspaceProps {
  problem: SheetItem;
  stepName: string;
  isSolved: boolean;
  isStarred: boolean;
  onToggleSolved: (id: number) => void;
  onToggleStarred: (id: number) => void;
}

type LeftTab = 'description' | 'video' | 'hints' | 'notes';
type ConsoleTab = 'tests' | 'stdin' | 'output';

const LANGUAGE_LABELS: Record<Language, string> = {
  java: 'Java',
  python: 'Python 3',
  javascript: 'JavaScript (Node)',
  cpp: 'C++ 17',
};

const MONACO_LANG: Record<Language, string> = {
  python: 'python',
  javascript: 'javascript',
  cpp: 'cpp',
  java: 'java',
};

function getYouTubeEmbedUrl(url: string): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').trim();
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    const v = u.searchParams.get('v');
    if (v) return `https://www.youtube.com/embed/${v}`;
  } catch {
    return null;
  }
  return null;
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-[#22252A] border border-[#363A40] text-[#FFA94D] font-mono text-[12px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={idx} className="font-semibold text-[#F1F3F5]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderRichText(text: string): React.ReactNode {
  return text.split(/\n{2,}/).map((para, pIdx) => (
    <p key={pIdx} className="leading-7 text-[14px] text-[#D4D8DD]">
      {para.split('\n').map((line, lIdx, arr) => (
        <React.Fragment key={lIdx}>
          {renderInlineMarkdown(line)}
          {lIdx < arr.length - 1 && <br />}
        </React.Fragment>
      ))}
    </p>
  ));
}

export const ProblemWorkspace: React.FC<ProblemWorkspaceProps> = ({
  problem,
  stepName,
  isSolved,
  isStarred,
  onToggleSolved,
  onToggleStarred,
}) => {
  const detail = useMemo(() => getProblemDetail(problem, stepName), [problem, stepName]);

  const [leftTab, setLeftTab] = useState<LeftTab>('description');
  const [consoleTab, setConsoleTab] = useState<ConsoleTab>('tests');
  const [language, setLanguage] = useState<Language>(() => loadLastLanguage());
  const [code, setCode] = useState<string>('');
  const [fontSize, setFontSize] = useState<number>(14);
  const [notes, setNotes] = useState<string>('');
  const [customTests, setCustomTests] = useState<TestCase[]>([]);
  const [stdinText, setStdinText] = useState<string>('');
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [runResult, setRunResult] = useState<RunResponse | null>(null);
  const [runtimes, setRuntimes] = useState<Record<string, boolean> | null>(null);
  const [revealedHints, setRevealedHints] = useState<number>(0);

  // Enhanced editor UX state
  const [editorTheme, setEditorTheme] = useState<'charcoal-orange' | 'vs-dark' | 'monokai'>('charcoal-orange');
  const [tabSize, setTabSize] = useState<2 | 4>(4);
  const [wordWrap, setWordWrap] = useState<'off' | 'on'>('off');
  const [isEditorMaximized, setIsEditorMaximized] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [showSnippets, setShowSnippets] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [cursorPos, setCursorPos] = useState<{ line: number; col: number }>({ line: 1, col: 1 });
  const [savedToast, setSavedToast] = useState<boolean>(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setTimerSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const editorRef = useRef<MonacoEditor.IStandaloneCodeEditor | null>(null);

  // Split pane percentage (left width %) & console height
  const [leftWidthPct, setLeftWidthPct] = useState<number>(46);
  const [consoleHeight, setConsoleHeight] = useState<number>(220);
  const [isConsoleCollapsed, setIsConsoleCollapsed] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef<boolean>(false);
  const isDraggingConsoleRef = useRef<boolean>(false);

  // New custom test case inputs
  const [newTestInput, setNewTestInput] = useState('');
  const [newTestExpected, setNewTestExpected] = useState('');
  const [showAddTest, setShowAddTest] = useState(false);

  // Load runtime availability once
  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((data) => {
        if (data?.runtimes) setRuntimes(data.runtimes);
      })
      .catch(() => {
        setRuntimes(null);
      });
  }, []);

  // Load saved code, notes, and custom tests when problem or language changes
  useEffect(() => {
    const saved = loadCode(problem.id, language);
    const starter = detail.starterCode?.[language] || DEFAULT_STARTER_CODE[language];
    setCode(saved !== null ? saved : starter);
  }, [problem.id, language, detail]);

  useEffect(() => {
    setNotes(loadNotes(problem.id));
    setCustomTests(loadCustomTests(problem.id));
    setRunResult(null);
    setRevealedHints(0);
    setLeftTab('description');
    if (detail.examples[0]?.input && !detail.examples[0].input.startsWith('Sample input')) {
      setStdinText(detail.examples[0].input);
    } else {
      setStdinText('');
    }
  }, [problem.id, detail]);

  // Dragging splitters (horizontal pane + vertical console)
  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (isDraggingRef.current && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const pct = ((e.clientX - rect.left) / rect.width) * 100;
        setLeftWidthPct(Math.min(72, Math.max(25, pct)));
      }
      if (isDraggingConsoleRef.current && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const nextH = rect.bottom - e.clientY - 24;
        setConsoleHeight(Math.min(460, Math.max(110, nextH)));
        setIsConsoleCollapsed(false);
      }
    };
    const onMouseUp = () => {
      isDraggingRef.current = false;
      isDraggingConsoleRef.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, []);

  const allTestCases = useMemo(
    () => [...detail.testCases, ...customTests],
    [detail.testCases, customTests]
  );

  const handleLanguageChange = (nextLang: Language) => {
    setLanguage(nextLang);
    saveLastLanguage(nextLang);
  };

  const handleCodeChange = (val: string | undefined) => {
    const next = val ?? '';
    setCode(next);
    saveCode(problem.id, language, next);
  };

  const handleResetCode = () => {
    const starter = detail.starterCode?.[language] || DEFAULT_STARTER_CODE[language];
    setCode(starter);
    saveCode(problem.id, language, starter);
  };

  const handleNotesChange = (val: string) => {
    setNotes(val);
    saveNotes(problem.id, val);
  };

  const handleAddCustomTest = () => {
    if (!newTestInput.trim() && !newTestExpected.trim()) return;
    const next: TestCase[] = [
      ...customTests,
      {
        id: `custom-${Date.now()}`,
        input: newTestInput,
        expectedOutput: newTestExpected,
      },
    ];
    setCustomTests(next);
    saveCustomTests(problem.id, next);
    setNewTestInput('');
    setNewTestExpected('');
    setShowAddTest(false);
  };

  const handleDeleteCustomTest = (id: string) => {
    const next = customTests.filter((t) => t.id !== id);
    setCustomTests(next);
    saveCustomTests(problem.id, next);
  };

  const executeCodeRef = useRef<(mode: 'stdin' | 'tests') => void>(() => {});

  const executeCode = useCallback(async (mode: 'stdin' | 'tests') => {
    setIsRunning(true);
    setIsConsoleCollapsed(false);
    setConsoleTab('output');
    try {
      const currentCode = editorRef.current ? editorRef.current.getValue() : code;
      const runTests = mode === 'tests' && allTestCases.length > 0;
      const payload = runTests
        ? { language, code: currentCode, testCases: allTestCases }
        : { language, code: currentCode, stdin: stdinText };

      let data: RunResponse;
      try {
        const resp = await fetch('/api/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!resp.ok && resp.status >= 404) {
          throw new Error('Local runner unavailable');
        }
        data = await resp.json();
      } catch {
        data = await runRemoteFallback(
          language,
          currentCode,
          stdinText,
          runTests ? allTestCases : undefined
        );
      }

      setRunResult(data);

      if (
        mode === 'tests' &&
        data.ok &&
        data.totalCount &&
        data.passedCount === data.totalCount &&
        !isSolved
      ) {
        onToggleSolved(problem.id);
      }
    } catch (err) {
      setRunResult({
        ok: false,
        mode,
        error: err instanceof Error ? err.message : 'Execution failed',
      });
    } finally {
      setIsRunning(false);
    }
  }, [allTestCases, code, isSolved, language, onToggleSolved, problem.id, stdinText]);

  useEffect(() => {
    executeCodeRef.current = executeCode;
  }, [executeCode]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleFormatCode = () => {
    editorRef.current?.getAction('editor.action.formatDocument')?.run();
  };

  const handleInsertSnippet = (snippetText: string) => {
    const ed = editorRef.current;
    if (ed) {
      const selection = ed.getSelection();
      if (selection) {
        ed.executeEdits('snippet', [
          { range: selection, text: snippetText, forceMoveMarkers: true },
        ]);
        ed.focus();
      }
    } else {
      handleCodeChange(code + '\n' + snippetText);
    }
    setShowSnippets(false);
  };

  const handleBeforeMount = (monaco: Monaco) => {
    monaco.editor.defineTheme('charcoal-orange', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '6B7280', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'FF7A1A', fontStyle: 'bold' },
        { token: 'string', foreground: 'FFA94D' },
        { token: 'number', foreground: 'FFD43B' },
        { token: 'type', foreground: '74C0FC' },
      ],
      colors: {
        'editor.background': '#101216',
        'editor.foreground': '#F1F3F5',
        'editor.lineHighlightBackground': '#181b21',
        'editorLineNumber.foreground': '#4B5563',
        'editorLineNumber.activeForeground': '#f97316',
        'editor.selectionBackground': '#f9731633',
        'editorCursor.foreground': '#f97316',
      },
    });

    monaco.editor.defineTheme('monokai', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '75715e', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'f92672' },
        { token: 'string', foreground: 'e6db74' },
        { token: 'number', foreground: 'ae81ff' },
        { token: 'type', foreground: '66d9ef', fontStyle: 'italic' },
      ],
      colors: {
        'editor.background': '#1b1c17',
        'editor.foreground': '#f8f8f2',
        'editor.lineHighlightBackground': '#282923',
        'editor.selectionBackground': '#49483e',
        'editorCursor.foreground': '#f8f8f0',
      },
    });
  };

  const handleEditorDidMount = (ed: MonacoEditor.IStandaloneCodeEditor, monaco: Monaco) => {
    editorRef.current = ed;

    ed.onDidChangeCursorPosition((e) => {
      setCursorPos({ line: e.position.lineNumber, col: e.position.column });
    });

    // Ctrl/Cmd + Enter -> Run Stdin
    ed.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      executeCodeRef.current('stdin');
    });

    // Ctrl/Cmd + Shift + Enter -> Run Tests
    ed.addCommand(
      monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter,
      () => {
        executeCodeRef.current(allTestCases.length > 0 ? 'tests' : 'stdin');
      }
    );

    // Ctrl/Cmd + S -> Save indicator
    ed.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      saveCode(problem.id, language, ed.getValue());
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 1500);
    });
  };

  const embedUrl = getYouTubeEmbedUrl(problem.yt);

  return (
    <div
      ref={containerRef}
      className="h-[calc(100vh-3.25rem)] p-2 gap-2 flex flex-col sm:flex-row overflow-hidden"
    >
      {/* LEFT PANE: Floating Problem Card */}
      {!isEditorMaximized && (
        <div
          className="studio-panel rounded-xl overflow-hidden w-full sm:w-[var(--left-w)] h-1/2 sm:h-full flex flex-col min-w-0 shrink-0"
          ref={(el) => {
            if (el) el.style.setProperty('--left-w', `${leftWidthPct}%`);
          }}
        >
        {/* Left Tabs (Borderless with 2px glowing underline) */}
        <div className="h-11 px-3 border-b border-white/[0.06] flex items-center justify-between gap-2 bg-white/[0.015] shrink-0">
          <div className="flex items-center gap-1 h-full overflow-x-auto">
            {(
              [
                { id: 'description', label: 'Description', icon: BookOpen },
                { id: 'video', label: 'Video & Links', icon: Youtube },
                { id: 'hints', label: 'Hints & Approach', icon: Lightbulb },
                { id: 'notes', label: 'Notes', icon: StickyNote },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = leftTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setLeftTab(tab.id)}
                  className={`relative h-full inline-flex items-center gap-1.5 px-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#F1F3F5]'
                      : 'text-zinc-500 hover:text-zinc-200'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#f97316]' : ''}`} />
                  <span>{tab.label}</span>
                  {active && (
                    <span className="absolute bottom-0 left-1.5 right-1.5 h-[2px] rounded-full bg-[#f97316] tab-glow" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => onToggleStarred(problem.id)}
              title="Bookmark problem"
              className={`p-1.5 rounded-md cursor-pointer transition-colors ${
                isStarred ? 'text-amber-400 bg-amber-500/10' : 'text-zinc-500 hover:text-amber-400 hover:bg-white/[0.04]'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${isStarred ? 'fill-amber-400' : ''}`} />
            </button>
            <button
              onClick={() => onToggleSolved(problem.id)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer border transition-colors ${
                isSolved
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                  : 'bg-white/[0.04] text-zinc-300 border-white/[0.08] hover:border-emerald-500/35'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isSolved ? 'Solved' : 'Mark Solved'}</span>
            </button>
          </div>
        </div>

        {/* Left Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {leftTab === 'description' && (
            <>
              {/* Title & Clean Metadata */}
              <div className="space-y-2.5">
                <div className="tabular-mono text-[11px] font-medium text-zinc-500">
                  STEP {problem.step} · {stepName} / {problem.sub}
                </div>
                <h1 className="text-xl font-bold text-[#F1F3F5] leading-snug">{problem.title}</h1>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs">
                  <span
                    className={`tabular-mono text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${
                      problem.diff === 'Easy'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                        : problem.diff === 'Medium'
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/25'
                        : problem.diff === 'Hard'
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/25'
                        : 'bg-white/[0.04] text-zinc-400 border-white/[0.08]'
                    }`}
                  >
                    {problem.diff || 'Learning'}
                  </span>
                  {[
                    problem.dur,
                    ...problem.patterns,
                    ...problem.tags,
                  ]
                    .filter(Boolean)
                    .map((meta, i) => (
                      <React.Fragment key={`${meta}-${i}`}>
                        <span className="text-zinc-600">·</span>
                        <span className="text-zinc-400">{meta}</span>
                      </React.Fragment>
                    ))}
                </div>
              </div>

              {/* Problem Statement */}
              <div className="space-y-3 pt-1">
                {renderRichText(detail.description)}
              </div>

              {/* Input / Output format */}
              {(detail.inputFormat || detail.outputFormat) && (
                <div className="rounded-xl border border-[#363A40] bg-[#22252A]/60 p-3.5 space-y-2 text-xs">
                  {detail.inputFormat && (
                    <div className="leading-6 text-zinc-300">
                      <span className="font-semibold text-[#F1F3F5] mr-1.5">Input:</span>
                      {renderInlineMarkdown(detail.inputFormat)}
                    </div>
                  )}
                  {detail.outputFormat && (
                    <div className="leading-6 text-zinc-300">
                      <span className="font-semibold text-[#F1F3F5] mr-1.5">Output:</span>
                      {renderInlineMarkdown(detail.outputFormat)}
                    </div>
                  )}
                </div>
              )}

              {/* Examples */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Examples</h3>
                {detail.examples.map((ex, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-zinc-800 bg-[#171717] p-3.5 space-y-2 text-xs font-mono"
                  >
                    <div className="flex items-center justify-between font-sans">
                      <span className="font-semibold text-zinc-300">Example {idx + 1}:</span>
                      {ex.input && !ex.input.startsWith('Sample input') && (
                        <button
                          onClick={() => {
                            setStdinText(ex.input);
                            setIsConsoleCollapsed(false);
                            setConsoleTab('stdin');
                          }}
                          className="text-[11px] font-medium text-[#FF7A1A] hover:text-[#FFA94D] cursor-pointer"
                          title="Copy this input to Custom Stdin"
                        >
                          Use as Stdin →
                        </button>
                      )}
                    </div>
                    <div>
                      <span className="text-zinc-500">Input: </span>
                      <pre className="mt-1 p-2 rounded bg-zinc-950 text-zinc-200 overflow-x-auto">{ex.input}</pre>
                    </div>
                    <div>
                      <span className="text-zinc-500">Output: </span>
                      <pre className="mt-1 p-2 rounded bg-zinc-950 text-emerald-300 overflow-x-auto">{ex.output}</pre>
                    </div>
                    {ex.explanation && (
                      <div className="font-sans text-zinc-400 pt-1">
                        <span className="font-semibold text-zinc-300">Explanation: </span>
                        {ex.explanation}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Constraints */}
              {detail.constraints.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Constraints</h3>
                  <ul className="list-disc list-inside space-y-1 text-xs text-zinc-300 font-mono bg-zinc-900/40 border border-zinc-800/70 rounded-xl p-3.5">
                    {detail.constraints.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Quick External Resources */}
              <div className="pt-2 border-t border-zinc-800/80">
                <div className="text-xs font-semibold text-zinc-400 mb-2.5">External Practice & Reference Links</div>
                <div className="flex flex-wrap gap-2">
                  {problem.article && (
                    <a
                      href={problem.article}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-500/10 border border-orange-500/30 text-orange-400 hover:bg-orange-500/20 text-xs font-medium"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>TUF Article</span>
                    </a>
                  )}
                  {problem.tuf && (
                    <a
                      href={problem.tuf}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 hover:border-orange-500/50 text-xs font-medium"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>TUF Page</span>
                    </a>
                  )}
                  {problem.lc && (
                    <a
                      href={problem.lc}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 hover:bg-amber-500/20 text-xs font-medium"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>LeetCode</span>
                    </a>
                  )}
                  {problem.gfg && (
                    <a
                      href={problem.gfg}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 text-xs font-medium"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>GeeksforGeeks</span>
                    </a>
                  )}
                </div>
              </div>
            </>
          )}

          {leftTab === 'video' && (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-white">Striver's Video Explanation & Editorial</h2>
              {embedUrl ? (
                <div className="aspect-video w-full rounded-xl overflow-hidden border border-zinc-800 bg-black">
                  <iframe
                    src={embedUrl}
                    title={problem.title}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 text-center text-sm text-zinc-400">
                  No YouTube video link is attached to this item in the sheet.
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {problem.yt && (
                  <a
                    href={problem.yt}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-medium hover:bg-red-500/25"
                  >
                    <Youtube className="w-4 h-4" />
                    <span>Open on YouTube</span>
                  </a>
                )}
                {problem.article && (
                  <a
                    href={problem.article}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-orange-500/15 border border-orange-500/30 text-orange-400 text-xs font-medium hover:bg-orange-500/25"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Read Full TUF Editorial</span>
                  </a>
                )}
              </div>
            </div>
          )}

          {leftTab === 'hints' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white">Hints & Complexity</h2>
                {detail.hints && revealedHints < detail.hints.length && (
                  <button
                    onClick={() => setRevealedHints((h) => h + 1)}
                    className="px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-xs font-semibold text-white cursor-pointer"
                  >
                    Reveal Hint ({revealedHints}/{detail.hints.length})
                  </button>
                )}
              </div>

              {detail.hints && detail.hints.length > 0 ? (
                <div className="space-y-2.5">
                  {detail.hints.slice(0, revealedHints).map((hint, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3.5 text-sm text-zinc-200"
                    >
                      <span className="font-semibold text-amber-400 mr-2">Hint {i + 1}:</span>
                      {hint}
                    </div>
                  ))}
                  {revealedHints === 0 && (
                    <p className="text-xs text-zinc-500">
                      Click "Reveal Hint" if you get stuck. Try solving it on your own first!
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-zinc-400">No hints available for this problem.</p>
              )}

              {detail.approach && (
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-orange-400">Approach</div>
                  <p className="text-sm text-zinc-300">{detail.approach}</p>
                </div>
              )}

              {(detail.timeComplexity || detail.spaceComplexity) && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3">
                    <div className="text-[11px] text-zinc-500">Expected Time</div>
                    <div className="text-sm font-mono font-semibold text-emerald-400 mt-0.5">
                      {detail.timeComplexity || '—'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3">
                    <div className="text-[11px] text-zinc-500">Expected Space</div>
                    <div className="text-sm font-mono font-semibold text-sky-400 mt-0.5">
                      {detail.spaceComplexity || '—'}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {leftTab === 'notes' && (
            <div className="h-full flex flex-col space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white">Personal Revision Notes</h2>
                <span className="text-[11px] text-zinc-500">Auto-saved locally</span>
              </div>
              <textarea
                value={notes}
                onChange={(e) => handleNotesChange(e.target.value)}
                placeholder="Write your intuition, edge cases, time/space complexity, or mistakes to remember..."
                className="flex-1 min-h-[260px] w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-orange-500/60 resize-none font-mono"
              />
            </div>
          )}
        </div>
      </div>
      )}

      {/* DRAGGABLE SPLITTER */}
      {!isEditorMaximized && (
        <div
          onMouseDown={() => {
            isDraggingRef.current = true;
            document.body.style.cursor = 'col-resize';
            document.body.style.userSelect = 'none';
          }}
          className="hidden sm:flex w-1 rounded-full hover:bg-[#f97316]/60 cursor-col-resize items-center justify-center transition-colors shrink-0"
          title="Drag to resize panels"
        >
          <GripVertical className="w-3 h-3 text-zinc-700" />
        </div>
      )}

      {/* RIGHT COLUMN: Floating Code Editor Card + Floating Console Card */}
      <div className="flex-1 h-1/2 sm:h-full flex flex-col gap-2 min-w-0">
        {/* Code Editor Card */}
        <div className="studio-panel rounded-xl overflow-hidden flex-1 flex flex-col min-h-0">
        {/* Single non-wrapping 44px Editor Toolbar */}
        <div className="h-11 px-3 border-b border-white/[0.06] bg-white/[0.015] flex items-center justify-between gap-2 shrink-0 flex-nowrap">
          <div className="flex items-center gap-1.5 shrink-0 flex-nowrap">
            <select
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value as Language)}
              className="bg-[#08090b] border border-white/[0.1] rounded-md px-2 py-1 text-xs font-medium text-[#F1F3F5] focus:outline-none focus:border-[#f97316] cursor-pointer"
            >
              {(Object.keys(LANGUAGE_LABELS) as Language[]).map((lang) => {
                const available = runtimes ? runtimes[lang] : true;
                return (
                  <option key={lang} value={lang}>
                    {LANGUAGE_LABELS[lang]} {runtimes && !available ? '(Not installed)' : ''}
                  </option>
                );
              })}
            </select>

            {/* Snippets Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowSnippets((v) => !v)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-white/[0.08] bg-white/[0.03] hover:border-[#f97316]/50 text-xs font-medium text-zinc-300 hover:text-[#fb923c] cursor-pointer transition-colors whitespace-nowrap"
                title="Insert DSA code template"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#f97316]" />
                <span className="hidden md:inline">Snippets</span>
              </button>
              {showSnippets && (
                <div className="absolute left-0 top-full mt-1.5 w-64 rounded-xl border border-white/[0.1] bg-[#14171c] shadow-2xl z-50 p-1.5 space-y-1">
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    Insert {LANGUAGE_LABELS[language]} Snippet
                  </div>
                  {DSA_SNIPPETS.map((snip) => {
                    const text = snip.code[language];
                    if (!text) return null;
                    return (
                      <button
                        key={snip.label}
                        onClick={() => handleInsertSnippet(text)}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
                      >
                        <div className="text-xs font-medium text-zinc-200">{snip.label}</div>
                        <div className="text-[11px] text-zinc-500">{snip.description}</div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Interview Timer */}
            <button
              onClick={() => setTimerRunning((r) => !r)}
              onDoubleClick={() => {
                setTimerRunning(false);
                setTimerSeconds(0);
              }}
              title="Click to start/pause timer · Double-click to reset"
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-mono cursor-pointer transition-colors ${
                timerRunning
                  ? 'border-[#FF6B00]/50 bg-[#FF6B00]/10 text-[#FFA94D]'
                  : 'border-[#363A40] bg-[#16181A] text-zinc-400 hover:text-[#F1F3F5]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{formatTimer(timerSeconds)}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Reset */}
            <button
              onClick={handleResetCode}
              title="Reset to starter code"
              className="p-1.5 rounded-md text-zinc-400 hover:text-[#F1F3F5] hover:bg-[#22252A] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            {/* Editor Settings Popover */}
            <div className="relative">
              <button
                onClick={() => setShowSettings((v) => !v)}
                title="Editor Settings (Theme, Font, Tab, Format, Copy)"
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  showSettings
                    ? 'bg-[#22252A] text-[#FF7A1A]'
                    : 'text-zinc-400 hover:text-[#F1F3F5] hover:bg-[#22252A]'
                }`}
              >
                <Settings2 className="w-3.5 h-3.5" />
              </button>

              {showSettings && (
                <div className="absolute right-0 top-full mt-1.5 w-60 rounded-xl border border-[#363A40] bg-[#22252A] shadow-2xl z-50 p-3 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-400">Theme</span>
                    <select
                      value={editorTheme}
                      onChange={(e) => setEditorTheme(e.target.value as typeof editorTheme)}
                      className="bg-[#16181A] border border-[#363A40] rounded px-2 py-1 text-[11px] text-[#F1F3F5] focus:outline-none focus:border-[#FF6B00] cursor-pointer"
                    >
                      <option value="charcoal-orange">Charcoal Orange</option>
                      <option value="vs-dark">VS Dark</option>
                      <option value="monokai">Monokai</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-zinc-400">Font Size</span>
                    <div className="flex items-center gap-1.5 bg-[#16181A] border border-[#363A40] rounded px-1.5 py-0.5">
                      <button
                        onClick={() => setFontSize((s) => Math.max(11, s - 1))}
                        className="px-1 text-zinc-300 hover:text-white cursor-pointer"
                      >
                        -
                      </button>
                      <span className="text-[11px] font-mono text-[#F1F3F5]">{fontSize}px</span>
                      <button
                        onClick={() => setFontSize((s) => Math.min(22, s + 1))}
                        className="px-1 text-zinc-300 hover:text-white cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-zinc-400">Tab Size</span>
                    <button
                      onClick={() => setTabSize((t) => (t === 4 ? 2 : 4))}
                      className="px-2 py-0.5 rounded bg-[#16181A] border border-[#363A40] font-mono text-[11px] text-[#F1F3F5] cursor-pointer"
                    >
                      {tabSize} spaces
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-zinc-400">Word Wrap</span>
                    <button
                      onClick={() => setWordWrap((w) => (w === 'off' ? 'on' : 'off'))}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] cursor-pointer ${
                        wordWrap === 'on'
                          ? 'bg-[#FF6B00]/15 border-[#FF6B00]/40 text-[#FFA94D]'
                          : 'bg-[#16181A] border-[#363A40] text-zinc-400'
                      }`}
                    >
                      <WrapText className="w-3 h-3" />
                      <span>{wordWrap === 'on' ? 'On' : 'Off'}</span>
                    </button>
                  </div>

                  <div className="pt-2 border-t border-[#363A40] flex items-center gap-2">
                    <button
                      onClick={() => {
                        handleFormatCode();
                        setShowSettings(false);
                      }}
                      className="flex-1 py-1.5 rounded-md bg-[#16181A] hover:bg-[#2B2F36] border border-[#363A40] text-[#F1F3F5] font-medium cursor-pointer"
                    >
                      Format
                    </button>
                    <button
                      onClick={() => {
                        handleCopyCode();
                        setShowSettings(false);
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-md bg-[#16181A] hover:bg-[#2B2F36] border border-[#363A40] text-[#F1F3F5] font-medium cursor-pointer"
                    >
                      {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => executeCode('stdin')}
              disabled={isRunning}
              title="Run with Custom Stdin (Ctrl + Enter)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.09] text-xs font-medium text-[#F1F3F5] disabled:opacity-50 cursor-pointer transition-colors whitespace-nowrap"
            >
              {isRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 text-emerald-400" />}
              <span>Run</span>
            </button>

            <button
              onClick={() => executeCode(allTestCases.length > 0 ? 'tests' : 'stdin')}
              disabled={isRunning}
              title="Run All Test Cases / Submit (Ctrl + Shift + Enter)"
              className="btn-submit-primary inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold text-[#08090b] disabled:opacity-50 cursor-pointer transition-all whitespace-nowrap"
            >
              {isRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span className="tabular-mono font-sans">{allTestCases.length > 0 ? `Submit (${allTestCases.length})` : 'Submit'}</span>
            </button>

            <button
              onClick={() => setIsEditorMaximized((v) => !v)}
              title={isEditorMaximized ? 'Restore Split View' : 'Maximize Editor'}
              className="hidden sm:inline-flex p-1.5 rounded-md text-zinc-400 hover:text-[#F1F3F5] hover:bg-white/[0.05] cursor-pointer"
            >
              {isEditorMaximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Monaco Editor */}
        <div className="flex-1 min-h-0">
          <Editor
            height="100%"
            language={MONACO_LANG[language]}
            value={code}
            onChange={handleCodeChange}
            beforeMount={handleBeforeMount}
            onMount={handleEditorDidMount}
            theme={editorTheme}
            options={{
              fontSize,
              fontFamily: "'JetBrains Mono', Consolas, monospace",
              fontLigatures: true,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              automaticLayout: true,
              tabSize,
              insertSpaces: true,
              wordWrap,
              padding: { top: 12, bottom: 12 },
              smoothScrolling: true,
              cursorBlinking: 'smooth',
              cursorSmoothCaretAnimation: 'on',
              bracketPairColorization: { enabled: true },
              guides: { bracketPairs: true, indentation: true },
              autoClosingBrackets: 'always',
              autoClosingQuotes: 'always',
              suggestOnTriggerCharacters: true,
              quickSuggestions: { other: true, comments: false, strings: true },
              parameterHints: { enabled: true },
              formatOnPaste: true,
              mouseWheelZoom: true,
              renderLineHighlight: 'all',
            }}
          />
        </div>

        {/* VS Code-style Status Bar */}
        <div className="h-6 px-3 border-t border-white/[0.06] bg-white/[0.015] flex items-center justify-between text-[11px] text-zinc-500 shrink-0 select-none tabular-mono">
          <div className="flex items-center gap-3">
            <span>
              Ln {cursorPos.line}, Col {cursorPos.col}
            </span>
            <span className="hidden sm:inline">Spaces: {tabSize}</span>
            <span className="hidden sm:inline font-sans">{LANGUAGE_LABELS[language]}</span>
            {savedToast ? (
              <span className="text-emerald-400 font-medium font-sans">Saved!</span>
            ) : (
              <span className="hidden md:inline text-zinc-600 font-sans">Auto-saved</span>
            )}
          </div>
          <div className="flex items-center gap-3 text-[10px] text-zinc-500 font-sans">
            <span className="hidden sm:inline">
              <kbd className="px-1 py-0.5 rounded bg-white/[0.05] text-zinc-300 tabular-mono">Ctrl+Enter</kbd> Run
            </span>
            <span>
              <kbd className="px-1 py-0.5 rounded bg-white/[0.05] text-zinc-300 tabular-mono">Ctrl+Shift+Enter</kbd> Submit
            </span>
          </div>
        </div>
        </div>

        {/* Draggable Console Resize Handle */}
        <div
          onMouseDown={() => {
            isDraggingConsoleRef.current = true;
            document.body.style.cursor = 'row-resize';
            document.body.style.userSelect = 'none';
          }}
          className="h-1 rounded-full hover:bg-[#f97316]/60 cursor-row-resize transition-colors shrink-0 -my-1"
          title="Drag to resize console"
        />

        {/* Floating Console / Test Cases Card */}
        <div
          style={{ height: isConsoleCollapsed ? 42 : consoleHeight }}
          className="studio-panel rounded-xl overflow-hidden flex flex-col shrink-0 transition-[height] duration-75"
        >
          <div className="h-10.5 px-3 border-b border-white/[0.06] flex items-center justify-between bg-white/[0.015] shrink-0">
            <div className="flex items-center gap-1 h-full">
              <button
                onClick={() => setConsoleTab('tests')}
                className={`relative h-full inline-flex items-center gap-1.5 px-2.5 text-xs font-medium cursor-pointer transition-colors ${
                  consoleTab === 'tests' ? 'text-[#F1F3F5]' : 'text-zinc-500 hover:text-zinc-200'
                }`}
              >
                <FlaskConical className={`w-3.5 h-3.5 ${consoleTab === 'tests' ? 'text-[#f97316]' : ''}`} />
                <span>Test Cases</span>
                <span className="tabular-mono text-[11px] text-zinc-400">({allTestCases.length})</span>
                {consoleTab === 'tests' && (
                  <span className="absolute bottom-0 left-1.5 right-1.5 h-[2px] rounded-full bg-[#f97316] tab-glow" />
                )}
              </button>
              <button
                onClick={() => setConsoleTab('stdin')}
                className={`relative h-full inline-flex items-center gap-1.5 px-2.5 text-xs font-medium cursor-pointer transition-colors ${
                  consoleTab === 'stdin' ? 'text-[#F1F3F5]' : 'text-zinc-500 hover:text-zinc-200'
                }`}
              >
                <Terminal className={`w-3.5 h-3.5 ${consoleTab === 'stdin' ? 'text-[#f97316]' : ''}`} />
                <span>Custom Stdin</span>
                {consoleTab === 'stdin' && (
                  <span className="absolute bottom-0 left-1.5 right-1.5 h-[2px] rounded-full bg-[#f97316] tab-glow" />
                )}
              </button>
              <button
                onClick={() => setConsoleTab('output')}
                className={`relative h-full inline-flex items-center gap-1.5 px-2.5 text-xs font-medium cursor-pointer transition-colors ${
                  consoleTab === 'output' ? 'text-[#F1F3F5]' : 'text-zinc-500 hover:text-zinc-200'
                }`}
              >
                <span>Output</span>
                {runResult && (
                  <span
                    className={`w-2 h-2 rounded-full ${
                      runResult.ok &&
                      (runResult.mode === 'stdin' || runResult.passedCount === runResult.totalCount)
                        ? 'bg-emerald-500'
                        : 'bg-rose-500'
                    }`}
                  />
                )}
                {consoleTab === 'output' && (
                  <span className="absolute bottom-0 left-1.5 right-1.5 h-[2px] rounded-full bg-[#f97316] tab-glow" />
                )}
              </button>
            </div>

            <div className="flex items-center gap-2">
              {consoleTab === 'tests' && (
                <button
                  onClick={() => {
                    setIsConsoleCollapsed(false);
                    setShowAddTest((v) => !v);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-orange-400 hover:text-orange-300 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Test Case</span>
                </button>
              )}
              <button
                onClick={() => setIsConsoleCollapsed((v) => !v)}
                title={isConsoleCollapsed ? 'Expand console' : 'Collapse console'}
                className="p-1 rounded text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
              >
                {isConsoleCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {!isConsoleCollapsed && (
          <div className="flex-1 overflow-y-auto p-3 text-xs">
            {consoleTab === 'tests' && (
              <div className="space-y-2.5">
                {showAddTest && (
                  <div className="rounded-lg border border-orange-500/30 bg-zinc-900 p-2.5 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] text-zinc-400 mb-1">Input (stdin)</label>
                        <textarea
                          rows={2}
                          value={newTestInput}
                          onChange={(e) => setNewTestInput(e.target.value)}
                          className="w-full rounded bg-zinc-950 border border-zinc-800 p-1.5 font-mono text-zinc-200 focus:outline-none focus:border-orange-500"
                          placeholder="e.g. 5 3"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-zinc-400 mb-1">Expected Output</label>
                        <textarea
                          rows={2}
                          value={newTestExpected}
                          onChange={(e) => setNewTestExpected(e.target.value)}
                          className="w-full rounded bg-zinc-950 border border-zinc-800 p-1.5 font-mono text-emerald-300 focus:outline-none focus:border-orange-500"
                          placeholder="e.g. 8"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setShowAddTest(false)}
                        className="px-2.5 py-1 rounded bg-zinc-800 text-zinc-300 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleAddCustomTest}
                        className="px-2.5 py-1 rounded bg-orange-600 text-white font-semibold cursor-pointer"
                      >
                        Save Test
                      </button>
                    </div>
                  </div>
                )}

                {allTestCases.length === 0 ? (
                  <div className="text-zinc-500 py-4 text-center">
                    No pre-configured test cases for this problem yet. Click <strong>Add Test Case</strong> above or
                    use the <strong>Custom Stdin</strong> tab to test your code!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {allTestCases.map((tc, idx) => {
                      const isCustom = tc.id.startsWith('custom-');
                      return (
                        <div
                          key={tc.id}
                          className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-2.5 font-mono space-y-1 relative"
                        >
                          <div className="flex items-center justify-between font-sans">
                            <span className="text-[11px] font-semibold text-zinc-400">
                              Case {idx + 1} {isCustom ? '(Custom)' : ''}
                            </span>
                            {isCustom && (
                              <button
                                onClick={() => handleDeleteCustomTest(tc.id)}
                                className="text-zinc-500 hover:text-rose-400 cursor-pointer"
                                title="Delete custom test"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <div className="text-zinc-300 truncate">
                            <span className="text-zinc-500">In: </span>
                            {tc.input.replace(/\n/g, ' ↵ ')}
                          </div>
                          <div className="text-emerald-400 truncate">
                            <span className="text-zinc-500">Exp: </span>
                            {tc.expectedOutput.replace(/\n/g, ' ↵ ')}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {consoleTab === 'stdin' && (
              <div className="h-full flex flex-col space-y-1.5">
                <div className="text-[11px] text-zinc-400">
                  Enter custom standard input (stdin) and click <strong>Run Stdin</strong>:
                </div>
                <textarea
                  value={stdinText}
                  onChange={(e) => setStdinText(e.target.value)}
                  placeholder="Enter input here..."
                  className="flex-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 p-2.5 font-mono text-zinc-200 focus:outline-none focus:border-orange-500 resize-none"
                />
              </div>
            )}

            {consoleTab === 'output' && (
              <div className="space-y-2.5">
                {isRunning && (
                  <div className="flex items-center gap-2 text-zinc-400 py-4">
                    <Loader2 className="w-4 h-4 animate-spin text-orange-500" />
                    <span>Running code...</span>
                  </div>
                )}

                {!isRunning && !runResult && (
                  <div className="text-zinc-500 py-4 text-center">
                    Click <strong>Run Stdin</strong> or <strong>Run Tests</strong> to see execution output.
                  </div>
                )}

                {!isRunning && runResult && runResult.error && (
                  <div className="rounded-lg border border-rose-500/35 bg-rose-950/20 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-bold text-rose-400 text-xs">
                        <XCircle className="w-4 h-4" />
                        <span>{runResult.errorTitle || 'Error'}</span>
                      </span>
                      {runResult.errorLine && (
                        <button
                          onClick={() => {
                            const ed = editorRef.current;
                            if (ed && runResult.errorLine) {
                              ed.revealLineInCenter(runResult.errorLine);
                              ed.setPosition({ lineNumber: runResult.errorLine, column: 1 });
                              ed.focus();
                            }
                          }}
                          className="px-2 py-0.5 rounded bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/30 text-rose-300 text-[11px] font-mono cursor-pointer"
                          title="Jump to error line in editor"
                        >
                          Jump to Line {runResult.errorLine}
                        </button>
                      )}
                    </div>
                    {runResult.errorHint && (
                      <div className="rounded-md bg-[#FFA94D]/10 border border-[#FFA94D]/25 px-2.5 py-2 text-xs text-[#FFA94D]">
                        <span className="font-semibold">Why this happened: </span>
                        {runResult.errorHint}
                      </div>
                    )}
                    <pre className="text-rose-200/90 font-mono text-[11px] whitespace-pre-wrap overflow-x-auto bg-[#16181A]/70 rounded p-2 border border-rose-500/20">
                      {runResult.error}
                    </pre>
                  </div>
                )}

                {!isRunning && runResult && runResult.mode === 'stdin' && !runResult.error && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 text-[11px]">
                      <span className="text-emerald-400 font-semibold">Executed successfully</span>
                      {runResult.timeMs !== undefined && (
                        <span className="text-zinc-500">{runResult.timeMs} ms</span>
                      )}
                    </div>
                    <pre className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-zinc-100 font-mono whitespace-pre-wrap overflow-x-auto">
                      {runResult.stdout || '(no output)'}
                    </pre>
                  </div>
                )}

                {!isRunning && runResult && runResult.mode === 'tests' && runResult.results && (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      {runResult.passedCount === runResult.totalCount ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-400 font-bold text-sm">
                          <CheckCircle2 className="w-4 h-4" />
                          Accepted! ({runResult.passedCount}/{runResult.totalCount} test cases passed)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-rose-400 font-bold text-sm">
                          <XCircle className="w-4 h-4" />
                          Wrong Answer ({runResult.passedCount}/{runResult.totalCount} passed)
                        </span>
                      )}
                    </div>

                    <div className="space-y-2">
                      {runResult.results.map((r, i) => (
                        <div
                          key={r.id}
                          className={`rounded-lg border p-2.5 font-mono space-y-1 ${
                            r.passed
                              ? 'border-emerald-500/25 bg-emerald-950/15'
                              : 'border-rose-500/30 bg-rose-950/15'
                          }`}
                        >
                          <div className="flex items-center justify-between font-sans">
                            <span
                              className={`font-semibold ${
                                r.passed ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              Test Case {i + 1}: {r.passed ? 'Passed' : 'Failed'}
                            </span>
                            <span className="text-[11px] text-zinc-500">{r.timeMs} ms</span>
                          </div>
                          {!r.passed && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                              <div>
                                <span className="text-zinc-500">Expected:</span>
                                <pre className="p-1.5 rounded bg-zinc-950 text-emerald-300 overflow-x-auto">
                                  {r.expectedOutput}
                                </pre>
                              </div>
                              <div>
                                <span className="text-zinc-500">Actual:</span>
                                <pre className="p-1.5 rounded bg-zinc-950 text-rose-300 overflow-x-auto">
                                  {r.error ? r.error : r.actualOutput || '(empty)'}
                                </pre>
                                {r.errorHint && (
                                  <div className="mt-1.5 font-sans text-[11px] text-[#FFA94D] bg-[#FFA94D]/10 border border-[#FFA94D]/25 rounded px-2 py-1">
                                    {r.errorHint}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          )}
        </div>
      </div>
    </div>
  );
};
