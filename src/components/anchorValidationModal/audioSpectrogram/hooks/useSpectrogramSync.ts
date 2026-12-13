import { useEffect, type RefObject } from 'react';
import type WaveSurfer from 'wavesurfer.js';
import { useSnackbar } from 'notistack';
import { FREQUENCY_MIN_HZ, SYNC_TOLERANCE_PX } from '../consts/audioSpectrogram.consts';
import { setWaveSurferScrollCallback, setWaveSurferZoomCallback } from '../utils/spectrogramActions';
import type { InitialView } from '../types/audioSpectrogram.types';
import type { AudioSpectrogramSyncControls, FrequencyView } from '../../../../core/components/spectrogram/audioSpectrogramViewer/types';
import type { SyncedXAxisView } from '../../../../store/slices/anchorValidationSectionSlice';
import { useMassiviAppStore } from '../../../../store/useStore';

interface UseSpectrogramSyncProps {
  waveSurferInstanceRef: RefObject<WaveSurfer | null>;
  isReadyAudio: boolean;
  applyZoomView: (view: InitialView) => void;
  resetZoom: () => void;
  maxFrequencyHz: number;
  frequencyView: FrequencyView;
  applyYAxisView: (view: FrequencyView) => void;
}

const isOutOfSync = (differencePx: number) => Math.abs(differencePx) >= SYNC_TOLERANCE_PX;

const getVisibleXAxisView = (waveSurfer: WaveSurfer): SyncedXAxisView => {
  const pxPerSec = waveSurfer.options.minPxPerSec;
  const visibleWidthPx = waveSurfer.getWidth();
  const startTime = waveSurfer.getScroll() / pxPerSec;
  const visibleSeconds = visibleWidthPx / pxPerSec;

  return { startTime, visibleSeconds };
};

const followSyncedXAxisView = (waveSurfer: WaveSurfer, syncedXAxisView: SyncedXAxisView, applyZoomView: (view: InitialView) => void) => {
  const currentPxPerSec = waveSurfer.options.minPxPerSec;
  const currentScrollPx = waveSurfer.getScroll();
  const visibleWidthPx = waveSurfer.getWidth();

  const targetPxPerSec = visibleWidthPx / syncedXAxisView.visibleSeconds;
  const targetScrollPx = syncedXAxisView.startTime * targetPxPerSec;
  const zoomDifferencePx = (targetPxPerSec - currentPxPerSec) * syncedXAxisView.visibleSeconds;
  const scrollDifferencePx = targetScrollPx - currentScrollPx;

  if (isOutOfSync(zoomDifferencePx)) {
    applyZoomView({ minPxPerSec: targetPxPerSec, scrollTime: syncedXAxisView.startTime });
    return;
  }
  if (isOutOfSync(scrollDifferencePx)) waveSurfer.setScroll(targetScrollPx);
};

const isSameYAxisView = (firstView: FrequencyView, secondView: FrequencyView) =>
  firstView.minHz === secondView.minHz && firstView.maxHz === secondView.maxHz;

const getFullYAxisView = (maxFrequencyHz: number): FrequencyView => ({ minHz: FREQUENCY_MIN_HZ, maxHz: maxFrequencyHz });

const fitSyncedYAxisViewToPlot = (syncedYAxisView: FrequencyView | null, maxFrequencyHz: number): FrequencyView => {
  if (!syncedYAxisView) return getFullYAxisView(maxFrequencyHz);

  const syncedSpanHz = syncedYAxisView.maxHz - syncedYAxisView.minHz;
  const visibleSpanHz = Math.min(syncedSpanHz, maxFrequencyHz);
  const visibleMaxHz = Math.min(syncedYAxisView.maxHz, maxFrequencyHz);
  const visibleMinHz = Math.max(FREQUENCY_MIN_HZ, visibleMaxHz - visibleSpanHz);

  return { minHz: visibleMinHz, maxHz: visibleMinHz + visibleSpanHz };
};

const getSharedYAxisView = (frequencyView: FrequencyView, maxFrequencyHz: number): FrequencyView | null => {
  const isFullYAxisView = isSameYAxisView(frequencyView, getFullYAxisView(maxFrequencyHz));
  return isFullYAxisView ? null : frequencyView;
};

