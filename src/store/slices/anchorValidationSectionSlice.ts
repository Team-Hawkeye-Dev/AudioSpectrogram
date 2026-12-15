import type { StateCreator } from 'zustand';
import {
    DEFAULT_SPECTROGRAM_AUDIO_DURATION,
    DEFAULT_SPECTROGRAM_AUDIO_GUID,
    DEFAULT_SPECTROGRAM_WINDOWS,
    MAX_MOCK_TIME_SHIFT_SECONDS,
    type SpectrogramType,
} from '../../components/anchorValidationModal/audioSpectrogram/consts/audioSpectrogram.consts';
import type { FrequencyView, MeasureArea } from '../../core/components/spectrogram/audioSpectrogramViewer/types';
import { updateSlice } from '../storeSlices';
import { StoreSlices, type MassiviAppState } from '../useStore';

export type SpectrogramWindow = {
    currentStartTime: number;
    currentEndTime: number;
};

export type SyncedXAxisView = {
    startTime: number;
    visibleSeconds: number;
};

export type SpectrogramMeasureAreas = Record<number, Record<SpectrogramType, MeasureArea | null>>

export type AnchorValidationSlice = {
    isAnchorValidationModalOpen: boolean;
    setIsAnchorValidationModalOpen: (open: boolean) => void;
    spectrogramAudioGuid: Record<SpectrogramType, string | null>;
    setSpectrogramAudioGuid: (
        spectrogramPlotType: SpectrogramType,
        guid: string | null
    ) => void;
    spectrogramWindows: Record<SpectrogramType, SpectrogramWindow>;
    setSpectrogramWindow: (
        spectrogramPlotType: SpectrogramType,
        spectrogramWindow: SpectrogramWindow
    ) => void;
    spectrogramAudioDuration: Record<SpectrogramType, number>;
    setSpectrogramAudioDuration: (spectrogramPlotType: SpectrogramType, audioDuration: number) => void;
    spectrogramMeasureAreas: SpectrogramMeasureAreas,
    setSpectrogramMeasureArea: (id: number, spectrogramPlotType: SpectrogramType, measureArea: MeasureArea | null) => void;
    isSpectrogramSyncEnabled: boolean;
    setIsSpectrogramSyncEnabled: (isEnabled: boolean) => void;
    syncedXAxisView: SyncedXAxisView | null;
    setSyncedXAxisView: (syncedXAxisView: SyncedXAxisView | null) => void;
    syncedYAxisView: FrequencyView | null;
    setSyncedYAxisView: (syncedYAxisView: FrequencyView | null) => void;
    spectrogramTimeShiftSeconds: number;
    setSpectrogramTimeShiftSeconds: (timeShiftSeconds: number) => void;
};

// Mock until the real time shift comes
const getMockTimeShiftSeconds = () => Math.random() * MAX_MOCK_TIME_SHIFT_SECONDS;

export const anchorValidationSectionSlice: StateCreator<MassiviAppState, [], [], AnchorValidationSlice> = (set) => ({
    isAnchorValidationModalOpen: false,
    setIsAnchorValidationModalOpen: (open) =>
        set(
            updateSlice(StoreSlices.ANCHOR_VALIDATION_SECTION, {
                isAnchorValidationModalOpen: open, 
                ...(open ? {} : {
                    isSpectrogramSyncEnabled: true,
                    syncedXAxisView: null,
                    syncedYAxisView: null,
                }),
            })
        ),

    spectrogramAudioGuid: DEFAULT_SPECTROGRAM_AUDIO_GUID,
    setSpectrogramAudioGuid: (spectrogramPlotType, guid) =>
        set(
            updateSlice(StoreSlices.ANCHOR_VALIDATION_SECTION, (anchorValidationSection) => ({
                spectrogramAudioGuid: {
                    ...anchorValidationSection.spectrogramAudioGuid,
                    [spectrogramPlotType]: guid
                }
            }))
        ),

    spectrogramWindows: DEFAULT_SPECTROGRAM_WINDOWS,
    setSpectrogramWindow: (spectrogramPlotType, spectrogramWindow) =>
        set(
            updateSlice(StoreSlices.ANCHOR_VALIDATION_SECTION, (expandSection) => ({
                spectrogramWindows: {
                    ...expandSection.spectrogramWindows,
                    [spectrogramPlotType]: spectrogramWindow
                }
            }))
        ),

    spectrogramAudioDuration: DEFAULT_SPECTROGRAM_AUDIO_DURATION,
    setSpectrogramAudioDuration: (spectrogramPlotType, audioDuration) =>
        set(
            updateSlice(StoreSlices.ANCHOR_VALIDATION_SECTION, (expandSection) => ({
                spectrogramAudioDuration: {
                    ...expandSection.spectrogramAudioDuration,
                    [spectrogramPlotType]: audioDuration
                }
            }))
        ),

    spectrogramMeasureAreas: {},
    setSpectrogramMeasureArea: (id, spectrogramPlotType, measureArea) =>
        set(
            updateSlice(StoreSlices.ANCHOR_VALIDATION_SECTION, (anchorValidationSection) => ({
                spectrogramMeasureAreas: {
                    ...anchorValidationSection.spectrogramMeasureAreas,
                    [id]: {
                        ...anchorValidationSection.spectrogramMeasureAreas[
                            id
                        ],
                        [spectrogramPlotType]: measureArea,
                    }
                }
            }))
        ),

    isSpectrogramSyncEnabled: true,
    setIsSpectrogramSyncEnabled: (isEnabled) =>
        set(
            updateSlice(StoreSlices.ANCHOR_VALIDATION_SECTION, {
                isSpectrogramSyncEnabled: isEnabled
            })
        ),

    syncedXAxisView: null,
    setSyncedXAxisView: (syncedXAxisView) =>
        set(
            updateSlice(StoreSlices.ANCHOR_VALIDATION_SECTION, {
                syncedXAxisView
            })
        ),

    syncedYAxisView: null,
    setSyncedYAxisView: (syncedYAxisView) =>
        set(
            updateSlice(StoreSlices.ANCHOR_VALIDATION_SECTION, {
                syncedYAxisView
            })
        ),

    spectrogramTimeShiftSeconds: getMockTimeShiftSeconds(),
    setSpectrogramTimeShiftSeconds: (timeShiftSeconds) =>
        set(
            updateSlice(StoreSlices.ANCHOR_VALIDATION_SECTION, {
                spectrogramTimeShiftSeconds: timeShiftSeconds
            })
        )
});
