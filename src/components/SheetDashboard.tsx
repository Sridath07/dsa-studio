import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ChevronDown,
  ChevronRight,
  Search,
  Star,
  Youtube,
  FileText,
  Code2,
  ExternalLink,
  BookOpen,
  ArrowRight,
} from 'lucide-react';
import { Difficulty, SheetData, SheetItem } from '../types';
import { PROBLEM_BANK } from '../data/problems';
import { StudioPrefs } from '../utils/storage';

interface SheetDashboardProps {
  sheet: SheetData;
  solvedIds: Set<number>;
  starredIds: Set<number>;
  studioPrefs: StudioPrefs;
  lastProblem?: SheetItem | null;
  onUpdateStudioPrefs: (next: StudioPrefs) => void;
  onToggleSolved: (id: number) => void;
  onToggleStarred: (id: number) => void;
  onSelectProblem: (item: SheetItem) => void;
}

const DIFF_BADGE: Record<Difficulty, string> = {
  Easy: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  Medium: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  Hard: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  '': 'bg-white/[0.04] text-zinc-400 border-white/[0.08]',
};

export const SheetDashboard: React.FC<SheetDashboardProps> = ({
  sheet,
  solvedIds,
  starredIds,
  studioPrefs,
  lastProblem,
  onUpdateStudioPrefs,
  onToggleSolved,
  onToggleStarred,
  onSelectProblem,
}) => {
  const [search, setSearch] = useState('');
  const [diffFilter, setDiffFilter] = useState<'ALL' | 'Easy' | 'Medium' | 'Hard' | 'Learning'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SOLVED' | 'UNSOLVED' | 'STARRED'>('ALL');
  const [expandedSteps, setExpandedSteps] = useState<Set<number>>(() => new Set([1, 2, 3]));
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Press '/' to focus search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const stats = useMemo(() => {
    const counts = {
      Easy: { total: 0, solved: 0 },
      Medium: { total: 0, solved: 0 },
      Hard: { total: 0, solved: 0 },
      Learning: { total: 0, solved: 0 },
    };
    for (const item of sheet.items) {
      const key = item.diff === '' ? 'Learning' : item.diff;
      counts[key].total++;
      if (solvedIds.has(item.id)) counts[key].solved++;
    }
    return counts;
  }, [sheet.items, solvedIds]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sheet.items.filter((item) => {
      if (q) {
        const hay = `${item.title} ${item.sub} ${item.tags.join(' ')} ${item.patterns.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (diffFilter !== 'ALL') {
        if (diffFilter === 'Learning' && item.diff !== '') return false;
        if (diffFilter !== 'Learning' && item.diff !== diffFilter) return false;
      }
      if (statusFilter === 'SOLVED' && !solvedIds.has(item.id)) return false;
      if (statusFilter === 'UNSOLVED' && solvedIds.has(item.id)) return false;
      if (statusFilter === 'STARRED' && !starredIds.has(item.id)) return false;
      return true;
    });
  }, [sheet.items, search, diffFilter, statusFilter, solvedIds, starredIds]);

  const groupedByStep = useMemo(() => {
    const map = new Map<number, Map<string, SheetItem[]>>();
    for (const item of filteredItems) {
      if (!map.has(item.step)) map.set(item.step, new Map());
      const subMap = map.get(item.step)!;
      const subName = item.sub || 'General';
      if (!subMap.has(subName)) subMap.set(subName, []);
      subMap.get(subName)!.push(item);
    }
    return map;
  }, [filteredItems]);

  const toggleStep = (stepNum: number) => {
    setExpandedSteps((prev) => {
      const next = new Set(prev);
      if (next.has(stepNum)) next.delete(stepNum);
      else next.add(stepNum);
      return next;
    });
  };

  const expandAll = () => {
    setExpandedSteps(new Set(sheet.steps.map((_, i) => i + 1)));
  };

  const collapseAll = () => {
    setExpandedSteps(new Set());
  };

  const totalSolved = solvedIds.size;
  const totalCount = sheet.items.length;
  const overallPct = totalCount > 0 ? Math.round((totalSolved / totalCount) * 100) : 0;

  return (
    <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Compact Overview Card (no duplicate title/total counter) */}
      <div className="studio-panel rounded-xl p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
            <span className="text-zinc-400">
              Easy{' '}
              <strong className="tabular-mono text-emerald-400">
                {stats.Easy.solved}/{stats.Easy.total}
              </strong>
            </span>
            <span className="text-zinc-400">
              Medium{' '}
              <strong className="tabular-mono text-amber-400">
                {stats.Medium.solved}/{stats.Medium.total}
              </strong>
            </span>
            <span className="text-zinc-400">
              Hard{' '}
              <strong className="tabular-mono text-rose-400">
                {stats.Hard.solved}/{stats.Hard.total}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5 text-zinc-400">
              Daily Goal
              <strong className="tabular-mono text-[#fb923c]">
                {studioPrefs.solvedToday}/{studioPrefs.dailyGoal}
              </strong>
              <button
                onClick={() =>
                  onUpdateStudioPrefs({
                    ...studioPrefs,
                    dailyGoal: Math.max(1, studioPrefs.dailyGoal - 1),
                  })
                }
                className="w-5 h-5 rounded bg-white/[0.05] hover:bg-white/[0.1] text-zinc-300 cursor-pointer flex items-center justify-center"
                title="Decrease daily goal"
              >
                -
              </button>
              <button
                onClick={() =>
                  onUpdateStudioPrefs({
                    ...studioPrefs,
                    dailyGoal: Math.min(20, studioPrefs.dailyGoal + 1),
                  })
                }
                className="w-5 h-5 rounded bg-white/[0.05] hover:bg-white/[0.1] text-zinc-300 cursor-pointer flex items-center justify-center"
                title="Increase daily goal"
              >
                +
              </button>
            </span>
          </div>

          {lastProblem && (
            <button
              onClick={() => onSelectProblem(lastProblem)}
              className="group inline-flex items-center justify-between gap-3 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:border-[#f97316]/50 hover:bg-[#f97316]/[0.06] px-3 py-1.5 text-left transition-all cursor-pointer shrink-0 max-w-xs"
            >
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider font-semibold text-[#fb923c]">
                  Resume
                </div>
                <div className="text-xs font-medium text-[#F1F3F5] truncate">
                  {lastProblem.title}
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-[#fb923c] group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>
          )}
        </div>

        <div className="h-1 w-full bg-white/[0.06] rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#f97316] to-[#fbbf24] transition-all duration-500"
            style={{ width: `${overallPct}%` }}
          />
        </div>
      </div>

      {/* Borderless Search & Filter Bar on Canvas */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search problems or topics..."
            className="w-full bg-[#101216] border border-white/[0.08] rounded-lg pl-9 pr-8 py-2 text-xs sm:text-sm text-[#F1F3F5] placeholder:text-zinc-500 focus:outline-none focus:border-[#f97316]/60 transition-colors"
          />
          <kbd className="hidden sm:inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] tabular-mono text-zinc-500 bg-white/[0.04] border border-white/[0.08] rounded absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
            /
          </kbd>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <select
            value={diffFilter}
            onChange={(e) => setDiffFilter(e.target.value as typeof diffFilter)}
            className="bg-[#101216] border border-white/[0.08] rounded-lg px-2.5 py-2 text-xs font-medium text-zinc-300 focus:outline-none focus:border-[#f97316]/60 cursor-pointer"
          >
            <option value="ALL">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
            <option value="Learning">Learning</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="bg-[#101216] border border-white/[0.08] rounded-lg px-2.5 py-2 text-xs font-medium text-zinc-300 focus:outline-none focus:border-[#f97316]/60 cursor-pointer"
          >
            <option value="ALL">All Status</option>
            <option value="UNSOLVED">Unsolved</option>
            <option value="SOLVED">Solved</option>
            <option value="STARRED">Starred</option>
          </select>

          <button
            onClick={expandAll}
            className="px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-400 hover:text-[#F1F3F5] hover:bg-white/[0.04] transition-colors cursor-pointer"
          >
            Expand All
          </button>
          <button
            onClick={collapseAll}
            className="px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-400 hover:text-[#F1F3F5] hover:bg-white/[0.04] transition-colors cursor-pointer"
          >
            Collapse All
          </button>
        </div>
      </div>

      {/* Steps Accordions */}
      <div className="space-y-3">
        {sheet.steps.map((stepName, idx) => {
          const stepNum = idx + 1;
          const subMap = groupedByStep.get(stepNum);
          if (!subMap || subMap.size === 0) return null;

          const stepAllItems = sheet.items.filter((i) => i.step === stepNum);
          const stepSolvedCount = stepAllItems.filter((i) => solvedIds.has(i.id)).length;
          const stepPct = stepAllItems.length > 0 ? Math.round((stepSolvedCount / stepAllItems.length) * 100) : 0;
          const isOpen = expandedSteps.has(stepNum) || search.trim().length > 0;

          return (
            <div
              key={stepNum}
              className="studio-panel rounded-xl overflow-hidden"
            >
              {/* Step Header */}
              <button
                onClick={() => toggleStep(stepNum)}
                className="w-full px-4 py-3 flex items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors cursor-pointer text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {isOpen ? (
                    <ChevronDown className="w-4 h-4 text-[#f97316] shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
                  )}
                  <span className="tabular-mono text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-[#f97316]/10 text-[#fb923c] border border-[#f97316]/25 shrink-0">
                    STEP {stepNum}
                  </span>
                  <h2 className="font-semibold text-sm text-[#F1F3F5] truncate">
                    {stepName}
                  </h2>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="tabular-mono text-xs text-zinc-400">
                    <span className="text-[#F1F3F5] font-semibold">{stepSolvedCount}</span>/{stepAllItems.length}
                  </span>
                  <div className="hidden sm:block w-20 h-1 bg-white/[0.06] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#f97316] transition-all duration-300"
                      style={{ width: `${stepPct}%` }}
                    />
                  </div>
                </div>
              </button>

              {/* Step Body */}
              {isOpen && (
                <div className="border-t border-white/[0.06] divide-y divide-white/[0.05]">
                  {Array.from(subMap.entries()).map(([subName, items]) => (
                    <div key={subName} className="bg-[#0b0c0f]">
                      <div className="px-4 py-2 bg-white/[0.02] border-b border-white/[0.04] flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                          {subName}
                        </span>
                        <span className="tabular-mono text-[11px] text-zinc-500">
                          {items.filter((i) => solvedIds.has(i.id)).length}/{items.length}
                        </span>
                      </div>

                      <div className="divide-y divide-white/[0.04]">
                        {items.map((item) => {
                          const isSolved = solvedIds.has(item.id);
                          const isStarred = starredIds.has(item.id);
                          const hasBuiltInTests = Boolean(PROBLEM_BANK[item.id]?.testCases?.length);

                          return (
                            <div
                              key={item.id}
                              className={`group px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-white/[0.025] transition-colors ${
                                isSolved ? 'bg-emerald-500/[0.03]' : ''
                              }`}
                            >
                              {/* Left: Checkbox + Title */}
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <button
                                  onClick={() => onToggleSolved(item.id)}
                                  title={isSolved ? 'Mark as unsolved' : 'Mark as solved'}
                                  className="shrink-0 text-zinc-600 hover:text-emerald-400 transition-colors cursor-pointer"
                                >
                                  {isSolved ? (
                                    <CheckCircle2 className="w-4.5 h-4.5 text-emerald-400" />
                                  ) : (
                                    <Circle className="w-4.5 h-4.5" />
                                  )}
                                </button>

                                <div className="min-w-0 flex-1 flex items-center gap-2">
                                  <button
                                    onClick={() => onSelectProblem(item)}
                                    className={`text-sm font-medium text-left hover:text-[#fb923c] transition-colors cursor-pointer truncate ${
                                      isSolved ? 'text-zinc-500 line-through decoration-zinc-600' : 'text-[#F1F3F5]'
                                    }`}
                                  >
                                    {item.title}
                                  </button>
                                  {hasBuiltInTests && (
                                    <span
                                      title="Includes built-in automated test cases"
                                      className="w-1.5 h-1.5 rounded-full bg-[#f97316] shrink-0"
                                    />
                                  )}
                                </div>
                              </div>

                              {/* Right: Links, Difficulty, Star, Ghost Action */}
                              <div className="flex items-center gap-2 shrink-0">
                                <div className="hidden md:flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
                                  {item.yt && (
                                    <a
                                      href={item.yt}
                                      target="_blank"
                                      rel="noreferrer"
                                      title="Watch YouTube Solution"
                                      className="p-1.5 rounded-md text-zinc-500 hover:text-red-400 hover:bg-white/[0.05] transition-colors"
                                    >
                                      <Youtube className="w-3.5 h-3.5" />
                                    </a>
                                  )}
                                  {item.article && (
                                    <a
                                      href={item.article}
                                      target="_blank"
                                      rel="noreferrer"
                                      title="Read TUF Article"
                                      className="p-1.5 rounded-md text-zinc-500 hover:text-[#fb923c] hover:bg-white/[0.05] transition-colors"
                                    >
                                      <FileText className="w-3.5 h-3.5" />
                                    </a>
                                  )}
                                  {item.lc && (
                                    <a
                                      href={item.lc}
                                      target="_blank"
                                      rel="noreferrer"
                                      title="Open on LeetCode"
                                      className="p-1.5 rounded-md text-zinc-500 hover:text-amber-400 hover:bg-white/[0.05] transition-colors"
                                    >
                                      <ExternalLink className="w-3.5 h-3.5" />
                                    </a>
                                  )}
                                </div>

                                <span
                                  className={`tabular-mono text-[11px] font-medium px-2 py-0.5 rounded border min-w-[68px] text-center ${
                                    DIFF_BADGE[item.diff]
                                  }`}
                                >
                                  {item.diff || 'Learning'}
                                </span>

                                <button
                                  onClick={() => onToggleStarred(item.id)}
                                  title={isStarred ? 'Remove bookmark' : 'Bookmark problem'}
                                  className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                                    isStarred
                                      ? 'text-amber-400 bg-amber-500/10'
                                      : 'text-zinc-600 hover:text-amber-400 hover:bg-white/[0.05]'
                                  }`}
                                >
                                  <Star className={`w-3.5 h-3.5 ${isStarred ? 'fill-amber-400' : ''}`} />
                                </button>

                                <button
                                  onClick={() => onSelectProblem(item)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-transparent bg-transparent text-zinc-400 group-hover:border-[#f97316]/35 group-hover:bg-[#f97316]/10 group-hover:text-[#fb923c] px-2.5 py-1 text-xs font-medium transition-all cursor-pointer"
                                >
                                  {item.kind === 'learning' ? (
                                    <BookOpen className="w-3.5 h-3.5" />
                                  ) : (
                                    <Code2 className="w-3.5 h-3.5" />
                                  )}
                                  <span className="hidden sm:inline">
                                    {item.kind === 'learning' ? 'Study' : 'Solve'}
                                  </span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {groupedByStep.size === 0 && (
          <div className="studio-panel rounded-xl p-12 text-center">
            <p className="text-zinc-400 text-sm">No problems match your current search or filters.</p>
          </div>
        )}
      </div>
    </div>
  );
};