const followSyncedYAxisView = (
  frequencyView: FrequencyView,
  syncedYAxisView: FrequencyView | null,
  maxFrequencyHz: number,
  applyYAxisView: (view: FrequencyView) => void,
) => {
  const targetYAxisView = fitSyncedYAxisViewToPlot(syncedYAxisView, maxFrequencyHz);
  if (!isSameYAxisView(targetYAxisView, frequencyView)) applyYAxisView(targetYAxisView);
};

export const useSpectrogramSync = ({
  waveSurferInstanceRef,
  isReadyAudio,
  applyZoomView,
  resetZoom,
  maxFrequencyHz,
  frequencyView,
  applyYAxisView,
}: UseSpectrogramSyncProps): AudioSpectrogramSyncControls => {
  const { enqueueSnackbar } = useSnackbar();
  const isSynced = useMassiviAppStore((state) => state.anchorValidationSection.isSpectrogramSyncEnabled);
  const setIsSynced = useMassiviAppStore((state) => state.anchorValidationSection.setIsSpectrogramSyncEnabled);
  const syncedXAxisView = useMassiviAppStore((state) => state.anchorValidationSection.syncedXAxisView);
  const setSyncedXAxisView = useMassiviAppStore((state) => state.anchorValidationSection.setSyncedXAxisView);
  const syncedYAxisView = useMassiviAppStore((state) => state.anchorValidationSection.syncedYAxisView);
  const setSyncedYAxisView = useMassiviAppStore((state) => state.anchorValidationSection.setSyncedYAxisView);
  const isSyncActive = isSynced && isReadyAudio;

  useEffect(() => {
    const waveSurfer = waveSurferInstanceRef.current;
    if (!isSyncActive || !waveSurfer) return;

    let frame = 0;
    const shareVisibleXAxisView = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setSyncedXAxisView(getVisibleXAxisView(waveSurfer)));
    }
    const unsubscribeScroll = setWaveSurferScrollCallback(waveSurfer, shareVisibleXAxisView);
    const unsubscribeZoom = setWaveSurferZoomCallback(waveSurfer, shareVisibleXAxisView);

    return () => {
      cancelAnimationFrame(frame)
      unsubscribeScroll();
      unsubscribeZoom();
    };
  }, [isSyncActive, waveSurferInstanceRef, setSyncedXAxisView]);

  useEffect(() => {
    const waveSurfer = waveSurferInstanceRef.current;
    if (!isSyncActive || !waveSurfer || !syncedXAxisView) return;

    followSyncedXAxisView(waveSurfer, syncedXAxisView, applyZoomView);
  }, [isSyncActive, syncedXAxisView, waveSurferInstanceRef, applyZoomView]);

  useEffect(() => {
    if (!isSyncActive) return;

    const isAlreadySynced = isSameYAxisView(frequencyView, fitSyncedYAxisViewToPlot(syncedYAxisView, maxFrequencyHz));
    if (isAlreadySynced) return;
    setSyncedYAxisView(getSharedYAxisView(frequencyView, maxFrequencyHz));
  }, [isSyncActive, frequencyView, maxFrequencyHz, setSyncedYAxisView]);

  useEffect(() => {
    if (!isSyncActive) return;
    followSyncedYAxisView(frequencyView, syncedYAxisView, maxFrequencyHz, applyYAxisView);
  }, [isSyncActive, syncedYAxisView, maxFrequencyHz, applyYAxisView]);

  const enableSync = () => {
    setIsSynced(true);
    resetZoom();
    const waveSurfer = waveSurferInstanceRef.current;
    if (waveSurfer) setSyncedXAxisView(getVisibleXAxisView(waveSurfer));
    setSyncedYAxisView(null);
    enqueueSnackbar({
      variant: 'info',
      message: 'Spectrograms are synced now',
      preventDuplicate: true
    });
  };

  const disableSync = () => {
    setIsSynced(false);
    enqueueSnackbar({
      variant: 'info',
      message: 'Spectrograms are no longer synced',
      preventDuplicate: true
    });
  };

  return { isSynced, toggleSync: isSynced ? disableSync : enableSync };
};
