import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  AllocationEngine,
  ALLOCATION_PRESETS,
} from '../core/allocation/allocationEngine';
import type { AllocationOperation, MemoryPartition } from '../core/allocation/types';
import { AllocationInputCard } from '../components/allocation/AllocationInputCard';
import { AllocationControls } from '../components/allocation/AllocationControls';
import { PartitionMemoryMap } from '../components/allocation/PartitionMemoryMap';
import { AllocationComparisonBoard } from '../components/allocation/AllocationComparisonBoard';
import { AllocationTelemetry } from '../components/allocation/AllocationTelemetry';
import { LabHeading } from '../components/common/LabHeading';
import { SimulationAnnouncement } from '../components/common/SimulationAnnouncement';
import { useAnalytics } from '../context/AnalyticsContext';

interface AllocationPageProps {
  onBack: () => void;
}

export const AllocationPage: React.FC<AllocationPageProps> = ({ onBack }) => {
  const { captureSnapshot } = useAnalytics();
  const [engine] = useState(() => new AllocationEngine(ALLOCATION_PRESETS[0]));

  const [snapshot, setSnapshot] = useState(() => engine.getState());
  const [operations, setOperations] = useState(() => engine.getOperations());
  const [minHoleThresholdKb, setMinHoleThresholdKb] = useState(() =>
    engine.getMinHoleThresholdKb()
  );
  const [activeProcesses, setActiveProcesses] = useState(() =>
    engine.getActiveProcessSummary()
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [activePresetId, setActivePresetId] = useState(ALLOCATION_PRESETS[0].id);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const syncWithEngine = useCallback(() => {
    setSnapshot(engine.getState());
    setOperations(engine.getOperations());
    setMinHoleThresholdKb(engine.getMinHoleThresholdKb());
    setActiveProcesses(engine.getActiveProcessSummary());
    void captureSnapshot(engine);
  }, [engine, captureSnapshot]);

  useEffect(() => {
    void captureSnapshot(engine);
  }, [engine, captureSnapshot]);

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
    engine.stepTo(operations.length - 1);
    syncWithEngine();
  };

  const handleSelectStep = (targetIndex: number) => {
    setIsPlaying(false);
    engine.stepTo(targetIndex);
    syncWithEngine();
  };

  const handleTogglePlay = () => {
    if (!engine.canStepForward() && !isPlaying) {
      engine.reset();
      syncWithEngine();
      setIsPlaying(true);
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  const handleSelectPreset = (presetId: string) => {
    setIsPlaying(false);
    setActivePresetId(presetId);
    engine.loadPreset(presetId);
    syncWithEngine();
  };

  const handleApplyStream = (
    ops: AllocationOperation[],
    thresholdKb: number,
    totalMemoryKb: number,
    initialPartitions: MemoryPartition[]
  ) => {
    setIsPlaying(false);
    const result = engine.configureCustom({
      totalMemoryKb,
      initialPartitions,
      operations: ops,
      minHoleThresholdKb: thresholdKb,
    });
    if (!result.success) return result;
    setActivePresetId('');
    syncWithEngine();
    return result;
  };

  const handleSubmitOperation = (op: AllocationOperation) => {
    setIsPlaying(false);
    setActivePresetId('');
    engine.submitOperation(op);
    syncWithEngine();
  };

  useEffect(() => {
    if (isPlaying) {
      const intervalMs = Math.max(120, Math.round(1000 / playbackSpeed));
      timerRef.current = setInterval(() => {
        if (engine.canStepForward()) {
          handleStepForward();
        } else {
          setIsPlaying(false);
        }
      }, intervalMs);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isPlaying, playbackSpeed, engine, handleStepForward]);

  const currentTriple =
    snapshot.stepIndex >= 0 && snapshot.stepIndex < snapshot.history.length
      ? snapshot.history[snapshot.stepIndex]
      : null;

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16">
      <SimulationAnnouncement
        message={currentTriple
          ? `Allocation operation ${currentTriple.stepIndex + 1} of ${operations.length}: ${currentTriple.operation.type.toLowerCase()} ${currentTriple.operation.processId}. First-Fit ${currentTriple.firstFit.success ? 'succeeded' : 'failed'}, Best-Fit ${currentTriple.bestFit.success ? 'succeeded' : 'failed'}, Worst-Fit ${currentTriple.worstFit.success ? 'succeeded' : 'failed'}.`
          : ''}
      />
      <LabHeading
        title="Dynamic Memory Allocation Studio"
        description="Apply the same allocation and deallocation requests to first, best, and worst fit."
        onBack={onBack}
      />

      {/* Config & Playback Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <AllocationInputCard
            operations={operations}
            minHoleThresholdKb={minHoleThresholdKb}
            activePresetId={activePresetId}
            activeProcesses={activeProcesses}
            onSelectPreset={handleSelectPreset}
            onApplyStream={handleApplyStream}
            onSubmitOperation={handleSubmitOperation}
            disabled={isPlaying}
          />
        </div>
        <div className="lg:col-span-5 flex flex-col justify-between">
          <AllocationControls
            currentStepIndex={snapshot.stepIndex}
            totalSteps={operations.length}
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
            <h2 className="font-semibold text-[var(--color-text-main)]">Fragmentation</h2>
            <p>External fragmentation is reported as total free space minus the largest free block.</p>
            <p>Internal fragmentation is the sum of unused space inside allocated blocks.</p>
          </section>
        </div>
      </div>

      {/* Three-Way Partition Maps */}
      <PartitionMemoryMap
        firstFit={snapshot.firstFit}
        bestFit={snapshot.bestFit}
        worstFit={snapshot.worstFit}
        currentSteps={
          currentTriple
            ? {
                firstFit: currentTriple.firstFit,
                bestFit: currentTriple.bestFit,
                worstFit: currentTriple.worstFit,
              }
            : undefined
        }
        onDeallocateProcess={(pid) =>
          handleSubmitOperation({ type: 'DEALLOCATE', processId: pid })
        }
      />

      {/* Strategy Benchmark & Diagnostic Telemetry */}
      <AllocationComparisonBoard
        firstFit={snapshot.firstFit}
        bestFit={snapshot.bestFit}
        worstFit={snapshot.worstFit}
      />

      <AllocationTelemetry
        operations={operations}
        currentStepIndex={snapshot.stepIndex}
        history={snapshot.history}
        onSelectStep={handleSelectStep}
      />
    </div>
  );
};
