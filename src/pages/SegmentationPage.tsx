import React, { useState, useEffect, useCallback } from 'react';
import { SegmentationEngine, DEFAULT_SEGMENTATION_CONFIG, DEFAULT_SEGMENTS } from '../core/segmentation/segmentationEngine';
import { parseAddressStream } from '../core/segmentation/segmentationTranslator';
import { SegmentationControls } from '../components/segmentation/SegmentationControls';
import { SEGMENTATION_PRESETS } from '../components/segmentation/segmentationPresets';
import { SegmentInputCard } from '../components/segmentation/SegmentInputCard';
import { SegmentTableView } from '../components/segmentation/SegmentTableView';
import { PhysicalMemoryMap } from '../components/segmentation/PhysicalMemoryMap';
import { SegmentationTelemetry } from '../components/segmentation/SegmentationTelemetry';
import { LabHeading } from '../components/common/LabHeading';
import { SimulationAnnouncement } from '../components/common/SimulationAnnouncement';
import type { SegmentationConfig, Segment } from '../core/segmentation/types';
import { useAnalytics } from '../context/AnalyticsContext';

interface SegmentationPageProps {
  onBack: () => void;
}

export const SegmentationPage: React.FC<SegmentationPageProps> = ({ onBack }) => {
  const { captureSnapshot } = useAnalytics();
  const [engine] = useState(() => {
    const eng = new SegmentationEngine(DEFAULT_SEGMENTATION_CONFIG, DEFAULT_SEGMENTS);
    eng.setReferenceStream(SEGMENTATION_PRESETS[0].stream);
    return eng;
  });

  // React state reflecting engine state
  const [config, setConfig] = useState<SegmentationConfig>(() => engine.getConfig());
  const [segments, setSegments] = useState(() => engine.getSegments());
  const [memoryBlocks, setMemoryBlocks] = useState(() => engine.getMemoryMap());
  const [stats, setStats] = useState(() => engine.getStats());
  const [history, setHistory] = useState(() => engine.getHistory());
  const [currentStep, setCurrentStep] = useState(() => engine.getCurrentStep());

  // Interactive controls state
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [activePreset, setActivePreset] = useState('typical');
  const [isStreamMode, setIsStreamMode] = useState(false);
  const [streamText, setStreamText] = useState(() => SEGMENTATION_PRESETS[0].stream.join(', '));

  const syncWithEngine = useCallback(() => {
    setSegments(engine.getSegments());
    setMemoryBlocks(engine.getMemoryMap());
    setStats(engine.getStats());
    setHistory(engine.getHistory());
    setCurrentStep(engine.getCurrentStep());
    void captureSnapshot(engine);
  }, [engine, captureSnapshot]);

  useEffect(() => {
    void captureSnapshot(engine);
  }, [engine, captureSnapshot]);

  const handleTranslateSingle = (inputAddress: string) => {
    setIsPlaying(false);
    engine.translateAddress(inputAddress);
    syncWithEngine();
  };

  const handleStepForward = () => {
    const step = engine.stepForward();
    if (!step) {
      setIsPlaying(false);
    }
    syncWithEngine();
  };

  const handleStepBackward = () => {
    engine.stepBackward();
    syncWithEngine();
  };

  const handleReset = () => {
    setIsPlaying(false);
    engine.reset();
    syncWithEngine();
  };

  const handleUpdateConfig = (newConfig: SegmentationConfig) => {
    setIsPlaying(false);
    const result = engine.setConfig(newConfig);
    if (!result.success) return result;
    setConfig(newConfig);
    syncWithEngine();
    return result;
  };

  const handleAddSegment = (newSegment: Omit<Segment, 'accessCount'>) => {
    const result = engine.addSegment(newSegment);
    if (result.success) {
      setIsPlaying(false);
      syncWithEngine();
    }
    return result;
  };

  const handleUpdateSegment = (id: number, updates: Partial<Omit<Segment, 'id'>>) => {
    const result = engine.updateSegment(id, updates);
    if (result.success) {
      setIsPlaying(false);
      syncWithEngine();
    }
    return result;
  };

  const handleRemoveSegment = (id: number) => {
    setIsPlaying(false);
    engine.removeSegment(id);
    syncWithEngine();
  };

  const handleSelectPreset = (presetId: string) => {
    const preset = SEGMENTATION_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;

    setIsPlaying(false);
    setActivePreset(presetId);
    setStreamText(preset.stream.join(', '));
    engine.reset();
    engine.setReferenceStream(preset.stream);
    syncWithEngine();
  };

  const handleUpdateStream = (newStreamText: string) => {
    setIsPlaying(false);
    setStreamText(newStreamText);
    const parsedArray = parseAddressStream(newStreamText);
    engine.reset();
    engine.setReferenceStream(parsedArray);
    setActivePreset('custom');
    syncWithEngine();
  };

  // Playback timer
  useEffect(() => {
    if (!isPlaying) return;

    const intervalMs = Math.round(1500 / playbackSpeed);
    const timer = setInterval(() => {
      if (engine.canStepForward()) {
        engine.stepForward();
        syncWithEngine();
      } else {
        setIsPlaying(false);
      }
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isPlaying, playbackSpeed, engine, syncWithEngine]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <SimulationAnnouncement
        message={currentStep
          ? `Segmentation step ${currentStep.stepNumber}: ${currentStep.status} for ${currentStep.rawInput}.`
          : ''}
      />
      
      <LabHeading
        title="Segmentation Simulator & Memory Protection Lab"
        description="Use a segment’s base and limit to translate an offset and identify accesses outside the segment."
        onBack={onBack}
      />

      {/* Controls Ribbon */}
      <SegmentationControls
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying(!isPlaying)}
        onStepForward={handleStepForward}
        onStepBackward={handleStepBackward}
        onReset={handleReset}
        canStepForward={engine.canStepForward()}
        canStepBackward={engine.canStepBackward()}
        playbackSpeed={playbackSpeed}
        onSpeedChange={setPlaybackSpeed}
        onSelectPreset={handleSelectPreset}
        activePreset={activePreset}
      />

      {/* 3-Column Studio Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Left Column: Input Console & Config (4 Cols) */}
        <div className="lg:col-span-4 space-y-5">
          <SegmentInputCard
            config={config}
            segments={segments}
            onUpdateConfig={handleUpdateConfig}
            onTranslateSingle={handleTranslateSingle}
            onUpdateStream={handleUpdateStream}
            onAddSegment={handleAddSegment}
            currentStreamText={streamText}
            isStreamMode={isStreamMode}
            onToggleMode={setIsStreamMode}
          />
        </div>

        {/* Center Column: Segment Table & Physical RAM Map (5 Cols) */}
        <div className="lg:col-span-5 space-y-5">
          <SegmentTableView
            segments={segments}
            currentStep={currentStep}
            onRemoveSegment={handleRemoveSegment}
            onUpdateSegment={handleUpdateSegment}
          />

          <PhysicalMemoryMap
            memoryBlocks={memoryBlocks}
            currentStep={currentStep}
            ramSizeKb={config.ramSizeKb}
          />
        </div>

        {/* Right Column: Telemetry, Protection Math & Event Trace (3 Cols) */}
        <div className="lg:col-span-3 space-y-5">
          <SegmentationTelemetry
            stats={stats}
            currentStep={currentStep}
            history={history}
          />
        </div>

      </div>

    </div>
  );
};
