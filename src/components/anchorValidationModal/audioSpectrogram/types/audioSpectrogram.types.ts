import type { RefObject } from 'react';
import type WaveSurfer from 'wavesurfer.js';
import type RegionsPlugin from 'wavesurfer.js/dist/plugins/regions.js';
import type WindowedSpectrogramPlugin from 'wavesurfer.js/dist/plugins/spectrogram-windowed.js';
import type { SpectrogramType } from '../consts/audioSpectrogram.consts';
import type { AudioSpectrogramDetectionControls, AudioSpectrogramTimelineControls, FrequencyView, PlaybackPosition } from '../../../../core/components/spectrogram/audioSpectrogramViewer/types';

export interface InitialView {
  minPxPerSec: number;
  scrollTime: number;
}

export interface AudioSpectrogramSource {
  audioGuid: string | null;
  spectrogramType: SpectrogramType;
  maxHz: number;
  stepHz: number;
  earliestStartTimeMs: number | undefined;
  timeShiftSeconds: number;
}

export interface AudioSpectrogramSourcePlotProps extends AudioSpectrogramSource {
  maxSyncedFrequencyHz: number;
}

export interface SoundLabel {
  startTime: number;
  endTime: number;
}

export interface SpectrogramInteractionContext {
  spectrogramContainerRef: RefObject<HTMLDivElement | null>;
  waveSurferInstanceRef: RefObject<WaveSurfer | null>;
  spectrogramPlotType: SpectrogramType;
  isReadyAudio: boolean;
}

export interface WheelScrollProps extends SpectrogramInteractionContext {
  frequencyView: FrequencyView;
  maxScrollFrequencyHz: number;
  applyYAxisView: (view: FrequencyView) => void;
}

export interface ZoomSelectionProps extends SpectrogramInteractionContext {
  spectrogramPluginRef: RefObject<WindowedSpectrogramPlugin | null>;
  maxFrequencyHz: number;
  initialViewRef: RefObject<InitialView | null>;
  applyXZoomView: (view: InitialView) => void;
  leadInSeconds: number;
}

export interface ZoomSelectionPropsWithSync extends ZoomSelectionProps {
  maxSyncedFrequencyHz: number;
}

export interface AudioSpectrogramViewerProps extends ZoomSelectionProps {
  isPlaying: boolean;
  togglePlay: () => void;
  playbackPosition: PlaybackPosition;
  detections: AudioSpectrogramDetectionControls;
  timeline: AudioSpectrogramTimelineControls | undefined;
}

export interface UseLabelRegionsProps {
  spectrogramContainerRef: RefObject<HTMLDivElement | null>;
  waveSurferInstanceRef: RefObject<WaveSurfer | null>;
  regionsPluginRef: RefObject<RegionsPlugin | null>;
  audioUrl: string | undefined;
  pickingLabelData: string | undefined;
  leadInSeconds: number;
  isReadyAudio: boolean;
}

export interface AudioSPectrogramUrlData {
  audioUrl: string | undefined;
  pickingLabelData: string | undefined;
  recordingStartTimeMs: number;
}
