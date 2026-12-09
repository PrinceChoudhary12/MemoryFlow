import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  ReplacementEngine,
  countOptimalFaults,
  REPLACEMENT_PRESETS,
} from '../core/replacement/replacementEngine';
import { detectBeladyAnomaly } from '../core/replacement/beladyDetector';
import { ReplacementInputCard } from '../components/replacement/ReplacementInputCard';
import { ReplacementControls } from '../components/replacement/ReplacementControls';
import { SideBySideFrameMatrix } from '../components/replacement/SideBySideFrameMatrix';
import { BeladyAnomalyCard } from '../components/replacement/BeladyAnomalyCard';
import { ReplacementTelemetry } from '../components/replacement/ReplacementTelemetry';
import { LabHeading } from '../components/common/LabHeading';
import { SimulationAnnouncement } from '../components/common/SimulationAnnouncement';
import { useAnalytics } from '../context/AnalyticsContext';

interface ReplacementPageProps {
  onBack: () => void;
}

export const ReplacementPage: React.FC<ReplacementPageProps> = ({ onBack }) => {
  const { captureSnapshot } = useAnalytics();
  // Initialize ReplacementEngine with Silberschatz preset
  const [engine] = useState(() => new ReplacementEngine());

  // React state synchronized with engine
  const [referenceString, setReferenceString] = useState<number[]>(() =>
    engine.getReferenceString()
  );
  const [frameCount, setFrameCount] = useState<number>(() =>
    engine.getFrameCount()
  );
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(() =>
    engine.getCurrentStepIndex()
  );
  const [fifoFrames, setFifoFrames] = useState(() => engine.getFifoFrames());
  const [lruFrames, setLruFrames] = useState(() => engine.getLruFrames());
  const [history, setHistory] = useState(() => engine.getHistory());
  const [stats, setStats] = useState(() => engine.getStats());
  const beladyResult = useMemo(() => detectBeladyAnomaly(referenceString, 2, 6), [referenceString]);
  const optimalFaults = useMemo(() => countOptimalFaults(referenceString, frameCount), [referenceString, frameCount]);

  // Playback state
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [activePresetId, setActivePresetId] = useState<string>(
    REPLACEMENT_PRESETS[0].id
  );

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Helper to synchronize React states with engine
  const syncWithEngine = useCallback(() => {
    setCurrentStepIndex(engine.getCurrentStepIndex());
    setFifoFrames(engine.getFifoFrames());
    setLruFrames(engine.getLruFrames());
    setHistory(engine.getHistory());
    setStats(engine.getStats());
    void captureSnapshot(engine);
  }, [engine, captureSnapshot]);

  useEffect(() => {
    void captureSnapshot(engine);
  }, [engine, captureSnapshot]);

  // Stepping controls
  const handleStepForward = useCallback(() => {
    const step = engine.stepForward();
    if (!step) {
      setIsPlaying(false);
    }
    syncWithEngine();
  }, [engine, syncWithEngine]);

  const handleStepBackward = () => {
    engine.stepBackward();
    syncWithEngine();
  };

  const handleReset = () => {
    setIsPlaying(false);
    engine.reset();
    syncWithEngine();
  };

  const handleJumpToEnd = () => {
    setIsPlaying(false);
    engine.stepTo(referenceString.length - 1);
    syncWithEngine();
  };

  const handleSelectStep = (targetIndex: number) => {
    setIsPlaying(false);
    engine.stepTo(targetIndex);
    syncWithEngine();
  };

  const handleTogglePlay = () => {
    if (!engine.canStepForward() && !isPlaying) {
      // Loop or restart if at end
      engine.reset();
      syncWithEngine();
      setIsPlaying(true);
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  const handleApplyConfig = (pages: number[], frames: number) => {
    setIsPlaying(false);
    setActivePresetId('');
    engine.setFrameCount(frames);
    engine.setReferenceString(pages);
    setReferenceString(engine.getReferenceString());
    setFrameCount(engine.getFrameCount());
    syncWithEngine();
  };

  const handleSelectPreset = (presetId: string) => {
    setIsPlaying(false);
    setActivePresetId(presetId);
    engine.loadPreset(presetId);
    setReferenceString(engine.getReferenceString());
    setFrameCount(engine.getFrameCount());
    syncWithEngine();
  };

  // Playback timer effect
  useEffect(() => {
    if (isPlaying) {
      const intervalMs = Math.max(100, Math.round(1000 / playbackSpeed));
      timerRef.current = setInterval(() => {
        if (engine.canStepForward()) {
          handleStepForward();
        } else {
          setIsPlaying(false);
        }
      }, intervalMs);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isPlaying, playbackSpeed, engine, handleStepForward]);

  const currentStep =
    currentStepIndex >= 0 && currentStepIndex < history.length
      ? history[currentStepIndex]
      : null;

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16">
      <SimulationAnnouncement
        message={currentStep
          ? `Replacement step ${currentStep.stepIndex + 1} of ${referenceString.length}: page ${currentStep.pageNumber}, FIFO ${currentStep.fifo.status}, LRU ${currentStep.lru.status}.`
          : ''}
      />
      <LabHeading
        title="FIFO & LRU Page Replacement Studio"
        description="Compare FIFO and LRU on the same reference string and inspect how frame count changes faults."
        onBack={onBack}
      />

      {/* 2. Controls and Configuration Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <ReplacementInputCard
            referenceString={referenceString}
            frameCount={frameCount}
            onApply={handleApplyConfig}
            onSelectPreset={handleSelectPreset}
            activePresetId={activePresetId}
            disabled={isPlaying}
          />
        </div>
        <div className="lg:col-span-5 flex flex-col justify-between">
          <ReplacementControls
            currentStepIndex={currentStepIndex}
            totalSteps={referenceString.length}
            isPlaying={isPlaying}
            playbackSpeed={playbackSpeed}
            onStepForward={handleStepForward}
            onStepBackward={handleStepBackward}
            onTogglePlay={handleTogglePlay}
            onReset={handleReset}
            onJumpToEnd={handleJumpToEnd}
            onSpeedChange={setPlaybackSpeed}
            canStepForward={engine.canStepForward()}
            canStepBackward={engine.canStepBackward()}
          />

          <section className="surface-panel mt-4 space-y-2 rounded-lg p-4 text-sm text-[var(--color-text-muted)]">
            <h2 className="font-semibold text-[var(--color-text-main)]">Replacement policies</h2>
            <p>FIFO evicts the page loaded earliest. Adding frames can increase its fault count.</p>
            <p>LRU evicts the page whose last reference is oldest. It uses past references and does not exhibit Belady’s anomaly.</p>
            <p>Optimal evicts the page whose next reference is farthest away. It needs the entire trace in advance, so its result is a lower bound for the same trace and frame count.</p>
            <p>Optimal on all {referenceString.length} references: <strong className="font-mono text-[var(--color-text-main)]">{optimalFaults} faults</strong>.</p>
          </section>
        </div>
      </div>

      {/* 3. Side-by-Side Dual Frame Matrix & Step Trace */}
      <SideBySideFrameMatrix
        referenceString={referenceString}
        currentStepIndex={currentStepIndex}
        frameCount={frameCount}
        fifoFrames={fifoFrames}
        lruFrames={lruFrames}
        history={history}
        onSelectStep={handleSelectStep}
      />

      {/* 4. Telemetry and Belady's Anomaly Analyzer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <ReplacementTelemetry stats={stats} currentStep={currentStep} />
        </div>
        <div className="lg:col-span-5">
          <BeladyAnomalyCard
            detection={beladyResult}
            currentFrameCount={frameCount}
          />
        </div>
      </div>
    </div>
  );
};
