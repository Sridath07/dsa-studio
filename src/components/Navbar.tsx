import React, { useState } from 'react';
import {
  ArrowLeft,
  TerminalSquare,
  Shuffle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Pencil,
  Check,
} from 'lucide-react';
import { SheetItem } from '../types';
import { StudioPrefs } from '../utils/storage';

interface NavbarProps {
  totalItems: number;
  solvedCount: number;
  selectedProblem: SheetItem | null;
  studioPrefs: StudioPrefs;
  onUpdateStudioPrefs: (next: StudioPrefs) => void;
  onBackToSheet: () => void;
  onPickRandom: () => void;
  onPrevProblem?: () => void;
  onNextProblem?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  totalItems,
  solvedCount,
  selectedProblem,
  studioPrefs,
  onUpdateStudioPrefs,
  onBackToSheet,
  onPickRandom,
  onPrevProblem,
  onNextProblem,
  hasPrev,
  hasNext,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(studioPrefs.studioName);

  const pct = totalItems > 0 ? Math.round((solvedCount / totalItems) * 100) : 0;

  const commitName = () => {
    const trimmed = draftName.trim() || 'My DSA Studio';
    onUpdateStudioPrefs({ ...studioPrefs, studioName: trimmed });
    setDraftName(trimmed);
    setEditingName(false);
  };

  return (
    <header className="sticky top-0 z-40 h-13 border-b border-white/[0.07] bg-[#08090b]/85 backdrop-blur-xl px-4 flex items-center justify-between gap-4">
      {/* Left: Back (in problem) + Brand */}
      <div className="flex items-center gap-2.5 min-w-0 shrink-0">
        {selectedProblem && (
          <button
            onClick={onBackToSheet}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:border-[#f97316]/50 hover:text-[#fb923c] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Roadmap</span>
          </button>
        )}

        <div className="flex items-center gap-2">
          <button
            onClick={onBackToSheet}
            className="w-7 h-7 rounded-lg bg-gradient-to-b from-[#fb923c] to-[#ea580c] flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] cursor-pointer shrink-0"
            title="Back to Roadmap"
          >
            <TerminalSquare className="w-4 h-4 text-[#08090b]" />
          </button>

          {!selectedProblem && (
            editingName ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  commitName();
                }}
                className="flex items-center gap-1"
              >
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  onBlur={commitName}
                  autoFocus
                  maxLength={28}
                  className="bg-[#101216] border border-[#f97316]/70 rounded-md px-2 py-0.5 text-sm font-semibold text-white focus:outline-none w-40"
                />
                <button
                  type="submit"
                  className="p-1 rounded text-emerald-400 hover:bg-white/[0.05] cursor-pointer"
                  title="Save workspace name"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-1 group">
                <button
                  onClick={onBackToSheet}
                  className="font-semibold text-sm tracking-tight text-[#F1F3F5] hover:text-[#fb923c] transition-colors cursor-pointer"
                >
                  {studioPrefs.studioName}
                </button>
                <button
                  onClick={() => {
                    setDraftName(studioPrefs.studioName);
                    setEditingName(true);
                  }}
                  title="Rename your workspace"
                  className="p-1 rounded text-zinc-600 opacity-0 group-hover:opacity-100 hover:text-[#fb923c] hover:bg-white/[0.05] transition-all cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                </button>
              </div>
            )
          )}
        </div>
      </div>

      {/* Center: Focus-mode Problem Switcher */}
      {selectedProblem && (
        <div className="hidden md:flex items-center justify-center gap-1.5 min-w-0 flex-1">
          <div className="inline-flex items-center gap-1 rounded-lg border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5 max-w-md">
            <button
              onClick={onPrevProblem}
              disabled={!hasPrev}
              title="Previous Problem"
              className="p-1 rounded text-zinc-400 hover:text-white hover:bg-white/[0.06] disabled:opacity-25 disabled:pointer-events-none cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-medium text-[#F1F3F5] truncate px-1.5">
              {selectedProblem.title}
            </span>
            <button
              onClick={onNextProblem}
              disabled={!hasNext}
              title="Next Problem"
              className="p-1 rounded text-zinc-400 hover:text-white hover:bg-white/[0.06] disabled:opacity-25 disabled:pointer-events-none cursor-pointer transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Right: Stats + Random */}
      <div className="flex items-center gap-2 shrink-0">
        {!selectedProblem && (
          <div
            title={`Solved ${studioPrefs.solvedToday} today (Daily goal: ${studioPrefs.dailyGoal})`}
            className="hidden md:flex items-center gap-1.5 rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 py-1.5 text-xs tabular-mono"
          >
            <Flame className={`w-3.5 h-3.5 ${studioPrefs.streak > 0 ? 'text-[#f97316]' : 'text-zinc-500'}`} />
            <span className="font-semibold text-[#F1F3F5]">{studioPrefs.streak}d</span>
            <span className="text-white/15">|</span>
            <span className="text-zinc-400">
              <span className="text-[#fb923c] font-semibold">{studioPrefs.solvedToday}/{studioPrefs.dailyGoal}</span>
            </span>
          </div>
        )}

        <div className="hidden sm:flex items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 py-1.5 text-xs tabular-mono">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          <span className="font-semibold text-[#F1F3F5]">
            {solvedCount}<span className="text-zinc-500">/{totalItems}</span>
          </span>
          {!selectedProblem && (
            <div className="w-14 h-1 bg-white/[0.07] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#f97316] to-[#fbbf24] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          )}
        </div>

        <button
          onClick={onPickRandom}
          className="inline-flex items-center gap-1.5 rounded-lg btn-submit-primary px-3 py-1.5 text-xs font-semibold text-[#08090b] transition-all cursor-pointer"
          title="Pick a random unsolved problem"
        >
          <Shuffle className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Random</span>
        </button>
      </div>
    </header>
  );
};
