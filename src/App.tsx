import React, { Suspense, lazy, useMemo, useState } from 'react';
import rawSheet from './data/sheet.json';
import { SheetData, SheetItem } from './types';
import { Navbar } from './components/Navbar';
import { SheetDashboard } from './components/SheetDashboard';

const ProblemWorkspace = lazy(() =>
  import('./components/ProblemWorkspace').then((m) => ({ default: m.ProblemWorkspace }))
);
import {
  loadIdSet,
  loadLastProblemId,
  loadStudioPrefs,
  saveIdSet,
  saveLastProblemId,
  saveStudioPrefs,
  StudioPrefs,
} from './utils/storage';

const sheet = rawSheet as SheetData;

export function App() {
  const [solvedIds, setSolvedIds] = useState<Set<number>>(() => loadIdSet('SOLVED'));
  const [starredIds, setStarredIds] = useState<Set<number>>(() => loadIdSet('STARRED'));
  const [studioPrefs, setStudioPrefs] = useState<StudioPrefs>(() => loadStudioPrefs());
  const [selectedProblem, setSelectedProblem] = useState<SheetItem | null>(null);
  const [lastProblemId, setLastProblemId] = useState<number | null>(() => loadLastProblemId());

  const openProblem = (item: SheetItem) => {
    setSelectedProblem(item);
    setLastProblemId(item.id);
    saveLastProblemId(item.id);
  };

  const lastProblem = useMemo(
    () => (lastProblemId ? sheet.items.find((i) => i.id === lastProblemId) || null : null),
    [lastProblemId]
  );

  const updateStudioPrefs = (next: StudioPrefs) => {
    setStudioPrefs(next);
    saveStudioPrefs(next);
  };

  const toggleSolved = (id: number) => {
    const wasSolved = solvedIds.has(id);
    setSolvedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      saveIdSet('SOLVED', next);
      return next;
    });

    if (!wasSolved) {
      const today = new Date().toISOString().slice(0, 10);
      const nextSolvedToday = studioPrefs.solvedToday + 1;
      const nextStreak =
        studioPrefs.solvedToday === 0 ? Math.max(1, studioPrefs.streak + 1) : studioPrefs.streak;
      updateStudioPrefs({
        ...studioPrefs,
        lastActiveDate: today,
        solvedToday: nextSolvedToday,
        streak: nextStreak,
      });
    }
  };

  const toggleStarred = (id: number) => {
    setStarredIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      saveIdSet('STARRED', next);
      return next;
    });
  };

  const pickRandomProblem = () => {
    const unsolved = sheet.items.filter((i) => i.kind === 'practice' && !solvedIds.has(i.id));
    const pool = unsolved.length > 0 ? unsolved : sheet.items;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    if (chosen) openProblem(chosen);
  };

  const selectedIndex = useMemo(() => {
    if (!selectedProblem) return -1;
    return sheet.items.findIndex((i) => i.id === selectedProblem.id);
  }, [selectedProblem]);

  const handlePrev = () => {
    if (selectedIndex > 0) openProblem(sheet.items[selectedIndex - 1]);
  };

  const handleNext = () => {
    if (selectedIndex >= 0 && selectedIndex < sheet.items.length - 1) {
      openProblem(sheet.items[selectedIndex + 1]);
    }
  };

  return (
    <div className="min-h-screen text-[#F1F3F5] flex flex-col">
      <Navbar
        totalItems={sheet.items.length}
        solvedCount={solvedIds.size}
        selectedProblem={selectedProblem}
        studioPrefs={studioPrefs}
        onUpdateStudioPrefs={updateStudioPrefs}
        onBackToSheet={() => setSelectedProblem(null)}
        onPickRandom={pickRandomProblem}
        onPrevProblem={handlePrev}
        onNextProblem={handleNext}
        hasPrev={selectedIndex > 0}
        hasNext={selectedIndex >= 0 && selectedIndex < sheet.items.length - 1}
      />

      {selectedProblem ? (
        <Suspense
          fallback={
            <div className="flex-1 flex items-center justify-center text-sm text-zinc-400">
              Loading workspace...
            </div>
          }
        >
          <ProblemWorkspace
            problem={selectedProblem}
            stepName={sheet.steps[selectedProblem.step - 1] || `Step ${selectedProblem.step}`}
            isSolved={solvedIds.has(selectedProblem.id)}
            isStarred={starredIds.has(selectedProblem.id)}
            onToggleSolved={toggleSolved}
            onToggleStarred={toggleStarred}
          />
        </Suspense>
      ) : (
        <SheetDashboard
          sheet={sheet}
          solvedIds={solvedIds}
          starredIds={starredIds}
          studioPrefs={studioPrefs}
          lastProblem={lastProblem}
          onUpdateStudioPrefs={updateStudioPrefs}
          onToggleSolved={toggleSolved}
          onToggleStarred={toggleStarred}
          onSelectProblem={openProblem}
        />
      )}
    </div>
  );
}

export default App;
